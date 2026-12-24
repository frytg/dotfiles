#!/usr/bin/env bash
# Wait until something happens on an open pull request, then print one event and exit.
# Read-only: it never pushes, reruns, merges, or edits anything. Run it as a background task, so waiting costs nothing.
#
# Usage: watch-pr.sh --host github|gitlab|tangled --repo <owner/repo> --pr <number> --branch <branch> --sha <full sha>
#                    [--no-ci] [--exit-on-green] [--interval <seconds>] [--timeout <seconds>]
#
# Prints `key=value` lines. `event` is one of:
#   merged     the pull request was merged
#   closed     it was closed without a merge
#   ci-failed  every check on --sha finished and at least one failed (`failed=<name> <url>` per check)
#   ci-green   every check on --sha passed (only with --exit-on-green; otherwise keep waiting for the merge)
#   ci-none    no check showed up (only with --exit-on-green)
#   timeout    nothing happened within --timeout
#   error      the host's CLI failed 10 times in a row (`message=<last error line>`)
# Exit code: 0 for every event, 2 for a usage error.
set -uo pipefail

HOST='' REPO='' PR='' BRANCH='' SHA=''
CI=1 EXIT_ON_GREEN=0 INTERVAL=30 TIMEOUT=10800
# Polls that must agree before "all passed" or "no checks" counts, because checks register one after another.
SETTLE_POLLS=3
MAX_ERRORS=10

usage() {
	echo "error: $1" >&2
	exit 2
}

while [[ $# -gt 0 ]]; do
	case "$1" in
		--no-ci) CI=0; shift ;;
		--exit-on-green) EXIT_ON_GREEN=1; shift ;;
		--host | --repo | --pr | --branch | --sha | --interval | --timeout)
			[[ $# -ge 2 ]] || usage "$1 needs a value"
			case "$1" in
				--host) HOST="$2" ;;
				--repo) REPO="$2" ;;
				--pr) PR="$2" ;;
				--branch) BRANCH="$2" ;;
				--sha) SHA="$2" ;;
				--interval) INTERVAL="$2" ;;
				--timeout) TIMEOUT="$2" ;;
			esac
			shift 2
			;;
		*) usage "unknown argument: $1" ;;
	esac
done

case "$HOST" in github | gitlab | tangled) ;; *) usage '--host must be github, gitlab, or tangled' ;; esac
[[ -n "$REPO" && -n "$BRANCH" && -n "$SHA" ]] || usage '--repo, --branch, and --sha are required'
[[ "$PR" =~ ^[0-9]+$ ]] || usage '--pr must be a number'
[[ "$INTERVAL" =~ ^[0-9]+$ && "$TIMEOUT" =~ ^[0-9]+$ ]] || usage '--interval and --timeout must be whole seconds'
command -v jq >/dev/null || usage 'jq is not installed'

ERR_FILE="$(mktemp)"
trap 'rm -f "$ERR_FILE"' EXIT

# Print the event with any extra lines, then exit.
finish() {
	echo "event=$1"
	echo "pr=$PR"
	echo "sha=$SHA"
	[[ -z "${2:-}" ]] || printf '%s\n' "$2"
	exit 0
}

# Print open, merged, or closed. Fails when the CLI fails.
pr_state() {
	local json
	case "$HOST" in
		github)
			json="$(gh pr view "$PR" --repo "$REPO" --json state 2>"$ERR_FILE")" || return 1
			jq -er '.state | ascii_downcase' <<<"$json" 2>"$ERR_FILE"
			;;
		gitlab)
			json="$(glab mr view "$PR" --repo "$REPO" --output json 2>"$ERR_FILE")" || return 1
			jq -er '.state | if . == "opened" or . == "locked" then "open" else . end' <<<"$json" 2>"$ERR_FILE"
			;;
		tangled)
			json="$(tangled pull view "$PR" --repo "$REPO" --no-patch --template json 2>"$ERR_FILE")" || return 1
			# Tangled calls a merged pull request "completed".
			jq -er '.state | if . == "completed" or . == "merged" then "merged"
				elif . == "open" then "open" else "closed" end' <<<"$json" 2>"$ERR_FILE"
			;;
	esac
}

# Print one `<pass|fail|pending>\t<name>\t<url>` line per check on --sha, or nothing when there is none yet.
# Prints a single pending line while the host still shows an older commit. Fails when the CLI fails.
checks() {
	local json head
	case "$HOST" in
		github)
			head="$(gh pr view "$PR" --repo "$REPO" --json headRefOid --jq .headRefOid 2>"$ERR_FILE")" || return 1
			if [[ "$head" != "$SHA" ]]; then
				printf 'pending\told head\t\n'
				return 0
			fi
			# Exits non-zero for failed (1) and pending (8) checks too, so judge by the JSON.
			json="$(gh pr checks "$PR" --repo "$REPO" --json bucket,name,link 2>"$ERR_FILE")" || true
			if [[ -z "$json" ]]; then
				grep -q 'no checks reported' "$ERR_FILE" && return 0
				return 1
			fi
			jq -r '.[] | [(if .bucket == "pass" or .bucket == "skipping" then "pass"
				elif .bucket == "pending" then "pending" else "fail" end), .name, .link] | @tsv' <<<"$json"
			;;
		gitlab)
			json="$(glab mr view "$PR" --repo "$REPO" --output json 2>"$ERR_FILE")" || return 1
			jq -r --arg sha "$SHA" '.head_pipeline // empty
				| if .sha != $sha then ["pending", "old head", ""]
				else [(if .status == "success" or .status == "skipped" or .status == "manual" then "pass"
					elif .status == "failed" or .status == "canceled" then "fail" else "pending" end),
					"pipeline", (.web_url // "")] end | @tsv' <<<"$json"
			;;
		tangled)
			json="$(tangled pipeline list --repo "$REPO" --limit 20 --template json 2>"$ERR_FILE")" || return 1
			# The list is newest first. Keep the newest run of each workflow on this commit.
			jq -r --arg sha "$SHA" '[.[] | select(.commit == $sha) | .id as $id | .workflows[] | . + {pipeline: $id}]
				| reduce .[] as $w ({}; if has($w.name) then . else .[$w.name] = $w end) | .[]
				| [(if .status == "success" then "pass"
					elif .status == "pending" or .status == "running" then "pending" else "fail" end),
					.name, "pipeline " + .pipeline] | @tsv' <<<"$json"
			;;
	esac
}

START=$SECONDS errors=0 green=0 none=0
[[ "$CI" == 1 ]] || EXIT_ON_GREEN=0

while true; do
	ok=1
	if state="$(pr_state)"; then
		case "$state" in merged | closed) finish "$state" ;; esac
	else
		ok=0
	fi

	if [[ "$ok" == 1 && "$CI" == 1 ]]; then
		if list="$(checks)"; then
			if [[ -z "$list" ]]; then
				green=0 none=$((none + 1))
				[[ "$EXIT_ON_GREEN" == 1 && "$none" -ge "$SETTLE_POLLS" ]] && finish ci-none
			elif grep -q '^pending' <<<"$list"; then
				green=0 none=0
			elif grep -q '^fail' <<<"$list"; then
				finish ci-failed "$(awk -F '\t' '$1 == "fail" { print "failed=" $2 " " $3 }' <<<"$list")"
			else
				none=0 green=$((green + 1))
				[[ "$EXIT_ON_GREEN" == 1 && "$green" -ge "$SETTLE_POLLS" ]] && finish ci-green
			fi
		else
			ok=0
		fi
	fi

	if [[ "$ok" == 1 ]]; then
		errors=0
	else
		errors=$((errors + 1))
		[[ "$errors" -ge "$MAX_ERRORS" ]] && finish error "message=$(tail -n 1 "$ERR_FILE")"
	fi

	[[ $((SECONDS - START)) -ge "$TIMEOUT" ]] && finish timeout
	sleep "$INTERVAL"
done

---
name: hark-notify
description: >-
  Send the user one push notification to their phone through the Hark `harkctl` CLI when an agent task ends: a pull
  request opened, a long run finished, or a run stopped and needs a person. Checks that `harkctl` is installed and
  signed in, files the push under the repo's project, links the result, and never blocks or fails the parent task.
  Use when another skill or command says to notify the user, or when the user says "notify me when done", "ping my
  phone", "send me a push", "hark me", "let me know on my phone", or "/hark-notify". Not for approval prompts or
  permission routing (use `harkctl notify ask` or `harkctl permissions setup`).
license: MIT
metadata:
  author: frytg
  created-by-agent: claude
  category: productivity
  inspirations:
    - https://hark.fyi/docs#cli
updated: 2026-12-07
---

# Hark notify

The output is one short push on the user's phone that says what finished, whether it worked, and where to look. It is
a pointer, not a report: the full report stays in the harness. A missing or broken Hark setup never changes the outcome
of the task that called this skill.

## When to use

- A command or skill such as `auto-pr` reaches its end and says to notify the user.
- The user asked to be told on their phone when a long task finishes.
- An unattended run stopped and needs a person to act.

## Workflow

1. **Check the CLI.** Run `command -v harkctl`. If it is missing, skip the push, say "Hark push skipped: harkctl not
   installed (`npm install -g harkctl`)" in the report, and stop.
2. **Check the session.** Run `harkctl auth status` and read `authenticated` from its JSON. If it is not `true`, skip
   the push, say "Hark push skipped: run `harkctl auth login`" in the report, and stop. Never run `auth login`
   yourself, because it opens a browser and waits for the user.
3. **Write the push.** Keep every field short and free of private detail, because the text leaves the machine:

   - `--title`: the harness that did the work (`Claude Code`, `Cursor`, `Droid`, `pi`).
   - `--project`: the repository name from `basename "$(git rev-parse --show-toplevel)"`. Leave it out when the name
     is empty, because `harkctl` exits `2` on an empty `--project`.
   - `--summary`: the outcome in at most 60 characters, starting with ✅ for success or ⚠️ for a stop.
   - body: one to three plain sentences. Name the result (pull request title and number, or the task) and, for a stop,
     the reason and the next action.
   - `--url`: the pull request, issue, or run URL when there is one.
   - `--idempotency-key`: a stable key for this result, such as `pr-<repo>-<number>-<short head sha>`, so a retry does
     not send a second push. Use 1 to 200 characters.

   Never put secrets, tokens, diffs, file contents, command output, or absolute paths in any field.

4. **Send it once.** Pass each value as its own quoted argument:

   ```sh
   harkctl notify "Opened #42 'Add retry to sync job' on acme-api. CI is running." \
     --title "Claude Code" \
     --project "acme-api" \
     --summary "✅ PR #42 opened" \
     --url "https://github.com/acme/acme-api/pull/42" \
     --idempotency-key "pr-acme-api-42-1a2b3c4"
   ```

5. **Read the result.** Exit `0` with `"accepted"` of 1 or more means a device took the push. Exit `7` means no device
   accepted it. Any other failure means the push did not go out. Don't retry, and don't let a failure change the
   parent task's result.

## Report

Add one line to the parent task's report: `Hark push sent` with the notification id, or `Hark push skipped: <reason>`.

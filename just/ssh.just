# load "Agent SSH Key" and "Servers PQ SSH Key" into the Homebrew ssh-agent (default 8h). see docs/1PASSWORD_SSH.md.
[group('SSH')]
ssh-add-key lifetime='8h':
	#!/usr/bin/env zsh
	set -euo pipefail

	token_file="$HOME/.config/1Password/herdr.token"
	sock="$HOME/.ssh/agent-herdr.sock"
	pub="$HOME/.ssh/agent.pub"

	# Homebrew OpenSSH 10.6: macOS ships 10.5, which can't hold ML-DSA keys
	ssh_bin="$(brew --prefix openssh)/bin"
	if [[ ! -x "$ssh_bin/ssh-agent" ]]; then
		echo 'error: Homebrew openssh missing, run `brew install openssh`' >&2
		exit 1
	fi
	path=("$ssh_bin" $path)

	if [[ ! -s "$token_file" ]]; then
		echo "error: missing service account token at $token_file" >&2
		exit 1
	fi
	if ! command -v op >/dev/null 2>&1; then
		echo 'error: op CLI not on PATH' >&2
		exit 1
	fi

	# fail instead of blocking on a passphrase prompt (op returns an unencrypted key)
	export DISPLAY=
	export SSH_ASKPASS=
	export SSH_ASKPASS_REQUIRE=never

	export SSH_AUTH_SOCK="$sock"
	rc=0
	ssh-add -l >/dev/null 2>&1 || rc=$?
	# 0 = has keys, 1 = empty but reachable, 2 = no agent
	if [[ "$rc" -eq 2 ]]; then
		mkdir -p "$HOME/.ssh"
		chmod 700 "$HOME/.ssh"
		rm -f "$sock"
		ssh-agent -a "$sock" >/dev/null
		echo "ok: started ssh-agent at $sock"
	else
		echo "ok: using $sock"
	fi

	export OP_SERVICE_ACCOUNT_TOKEN="$(cat "$token_file")"
	unset OP_CONNECT_HOST OP_CONNECT_TOKEN

	# post-quantum key for the NixOS hosts, stored as a document (see ssh-new-key).
	# loaded first: ssh offers agent keys in the order they were added. a host that
	# rejects it (GitHub, Tangled) costs one extra offer before Agent SSH Key.
	if pq_key="$(op document get 'Servers PQ SSH Key' --vault Agentic 2>/dev/null)"; then
		print -r -- "$pq_key" | ssh-add -t '{{ lifetime }}' -
		echo "ok: loaded Servers PQ SSH Key (lifetime {{ lifetime }})"
	else
		echo "warning: no 'Servers PQ SSH Key' in Agentic, run \`just ssh-new-key 'Servers PQ SSH Key'\`" >&2
	fi

	umask 077
	mkdir -p "$HOME/.ssh"
	op read 'op://Agentic/Agent SSH Key/public key' > "$pub"
	chmod 644 "$pub"

	op read 'op://Agentic/Agent SSH Key/private key?ssh-format=openssh' \
		| ssh-add -t '{{ lifetime }}' -
	echo "ok: loaded Agent SSH Key (lifetime {{ lifetime }})"

	# gcloud compute ssh passes `-i ~/.ssh/google_compute_engine` with IdentitiesOnly=yes.
	# a public-key stub at that path makes ssh sign with the matching agent key.
	gce="$HOME/.ssh/google_compute_engine"
	if [[ -e "$gce" && "$(head -c 5 "$gce")" == '-----' ]]; then
		echo "warning: $gce holds a private key, gcloud keeps using it" >&2
	else
		cp "$pub" "$gce"
		cp "$pub" "$gce.pub"
		chmod 600 "$gce"
		chmod 644 "$gce.pub"
		echo "ok: gcloud compute ssh uses Agent SSH Key"
	fi

	ssh-add -l
alias sshk := ssh-add-key

# create a post-quantum (mldsa44-ed25519) SSH key as an Agentic vault document. see docs/1PASSWORD_SSH.md.
[group('SSH')]
ssh-new-key name:
	#!/usr/bin/env zsh
	set -euo pipefail

	name={{ quote(name) }}
	# Homebrew OpenSSH 10.6 writes the standard key type; macOS 10.5 writes the pre-standard
	# ssh-mldsa44-ed25519@openssh.com, which 10.6 servers reject.
	ssh_bin="$(brew --prefix openssh)/bin"
	if [[ ! -x "$ssh_bin/ssh-keygen" ]]; then
		echo 'error: Homebrew openssh missing, run `brew install openssh`' >&2
		exit 1
	fi
	path=("$ssh_bin" $path)
	export OP_SERVICE_ACCOUNT_TOKEN="$(cat "$HOME/.config/1Password/herdr.token")"

	# ssh-keygen only writes files: the private key lives in this temp dir until the recipe exits.
	umask 077
	tmp="$(mktemp -d)"
	trap 'rm -rf "$tmp"' EXIT

	ssh-keygen -t mldsa44-ed25519 -N '' -C "$name" -f "$tmp/key" -q
	op document create "$tmp/key" --title "$name" --file-name key --vault Agentic >/dev/null
	echo "ok: stored '$name' in Agentic. public key:"
	cat "$tmp/key.pub"

# check that a host negotiates post-quantum key exchange (mlkem/sntrup) and show the auth key type.
[group('SSH')]
ssh-test-host host:
	#!/usr/bin/env zsh
	set -euo pipefail

	host={{ quote(host) }}
	# offer the client's built-in list, so a KexAlgorithms pin in ~/.ssh/config can't hide what the server picks
	defaults="$(ssh -G -F /dev/null "$host" 2>/dev/null | awk '/^kexalgorithms /{print $2}')"

	out="$(ssh -v -T -o BatchMode=yes -o ConnectTimeout=8 -o ControlPath=none \
		-o KexAlgorithms="$defaults" "$host" true </dev/null 2>&1 || true)"

	kex="$(print -r -- "$out" | awk '/kex: algorithm:/{print $NF; exit}')"
	hostkey="$(print -r -- "$out" | awk '/kex: host key algorithm:/{print $NF; exit}')"
	# the key type is the word before the SHA256 fingerprint
	auth="$(print -r -- "$out" | awk '/Server accepts key:/{for (i = 2; i <= NF; i++) if ($i ~ /^SHA256:/) {print $(i-1); exit}}')"

	if [[ -z "$kex" ]]; then
		print -r -- "$out" | grep -vE '^debug' >&2
		echo "error: no key exchange with $host" >&2
		exit 1
	fi

	echo "host:     $host"
	echo "kex:      $kex"
	echo "host key: $hostkey"
	echo "auth key: ${auth:-none accepted}"

	if [[ "$kex" == mlkem* || "$kex" == sntrup* ]]; then
		echo 'PASS: post-quantum key exchange'
	else
		echo 'FAIL: classical key exchange'
		exit 1
	fi

# list keys registered in the ssh-agent (fingerprints).
[group('SSH')]
ssh-keys:
	#!/usr/bin/env zsh
	set -euo pipefail

	export SSH_AUTH_SOCK="$HOME/.ssh/agent-herdr.sock"
	echo "agent: $SSH_AUTH_SOCK"
	rc=0
	ssh-add -l || rc=$?
	# 1 = agent is up and empty. ssh-add already printed that.
	if [[ "$rc" -eq 1 ]]; then
		exit 0
	fi
	if [[ "$rc" -eq 2 ]]; then
		echo 'error: no ssh-agent on that socket, run `just ssh-add-key`' >&2
	fi
	exit "$rc"

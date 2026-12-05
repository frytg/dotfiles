# create a post-quantum age key in a temp dir and store it in 1password with its public key (see docs/BACKUPS.md)
[group('ENCRYPTION')]
create-age-key name="key":
	#!/usr/bin/env zsh
	set -e -o pipefail
	dir=$(mktemp -d)
	trap 'rm -rf "$dir"' EXIT
	key="$dir/{{ name }}.txt"
	age-keygen -o "$key"
	if ! grep -q '^AGE-SECRET-KEY-PQ-1' "$key"; then
		echo "age-keygen made a classical key, need age >= 1.3 for post-quantum keys" >&2
		exit 1
	fi
	id=$(op document create "$key" --title "Age key > {{ name }}" --tags "age" --file-name "{{ name }}.txt" --vault "Agentic" --format json | jq -r '.uuid')
	op item edit "$id" --vault "Agentic" "public key[text]=$(age-keygen -y "$key")" > /dev/null
	echo "stored Age key > {{ name }} ($id), local copy deleted"

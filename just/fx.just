# apply shared fx preferences to this machine (see fx/README.md)
[group('FX')]
fx-config:
	#!/usr/bin/env zsh
	set -e
	if ! command -v fx >/dev/null 2>&1; then
		echo 'error: fx not on PATH — run `just install-fx` first' >&2
		exit 1
	fi
	fx config set effort high
	fx config set fast_mode false
	fx config set status_line.context true
	fx config set status_line.session true
	fx config set status_line.workspace true

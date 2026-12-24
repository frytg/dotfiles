# install NixOS
[group('INSTALL')]
install-nix:
	# see https://nixos.org/download/
	sh <(curl -L https://nixos.org/nix/install)

# install PI.dev
[group('INSTALL')]
install-pi:
	bun add -g --ignore-scripts @earendil-works/pi-coding-agent

# install bun via mise. pins the resolved version into ~/.config/mise/config.toml
[group('INSTALL')]
install-bun:
	#!/usr/bin/env zsh
	set -e
	if ! command -v mise >/dev/null 2>&1; then
		echo 'error: mise not on PATH' >&2
		exit 1
	fi
	mise use --global bun@latest
	mise install bun@latest
	mise reshim

# install python 3.14 via mise. pins the resolved version into
# ~/.config/mise/config.toml (link.sh symlinks it from mise/config.toml —
# committed). Ambient python for tooling; gcloud ships its own bundled
# interpreter and currently caps at python 3.13, so don't point gcloud
# at this via CLOUDSDK_PYTHON until upstream adds 3.14 support.
[group('INSTALL')]
install-python:
	#!/usr/bin/env zsh
	set -e
	if ! command -v mise >/dev/null 2>&1; then
		echo 'error: mise not on PATH' >&2
		exit 1
	fi
	mise use --global python@3.14
	mise install python@3.14
	mise reshim

# install cursor agent cli
[group('INSTALL')]
install-cursor:
	curl -fsS https://cursor.com/install | bash

# install cursor agent cli
[group('INSTALL')]
install-factory:
	curl -fsSL https://app.factory.ai/cli | sh

# install Devin CLI
[group('INSTALL')]
install-devin:
	curl -fsSL https://cli.devin.ai/install.sh | bash

# install claude code cli
[group('INSTALL')]
install-claude:
	curl -fsSL https://claude.ai/install.sh | bash

# install or update the Perplexity CLI into ~/.local/bin without editing shell startup files (see docs/PERPLEXITY.md)
[group('INSTALL')]
install-perplexity:
	#!/usr/bin/env zsh
	set -e
	if command -v perplexity >/dev/null 2>&1; then
		perplexity update
	else
		curl -fsSL https://releases.perplexity.ai/install.sh | sh -s -- --no-modify-path
	fi
alias update-perplexity := install-perplexity

# install herdr core
[group('INSTALL')]
install-herdr:
	# this install herdr core
	curl -fsSL https://releases.herdr.dev/app/install.sh | sh

# instal cursor origin (git) cli
[group('INSTALL')]
install-origin:
	curl -fsSL https://downloads.cursor.com/origin/install.sh | sh
	origin auth login

# install Vercel fx CLI
[group('INSTALL')]
install-fx:
	curl -fsSL https://fx.sh/setup.sh | bash

# install Cua Driver (native GUI automation CLI + MCP server, see docs/CUA.md)
[group('INSTALL')]
install-cua-driver:
	/bin/bash -c "$(curl -fsSL https://cua.ai/driver/install.sh)"
alias install-cua := install-cua-driver

# install Rust/ Cargo
[group('INSTALL')]
install-rust:
	curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# install Google Cloud CLI (gcloud) via the official upstream installer.
# non-interactive: --disable-prompts suppresses interactive questions. The
# installer only accepts --disable-prompts and --install-dir; anything else
# makes it print usage and exit 2. Usage reporting is opted out via the
# CLOUDSDK_CORE_DISABLE_USAGE_REPORTING env var, which install.sh honors.
# https://cloud.google.com/sdk/docs/install-sdk
[group('INSTALL')]
install-gcloud:
	CLOUDSDK_CORE_DISABLE_USAGE_REPORTING=true curl https://sdk.cloud.google.com | bash -s -- --disable-prompts
	gcloud components install gke-gcloud-auth-plugin

# install/upgrade the latest oMLX macOS app from GitHub releases, including beta
# https://github.com/jundot/omlx/releases
[group('INSTALL')]
install-omlx:
	#!/usr/bin/env zsh
	exec scripts/install-omlx.sh

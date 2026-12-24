import 'just/bootstrap.just' # machine bootstrap recipes (link, run, up — symlinks + sync the dotfiles)
import 'just/install.just' # one-shot installer recipes (nix, pi, cursor, fx, omlx)
import 'just/mac.just' # macos-specific tweaks (defaults, reload, pmset)
import 'just/ollama.just'
import 'just/uzu.just' # uzu local inference: build from source, chat, serve (see docs/UZU.md)
import 'just/fx.just' # apply shared fx preferences (see fx/README.md)
import 'just/herdr.just' # herdr usage and performance stats CLI (see herdr-app/README.md)
import 'just/firecrawl.just' # firecrawl-local: install, serve, scrape, crawl, map (see docs/FIRECRAWL.md)
import 'just/beszel.just' # beszel monitoring agent, opt-in per machine (see docs/BESZEL.md)
import 'just/mise.just' # mise tooling
import 'just/hooks.just' # git hooks via hk (pre-commit secret scan)
import 'just/server.just' # headless server provisioning from a fresh clone (no homebrew, no macos)
import 'just/sandbox.just' # ephemeral sandbox management (namespace/nsc)
import 'just/age.just' # age key recipes (create, derive pubkey, push to 1password)
import 'just/encryption.just' # pgp + sops helpers (decrypt, rotate, edit secret files)
import 'just/nostr.just' # nostr key recipes (nsec/npub generation, push to 1password)
import 'just/ssh.just' # load the agent ssh key from 1Password (service account)

default:
	just --list

# use a default sops file, or allow to be overridden by SOPS_ENV_FILE environment variable
DEFAULT_SOPS_FILE := '.env.sops.yaml'
SELECTED_SOPS_FILE := env('SOPS_ENV_FILE', DEFAULT_SOPS_FILE)
CURRENT_NODE_VERSION := '26'

# run a command with the selected sops file (injecting environment variables)
_env *args:
	sops exec-env --same-process {{ SELECTED_SOPS_FILE }} "{{ args }}"

# provision ambient node via mise (install + global pin + reshim).
# peels off leftover nub node shims so `node` resolves through mise.
# https://mise.jdx.dev/lang/node.html
[group('SYSTEM')]
node:
	#!/usr/bin/env zsh
	set -e
	if ! command -v mise >/dev/null 2>&1; then
		echo 'error: mise not on PATH — run `just brew` first' >&2
		exit 1
	fi
	mise use --global node@{{ CURRENT_NODE_VERSION }}
	mise install node@{{ CURRENT_NODE_VERSION }}
	mise reshim
	if [[ -d "$HOME/.nub/node-shim" ]]; then
		rm -rf "$HOME/.nub/node-shim"
		echo "ok: removed ~/.nub/node-shim"
	fi
	echo "ok: node $(mise exec -- node -v) via $(mise which node)"

# run brew install and updates. installs Homebrew if missing, then applies the Brewfile.
[group('SYSTEM')]
brew:
	#!/usr/bin/env zsh
	set -e
	if ! command -v brew >/dev/null 2>&1; then
		echo 'Installing Homebrew for you.'
		/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
	fi
	brew bundle

# uninstall formulae and taps that were removed from the Brewfile
[group('SYSTEM')]
brew-uninstall:
	-moshi-hook uninstall
	-brew services stop moshi-hook
	-brew uninstall moshi-hook
	-brew untap rjyo/moshi
	-brew uninstall depot
	-brew untap depot/tap
	-brew uninstall nub
	-brew untap nubjs/tap
	-brew uninstall biome
	-brew uninstall flyctl
	-brew uninstall daytona
	-brew untap daytonaio/cli
	-brew uninstall pyenv
	-gpgconf --kill gpg-agent
	-brew uninstall gnupg pinentry
	-brew uninstall ruby
	-rm -f ~/.cache/zsh/gemdir
	-mise uninstall --all conda:hurl

# fix zsh compinit "insecure directories" prompt
# Homebrew on macOS makes /opt/homebrew/share group-writable (drwxrwxr-x),
# which trips compaudit's security check and makes compinit prompt on startup.
# Run this if you see: "zsh compinit: insecure directories, run compaudit for list."
[group('SYSTEM')]
fix-zsh-completions:
	@if [ -d /opt/homebrew/share ]; then \
		chmod g-w /opt/homebrew/share && echo "ok: /opt/homebrew/share is no longer group-writable"; \
	else \
		echo "skipped: /opt/homebrew/share not found"; \
	fi
	rm -f "$HOME/.zcompdump"
	@echo "ok: removed ~/.zcompdump — compinit will rebuild it on next shell"

# rebuild zsh completion cache: ~/.zcompdump (parsed completions) and
# ~/.zsh_completions/_kubectl (precompiled, avoids 5s `kubectl completion`
# spawn on every shell). Run after installing new tools that ship completions
# or after upgrading kubectl.
[group('SYSTEM')]
refresh-completions:
	rm -f "$HOME/.zcompdump"
	mkdir -p "$HOME/.zsh_completions"
	@if command -v kubectl >/dev/null 2>&1; then \
		kubectl completion zsh > "$HOME/.zsh_completions/_kubectl" 2>/dev/null \
			&& echo "ok: rebuilt ~/.zsh_completions/_kubectl" \
			|| echo "warn: kubectl completion failed"; \
	else \
		echo "skipped: kubectl not on PATH"; \
	fi
	@if command -v rex >/dev/null 2>&1; then \
		rex completion zsh > "$HOME/.zsh_completions/_rex" 2>/dev/null \
			&& echo "ok: rebuilt ~/.zsh_completions/_rex" \
			|| echo "warn: rex completion failed"; \
	else \
		echo "skipped: rex not on PATH"; \
	fi
	@echo "ok: removed ~/.zcompdump — compinit will rebuild it on next shell"

[group('SYSTEM')]
clear:
	-brew cleanup --prune-prefix
	-brew cleanup -s
	-rm -rf "$(brew --cache)"
	-rm -rf /tmp/bun-*
	-rm -rf ~/.bun/install/cache
	-npm cache clean --force
	-npm cache verify
	-docker system prune -a --volumes
	-container prune
	-cargo clean
alias clean := clear

# update rust packages
[group('RUST')]
update-rust:
	-rustup update

# update pi and extensions
[group('PI')]
update-pi:
	pi update
	sleep 2
	dotenvx run -f ~/.dotfiles/.pi/.env.personal -- pi update --extensions

[group('LINT')]
lint:
	oxlint

[group('LINT')]
format:
	oxfmt

# check formatting without writing files
[group('LINT')]
format-check:
	oxfmt --check

alias sshhosts := ssh-hosts

# edit local ssh known host config
[group('SSH')]
ssh-hosts:
	nano ~/.ssh/known_hosts

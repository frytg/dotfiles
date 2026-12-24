# Brewfile
# Install with: brew bundle
# Docs: https://docs.brew.sh/Brew-Bundle-and-Brewfile

# --- Taps ---
# Homebrew 6+ requires explicit trust for non-official taps before loading their Ruby.
tap "cloudflare/cloudflare", trusted: true
tap "derailed/k9s", trusted: true
tap "dotenvx/brew", trusted: true
tap "emqx/mqttx", trusted: true
tap "entireio/tap", trusted: true
tap "hashicorp/tap", trusted: true
tap "namespacelabs/namespace", trusted: true
tap "nats-io/nats-tools", trusted: true
tap "probe-rs/probe-rs", trusted: true
tap "skyhook-io/tap", trusted: true
# Tangled 307-redirects https://tangled.org/tangled.org/homebrew-tap to its knot URL.
# Homebrew rewrites origin on redirect and invalidates the pre-redirect trust entry, so pin
# the resolved knot URL (keep the trailing slash: Homebrew only normalizes github/gitlab/codeberg).
tap "tangled/tap", "https://knot1.tangled.sh/did:plc:oakhh4jw7o2dan4bjp26j7mg/", trusted: true
tap "hashicorp/tap", trusted: true

# --- Formulas ---
brew "age"
brew "agent-browser" # https://agent-browser.dev — run `agent-browser install` once to fetch Chrome for Testing
brew "awscli"
brew "brotli"
brew "cosign"
brew "crane"
brew "container" # https://github.com/apple/container
brew "cloudflare/cloudflare/cloudflared"
brew "namespacelabs/namespace/nsc"
brew "dotenvx"
brew "ffmpeg"
brew "goat"
brew "gh" # https://cli.github.com
brew "glab" # https://gitlab.com/gitlab-org/cli
brew "helm"
brew "htop"
brew "httpstat"
brew "hugo"
brew "huggingface-cli"
brew "hunk" # https://hunk.dev
brew "hurl"
brew "hyperfine"
brew "imagemagick" # magick
brew "jq"
brew "just"
brew "k9s"
brew "kubernetes-cli"
brew "libpq"
brew "llama.cpp"
brew "mactop"
brew "minijinja-cli"
brew "mise"
brew "mqttx-cli" # EMQX
brew "nats-io/nats-tools/nats" # https://github.com/nats-io/natscli
brew "openssh" # OpenSSH 10.6+ for ssh-mldsa44-ed25519 keys; macOS ships 10.5
brew "opentofu"
brew "ouch"
brew "pkl"
brew "probe-rs" # Rust probe-rs
brew "rage"
brew "restic"
brew "rsync"
brew "scw"
brew "skyhook-io/tap/radar" # https://radarhq.io/docs/install
brew "smartmontools" # smartctl for drive SMART status
brew "sops"
brew "tangled/tap/tangled" # https://cli.tangled.org
brew "terraform" # hashicorp/tap
brew "valkey"
brew "yq"
brew "zsh-autosuggestions" # history suggestions while typing, loaded in .zshrc
brew "zsh-syntax-highlighting" # colors commands while typing, loaded in .zshrc

# --- Casks ---
cask "1password-cli"
cask "git-sync" # https://github.com/entireio/git-sync

# shell startup notes:
#   - PATH and fpath are deduplicated (typeset -U), so nested shells don't
#     grow them. Prepending an entry that already exists moves it to the front.
#   - Node is managed by mise (not nvm/fnm/nub shim). See .agents/AGENTS.md
#     → "Runtimes". Interactive shells use `mise activate`; login shells
#     and IDEs get shims from .zprofile.
#   - kubectl completion is precompiled to ~/.zsh_completions/_kubectl by
#     link.sh, then picked up via fpath. Run `just refresh-completions`
#     to rebuild after upgrading kubectl.
#   - Ruby, Python and other runtimes come from mise per project, not globally.
#   - After changing this file, run `just refresh-completions` to rebuild
#     ~/.zcompdump so new completions register.

typeset -U path fpath

# ---- env vars ---------------------------------------------------------------

export DO_NOT_TRACK=1
export HOMEBREW_NO_ANALYTICS=1
export XDG_CONFIG_HOME="$HOME/.config"
export OP_SERVICE_ACCOUNT_TOKEN="$(cat ~/.config/1Password/herdr.token)"
unset OP_CONNECT_HOST OP_CONNECT_TOKEN
# always the Homebrew ssh-agent that `just ssh-add-key` starts: the launchd agent
# herdr and macOS export is OpenSSH 10.5 and can't hold ML-DSA keys.
export SSH_AUTH_SOCK="$HOME/.ssh/agent-herdr.sock"

# ---- completion system ------------------------------------------------------

# Custom completions (precompiled kubectl, etc.) take precedence over Homebrew's.
fpath=("$HOME/.zsh_completions" "/opt/homebrew/share/zsh/site-functions" $fpath)
autoload -Uz compinit
# -C reuses the dump without checking for new completion files, so rebuild
# it when a completion dir changed since the last dump (brew install/uninstall
# touches the dir mtime). -i skips insecure dirs instead of prompting.
# `just refresh-completions` forces a full rebuild.
_zcompdump="$HOME/.zcompdump"
_zcomp_stale=0
[[ -s "$_zcompdump" ]] || _zcomp_stale=1
for _zcomp_dir in "$HOME/.zsh_completions" /opt/homebrew/share/zsh/site-functions; do
  [[ "$_zcomp_dir" -nt "$_zcompdump" ]] && _zcomp_stale=1
done
if (( _zcomp_stale )); then
  rm -f "$_zcompdump"
  compinit -i -d "$_zcompdump"
else
  compinit -C -d "$_zcompdump"
fi
unset _zcompdump _zcomp_stale _zcomp_dir

# ---- PATH -------------------------------------------------------------------

# One assignment per logical group, all relative to $path. Assign the array,
# not the PATH scalar: zsh 5.9 applies typeset -U only to array assignments.
# gcloud's bin dir comes from its path.zsh.inc below.
# Order: Homebrew, system, language toolchains, project-local.
path=(/opt/homebrew/bin /usr/local/bin /usr/bin /bin $path)
path=("$HOME/.bun/bin" "$HOME/.cargo/bin" "$HOME/.local/bin" "$HOME/.lmstudio/bin" $path)
path=(/opt/homebrew/opt/libpq/bin $path)

# Bun shell completion
[ -s "$HOME/.bun/_bun" ] && source "$HOME/.bun/_bun"

# ---- gcloud -----------------------------------------------------------------

[ -f "$HOME/google-cloud-sdk/path.zsh.inc" ] && . "$HOME/google-cloud-sdk/path.zsh.inc"
[ -f "$HOME/google-cloud-sdk/completion.zsh.inc" ] && . "$HOME/google-cloud-sdk/completion.zsh.inc"

# ---- mise (node + other tools) ---------------------------------------------

# Activate after PATH is assembled so mise can prepend its tool dirs and re-
# resolve on chpwd (.node-version / .nvmrc / package.json#devEngines). Login
# shells already get shims from .zprofile for GUI/IDE contexts.
# https://mise.jdx.dev/getting-started.html#activate-mise
# mise rebuilds PATH from the value it sees here on every prompt, so dedupe
# whatever third-party scripts (gcloud, cargo env) added as scalars first.
path=($path)
if command -v mise >/dev/null 2>&1; then
  eval "$(mise activate zsh)"
fi

# ---- aliases / user functions ----------------------------------------------

source ~/.aliases

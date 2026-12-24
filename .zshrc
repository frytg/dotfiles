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
export CLICOLOR=1 # colored `ls` output in terminals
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

# Tab opens a menu to move through with the arrow keys. Lowercase input also
# matches uppercase names, tried only when there is no exact-case match.
zstyle ':completion:*' menu select
zstyle ':completion:*' matcher-list '' 'm:{a-z}={A-Z}'
# Color the menu like `ls` does, with the selected entry on yellow.
zstyle ':completion:*' list-colors 'di=34' 'ln=35' 'ex=31' 'ma=30;43'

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

# ---- prompt -----------------------------------------------------------------

# Two lines: [user@host over ssh] path, git branch (* = uncommitted changes),
# run time of slow commands, then an arrow that is red after a failed command.
# Git and timing text goes through psvar (%1v, %2v), so zsh never expands
# special characters in a branch name.
zmodload zsh/datetime
autoload -Uz add-zsh-hook

PROMPT_SLOW_SECONDS=5

# Remember when a command starts.
_prompt_preexec() { _prompt_started=$EPOCHREALTIME }

# Collect the git state and the last command's run time before each prompt.
_prompt_precmd() {
  local line head oid dirty
  local -i elapsed
  psvar=('' '')

  if [[ -n "$_prompt_started" ]]; then
    (( elapsed = EPOCHREALTIME - _prompt_started ))
    if (( elapsed >= 3600 )); then
      psvar[2]="$(( elapsed / 3600 ))h$(( elapsed % 3600 / 60 ))m"
    elif (( elapsed >= 60 )); then
      psvar[2]="$(( elapsed / 60 ))m$(( elapsed % 60 ))s"
    elif (( elapsed >= PROMPT_SLOW_SECONDS )); then
      psvar[2]="${elapsed}s"
    fi
    unset _prompt_started
  fi

  # --no-optional-locks keeps this from blocking a git command in another pane.
  for line in "${(@f)$(git --no-optional-locks status --porcelain=v2 --branch 2>/dev/null)}"; do
    case "$line" in
      '# branch.oid '*) oid="${line#\# branch.oid }" ;;
      '# branch.head '*) head="${line#\# branch.head }" ;;
      '#'*|'') ;;
      *) dirty='*'; break ;;
    esac
  done
  [[ "$head" == '(detached)' ]] && head="${oid[1,7]}"
  [[ -n "$head" ]] && psvar[1]="$head$dirty"
}

add-zsh-hook preexec _prompt_preexec
add-zsh-hook precmd _prompt_precmd

PROMPT="${SSH_CONNECTION:+%F{yellow\}%n@%m%f }"
# The Herdr theme shows ANSI green and cyan as the same color, so don't pair them.
PROMPT+='%B%F{blue}%~%f%b%(1V. %F{magenta}%1v%f.)%(2V. %F{yellow}%2v%f.)'
PROMPT+=$'\n''%(?.%F{green}.%F{red})❯%f '

# ---- aliases / user functions ----------------------------------------------

source ~/.aliases

# ---- line editor plugins ----------------------------------------------------

# Grey suggestions from history (right arrow accepts) and colored commands while
# typing. Keep these last: highlighting wraps every widget defined before it.
ZSH_AUTOSUGGEST_HIGHLIGHT_STYLE='fg=242'
for _zsh_plugin in zsh-autosuggestions zsh-syntax-highlighting; do
  _zsh_plugin="/opt/homebrew/share/$_zsh_plugin/$_zsh_plugin.zsh"
  [[ -r "$_zsh_plugin" ]] && source "$_zsh_plugin"
done
unset _zsh_plugin

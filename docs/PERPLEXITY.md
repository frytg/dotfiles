# Perplexity CLI

The [Perplexity CLI](https://github.com/perplexityai/perplexity) (`perplexity`) runs Perplexity Computer from the
terminal and connects local machines as remote devices. Install and update wiring lives in
[`just/install.just`](../just/install.just) and [`just/bootstrap.just`](../just/bootstrap.just); Agent Plugin import for
this repo's skills is covered in [`skills/README.md`](../skills/README.md#install-as-an-agent-plugin-perplexity-computer-etc).

## Install and update

- Run `just install-perplexity` (alias `update-perplexity`). When `perplexity` is not on `PATH`, it runs the official
  installer with `--no-modify-path`; when `perplexity` is already installed, it runs `perplexity update`.
- `--no-modify-path` keeps the installer from appending a `PATH` block to the symlinked [`.zshrc`](../.zshrc), which
  already adds `~/.local/bin` to `path`.
- The installer places versions under `~/.local/share/perplexity/cli` (or `$XDG_DATA_HOME/perplexity/cli`) and links the
  command at `~/.local/bin/perplexity`. It will not overwrite an existing `perplexity` owned by another installer.
- `just run` and `just up` ([`just/bootstrap.just`](../just/bootstrap.just)) run `-perplexity update` alongside the
  other agent CLI updates.
- While a `perplexity connect` device connection is running, the CLI checks for updates hourly by default. Check status
  with `perplexity update --check`, turn background updates off with `perplexity update --auto-update off`, or interrupt
  busy connections immediately with `perplexity update --force`.
- Exit status `8` (`update_required`) means the installed CLI is older than the minimum supported release; run
  `perplexity update` before retrying.

## Skills

Perplexity CLI does not watch a global local skills folder (`~/.agents/skills`, `~/.perplexity/skills`, or
`~/.claude/skills`) at runtime. Local skills reach Computer in three ways:

- **Repository skills (connected devices only):** commit `.agents/skills/<name>/SKILL.md`, walked from the session
  folder up to the Git root, or a Codex-style local plugin marketplace at `.agents/plugins/marketplace.json`. Computer
  reads only `name` and `description` from frontmatter, ignores `.claude/skills` in repositories, and does not list
  repository skills in `/` or `perplexity computer skills`. Edits take effect only after starting a new session with
  `/new`.
- **Account skills (Cloud and connected devices):** import existing local skills and commands into your Perplexity
  account:

  ```sh
  perplexity computer import --only skills --dry-run
  perplexity computer import --only skills
  ```

  Import reads `~/.agents/skills`, `~/.claude/skills`, `~/.claude/commands`, installed Claude Code plugins, and
  `~/.codex/skills` (add `--from-checkout` to include the current repository). Re-run after local edits to refresh the
  account copy, then run `/reload` inside an open session.

- **Agent Plugin (Cloud and connected devices):** import this repository from GitHub via its root
  [`plugin.json`](../plugin.json) (see [`skills/README.md`](../skills/README.md#install-as-an-agent-plugin-perplexity-computer-etc)).
  Packages support up to 100 skills, 5,000 files, and 20 MiB.

## Instruction files (`AGENTS.md`)

Instruction files load on connected devices only; Cloud sessions ignore them. Personal files load first, then repository
files from the Git root down to the session folder:

1. `~/.codex/AGENTS.override.md` or `~/.codex/AGENTS.md`
2. `~/.claude/CLAUDE.md` (already symlinked to [`.agents/AGENTS.md`](../.agents/AGENTS.md) by
   [`scripts/link.sh`](../scripts/link.sh))
3. `~/.perplexity/AGENTS.override.md` or `~/.perplexity/AGENTS.md`
4. `AGENTS.override.md` or `AGENTS.md` in the Git root and each directory down to the session folder

Constraints to watch for:

- `CLAUDE.md` inside a repository is ignored, and symlinked repository `AGENTS.md` files are skipped. When a repo needs
  both, keep `AGENTS.md` as a regular file and point `CLAUDE.md` at it.
- Instruction files are read once per session and share a size budget (later files truncate when the budget fills).
  Start a new session with `/new` after edits; `/reload` does not re-read them.
- Verify which files loaded from the session greeting's `Using instructions:` line or `perplexity doctor`.

## Uninstall

There is no `perplexity uninstall` subcommand. Remove the CLI in order so saved device connections and sign-ins are
cleared first:

1. Stop device connections and sign out: `perplexity device reset`. If `perplexity account status` still shows a
   signed-in account (for example with keychain storage), run `perplexity logout --account-only`.
2. Remove the symlink and installed releases (guarding the symlink check so an unrelated `perplexity` binary stays
   intact):

   ```sh
   cli="${XDG_DATA_HOME:-$HOME/.local/share}/perplexity/cli"
   link="${PERPLEXITY_BIN_DIR:-$HOME/.local/bin}/perplexity"
   [ "$(readlink "$link")" = "$cli/current/perplexity" ] && rm "$link"
   rm -rf "$cli"
   ```

3. Optional: delete `~/.perplexity` after backing up any local `AGENTS.md`, settings, or worktrees.

## Upstream docs

- [Install and update](https://github.com/perplexityai/perplexity/blob/main/docs/getting-started/install-and-update.md)
- [Skills](https://github.com/perplexityai/perplexity/blob/main/docs/extend/skills.md)
- [Plugins](https://github.com/perplexityai/perplexity/blob/main/docs/extend/plugins.md)
- [Instruction files](https://github.com/perplexityai/perplexity/blob/main/docs/extend/instruction-files.md)

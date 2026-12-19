# Agent guidance

This repository is **personal dotfiles**: shell config, editor settings, Homebrew automation, and small scripts. Treat changes as **machine-wide** once synced.

For cross-cutting rules (code style, secrets, commits, etc.) see [`.agents/AGENTS.md`](./.agents/AGENTS.md).

## Symlink workflow

- New dotfiles are wired through `link.sh` (or have manual steps documented in `README.md`).
- Editor settings are shared: `.vscode/settings.json` is symlinked to Cursor and VS Code, `.zed/settings.json` to Zed.
- Commands: `commands/` holds slash-command prompts, linked into `~/.claude/commands`, `~/.cursor/commands`, and `~/.factory/commands` by `scripts/link.sh`.
  Keep them portable across all three harnesses (see [`docs/COMMANDS.md`](./docs/COMMANDS.md)).
- Herdr: `herdr-app/` holds the window app config (keys, settings, theme, layout, mods), wired in `link.sh`.
- Rex: `rex/init.lua` is linked to `~/.config/rex/init.lua` by `scripts/link.sh`. `skills/rex/SKILL.md` and the Rex hook in `claude/settings.json` are written by `rex skill setup`; rerun it rather than hand-editing them.
- Tangled: `tangled/` holds the Deep Sage custom stylesheet for tangled.org (applied via Stylus or a browser CSS injector; not symlinked). `skills/tangled/SKILL.md` is the `tangled` CLI's own skill, copied from `tangled skill path` by `just run`; rerun it rather than hand-editing the file. House Tangled guidance goes in `skills/tangled-ci/` or the skill that uses it.
- Droid: `factory/settings.json`, `factory/mcp.json`, `factory/statusline.sh`, and `.agents/AGENTS.md` are linked into `~/.factory/` by `scripts/link.sh`.
  Keep `~/.factory/` itself local because it also holds auth, sessions, and machine-specific settings.
- fx: `scripts/link.sh` links `fx/agents/` and `.agents/AGENTS.md` into `~/.fx/`. fx refuses a linked `settings.json`, so put shared preferences in `just fx-config` (see [`fx/README.md`](./fx/README.md)).

## Skills

- New skills live in `skills/<name>/SKILL.md` in this repo (flat under `skills/`, no nested category folders), with `metadata.category` set in frontmatter (`engineering`, `productivity`, `writing`, `media`, `social`, `ard`; create a new category value only when none fits).
- Each skill is a `SKILL.md` with YAML frontmatter (`name`, `description`) and a Markdown body, plus optional
  `references/`, `scripts/`, and `assets/` folders, per the
  [Agent Skills spec](https://agentskills.io/specification.md). Portability rules and the synthetic-example rule (no
  real names, IDs, internal hosts) live in [`.agents/AGENTS.md`](./.agents/AGENTS.md) and override anything below.
- `scripts/link.sh` wires `skills/` into pi, cursor, and fx. Run `just link` after adding or moving a skill so the harness picks it up. See [`skills/README.md`](./skills/README.md) for the harness discovery paths.
- The whole skills tree ships as an [Agent Plugin](https://agent-plugins.org) ([`plugin.json`](./plugin.json) at the repo root, importable into Perplexity Computer and other Agent Plugins 1.0 clients) and as a Cursor Plugin (`frytg-dotfiles` via [`.cursor-plugin/plugin.json`](./.cursor-plugin/plugin.json) and [`.cursor-plugin/marketplace.json`](./.cursor-plugin/marketplace.json)) and as a Claude Code plugin marketplace (same name, via [`.claude-plugin/`](./.claude-plugin/)). Keep the three manifests' versions and descriptions in sync. See [`skills/README.md`](./skills/README.md) for plugin installation.
- The legacy path `~/.pi/agent/skills/` symlinks to a separate vault — don't add new skills there.

## MCP servers

- Before adding, changing, or removing an MCP server, read [`docs/MCP.md`](./docs/MCP.md).
  Pi uses `.agents/mcp.json`; Claude Code uses the official GitHub plugin. Cursor and Droid use
  separate configs. Run `just mcp` to remove legacy Claude Code MCP entries.

## Editing conventions

- Shell scripts use `zsh` with `set -e`; preserve existing patterns.
- Just recipes follow the [`just-commands`](./skills/just-commands/SKILL.md) skill: one comment line per recipe,
  groups, imports.

## Secrets and safety

- Use the `.gitignore` (`.env`, `keys/*`, `.age*.txt`). For key creation, see `docs/BACKUPS.md`.
- If the user pastes a sensitive value into chat, do not persist it to tracked files unless they explicitly ask.

## Git and PRs

- **Do not create commits or push** unless the user explicitly asks. If they do, follow their stated message style and never modify `git config` or run destructive git operations without explicit request.
- This repo is cloned on multiple hosts; avoid host-specific changes unless scoped to a comment or opt-in script.

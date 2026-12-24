# `rex/`

Config for [Rex](https://www.superlogical.com/rex), the terminal multiplexer. [`scripts/link.sh`](../scripts/link.sh) symlinks [`init.lua`](./init.lua) into `~/.config/rex/init.lua`, the one file Rex reads for key bindings, modes, actions, and settings.

Edit [`init.lua`](./init.lua) here, then run `rex config check` to validate it and `rex config reload` to apply it to the running server.

Three other Rex pieces live elsewhere:

- The agent skill is [`skills/rex/`](../skills/rex/SKILL.md) and the Claude Code session hook is in [`claude/settings.json`](../claude/settings.json). Both are written by `rex skill setup`, so rerun it after a Rex update instead of editing them by hand.
- Zsh completion is generated into `~/.zsh_completions/_rex` by `just link` and `just refresh-completions`. It is skipped when `rex` is not on `PATH`.
- The `rex` CLI ships inside the Rex app, which only adds it to `PATH` in its own terminals. [`scripts/link.sh`](../scripts/link.sh) links it into `~/.local/bin/rex` for every other terminal, and skips that when the app's server is not installed. Open Rex once, then run `just link`.

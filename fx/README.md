# fx configuration

Shared [fx](https://fx.sh/docs) preferences and agent profiles. Only some files in `~/.fx/` can be symlinks, so the
setup has two parts:

- `just link` ([`scripts/link.sh`](../scripts/link.sh)) symlinks [`agents/`](./agents) and
  [`.agents/AGENTS.md`](../.agents/AGENTS.md) into `~/.fx/`.
- `just fx-config` ([`just/fx.just`](../just/fx.just)) applies shared preferences with `fx config set`. Other settings
  stay in place. A rerun resets any of these preferences that you changed locally.

Add a profile as `agents/<name>/profile.json`, with an optional `prompt.md`. fx skips a profile without a
`description`. See [agent profiles](https://fx.sh/docs/configure-fx/agent-profiles).

## Why `settings.json` is not linked

fx 0.0.18 refuses a `settings.json` that is a symlink or a hard link. If `~/.fx/` itself is a symlink, fx can't save
settings and rejects the session path. Git tracking is not the cause. Keep `~/.fx/` a real local folder, because it
also holds sessions, prompt history, and sign-ins. To check whether a newer version accepts links, put a symlinked
`settings.json` in a temporary `FX_HOME` and run `fx config list`.

`fx config set` can't change the provider or the models. Use `fx provider <name>` in a terminal and `/model` in fx.

## Upgrade to 0.0.18

fx 0.0.18 ignores the old `statusLine` key. `just fx-config` writes `status_line`, but `fx config unset` rejects the
old key. Delete the `statusLine` block from `~/.fx/settings.json` by hand to clear the `fx doctor` warning.

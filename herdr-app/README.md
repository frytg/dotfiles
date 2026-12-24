# Herdr app

Window config for herdr-app. Run `just link` to sync it.

## Keys

Migrated from the TUI `[keys]` block. The window has no prefix mode, so `ctrl+a` is a two-key sequence.

- `ctrl-1` through `ctrl-9` selects tabs (`switch_tab`).
- `ctrl-a` then `1` through `9` selects spaces (`prefix+1..9`).
- `alt-1` through `alt-9` focuses the numbered agent from [my-agents](mods/my-agents/main.js) (`my-agents.select_1..9`).
- `ctrl-a` then an arrow, and shift+arrow, moves between spaces (up/down) and tabs (left/right).
- `ctrl-a ctrl-a` in a terminal sends `^A`. A lone `ctrl-a` is the leader and does not.

`cmd-[` and `cmd-]` move between agents.

`cmd-1` through `cmd-9` still selects tabs.

## Theme

The [theme](themes/dark-greeny.json) follows the Deep Sage palette (`docs/DESIGN.md` and
`../board-app/themes/dark-greeny.json`): the window frame and bars (`canvas`) are `void` (`#080B08`), terminal panes
(`background`) sit on `deep-greeny` (`#0C110B`), the sidebar card and Files/Changes panel (`chrome` / `surface`) are
`#131713`, and controls, popovers, and selected rows (`raised` / `selected`) are `#1B201A`. UI secondary text (`muted`)
is `#9FA99B` and tertiary metadata (`dim`) is `#727F6E`. Usage meters turn warning orange (`#F09139`, `ansi5`) at 80%.

Unfocused panes and dividers use the quiet `edge` hairline (`#262D25`), and only the focused pane takes a yellow line
(`#FFFF11`). `blocked` is `#FF958D` and `done` is `#6DE38B`. Panel corners are 8 px. The terminal keeps its own ANSI
colors.
The [settings](settings.json) lock `appearance` to `dark` (`auto_switch = false`).

## Sidebar

The sidebar is a rounded card on the black window, like the panes: an 8 px black margin surrounds it, and its bottom
lines up with the panes. The macOS window buttons sit in its top row.

The [layout](layouts/dan.json) splits the sidebar into two columns under the brand bar: spaces, usage and performance
on the left, agents, the agent launcher and presets on the right. Drag the line between them to change the split. The
outer node keeps the id `sidebar`, because the shipped mods read its width to decide on the compact rail. On the rail,
the spaces column takes the full width and the agents column shrinks to nothing.

Both lists are clones of the shipped mods, so they don't get Herdr's updates. Compare them after an app update.
`just link` copies them into Herdr's home, because Herdr doesn't hot-reload a mod through a symlink. Run it after
every edit.

- [my-spaces](mods/my-spaces/main.js) sets space avatars from the `icons` prop on the `spaces` block in the layout,
  keyed by space name. A value is an emoji, up to two letters on the space's color, a shipped program icon name
  (`nix` for `icons/nix.svg`), or a path in Herdr's home. Spaces without an entry keep their first letter.
  The `colors` prop maps a name prefix to the avatar's `#rrggbb` color, so related spaces share one. The longest
  matching prefix wins; other spaces keep their picked color. With Space marks set to Color under Settings › Look,
  spaces without an entry show a color dot instead of their letter.
  A "Search or run" field above the list opens the command palette, like the shipped sidebar's.
- [my-agents](mods/my-agents/main.js) draws each agent on two lines (name, then detail), plus a third line with the
  machine name for remote agents. Helpers under Settings › Look sets whether an agent's helpers start folded;
  your own folds are kept across restarts, and a helper that needs you always shows.

## Tab bar

The [my-tabs mod](mods/my-tabs/main.js) is a clone of the shipped `tabs` mod. Each tab shows its 1-based number on the
left for keyboard navigation (`cmd-1`-`9` / `ctrl-1`-`9`). A tab nobody named shows its agent's terminal title instead
of the program name, cut to `MAX_TITLE` characters. Tabs you rename keep their name. Titles that are only a folder, a
`user@host` or the program name fall back to the program name. Like the list mods, it is a clone, so compare it with
the shipped `tabs` mod after an app update. `just link` copies it into Herdr's home.

## Status row

The [my-status mod](mods/my-status/main.js) is a clone of the shipped `workspace-status` mod. It spans the whole
window under the sidebar and the panes, has no line above it, and starts with the Settings and Add machine buttons
that used to sit in the sidebar footer. Next to the branch, Open on GitHub (or Tangled, or the remote's host) opens the
focused pane's repo in the browser; it hides when the folder has no `origin` with a web host. Like the other clones,
compare it with the shipped mod after an app update. `just link` copies it into Herdr's home.

## Git panel

The [layout](layouts/dan.json) is a clone of the shipped `main` layout. Its Changes panel runs the
[git-changes mod](mods/git-changes/main.js), a clone of the shipped `changes` mod with a sync row: upstream
ahead/behind, Fetch (`--prune`), Pull (`--ff-only`) and Push (sets the upstream on the first push).
Clones never get Herdr's updates, so compare against the shipped `changes` mod after an app update.
It was rebased on `changes` 0.1.20, so it shares the Files panel's git scan, slows down on slow repos and pauses while
the window is inactive. The layout sets the panels `bare` and draws their card on the `panel` column.
The app writes `gpui-kit.d.ts` and `jsconfig.json` next to the mod for editor types, so they stay out of the repo.

## Issues panel

The Issues button next to Files and Changes opens the [issues mod](mods/issues/main.js): the open issues of the focused
pane's repo, the ones assigned to you first. Click an issue to read it. It lists the newest 100, refreshes every two
minutes while you look at it, and works for GitHub and Tangled repos in spaces on this computer. The repo comes from the
`origin` remote. New issue in the header opens the repo's new-issue page in the browser. The mod runs `gh` and
`tangled`, so it uses their logins and stores no token.

Start makes a worktree on a new `agent/<number>-<slug>` branch from the remote's default branch and opens it as a
space in the background, where the agent runs the [agent-task](../skills/agent-task/SKILL.md) skill on the issue. The
arrow next to it picks another agent. The `agents` prop on the `issues` block in the [layout](layouts/dan.json) replaces
the list, in the format of the agent launcher; Start uses the first one. Worktrees go to `worktrees.directory` in
[settings.json](settings.json). An issue that has a worktree shows Open with the agent's status until
`/close-worktree` removes it.

The mod itself never writes to GitHub or Tangled. The start steps are in [task.js](mods/issues/task.js), ported from the
board app. `just link` copies the mod into Herdr's home.

## Panes

Panes omit `pane.header` to keep the full terminal height (the tab bar and bottom status row cover the program name,
machine, and Git branch; split, zoom, and close remain in shortcuts, the command palette, and the terminal context
menu). Panes round with `corners` (not `radius`), unfocused panes fade by `veil`, and Pane gaps under Settings › Look
sets the space between split panes.

## Agent launcher box

The [agent-launch mod](mods/agent-launch/main.js) sits above the presets box. Its buttons open a new tab in the shown
space that runs fx, pi, claude or droid (`tab.new` with the agent as `argv`). The `agents` prop on the `launch` block
in the [layout](layouts/dan.json) replaces the list; each entry has a `name`, an `argv` and an `icon` path in Herdr's
home. Claude and pi use Herdr's shipped icons. Herdr has none for fx, droid, or perplexity, so the mod folder ships `fx.png` (the fx.sh
favicon), `droid.png` (the Factory app icon), and `perplexity.png` (the Perplexity app icon).
[`programs.json`](programs.json) gives Herdr's `droid`, `fx`, and `perplexity` (matching `pplx`) programs the same
icons, so their tabs, pane headers, and agent rows show them too. Like the presets box, it
resizes its block to fit and folds from its header. `just link` copies it into Herdr's home and links `programs.json`.

## Presets box

The [presets mod](mods/presets/main.js) is a box under the agents list in the sidebar's second column. Each button
types its text, such as `/main-switch` or `/auto-commit`, into the focused terminal without pressing Enter, so you can
add arguments first. Tick Auto-submit in the header to press Enter after the text; the box remembers the choice.
The `presets` prop on the `presets` block in the [layout](layouts/dan.json) sets the buttons, sorted by name.
It types each character with `terminal.send_key`, because `hc send` always presses Enter and `hc keys` waits for the
terminal to go quiet. Like the usage box, it resizes its block to fit and folds from its header. `just link` copies
it into Herdr's home.

## Usage box

The [usage mod](mods/usage/main.js) is a box under the spaces list in the sidebar's first column.
It shows Claude Code (5h and 7d), Cursor, and Factory (5h, 7d and 30d) plan usage as meters with their reset times,
plus Baseten's month-to-date spend and Vercel AI Gateway credits (via `fx`) in dollars. On the compact rail it shows only icons, percentages and amounts. The box resizes its `usage` layout block to fit its content,
so the layout's `px` is only the starting height. Click the header to fold it down to one line with the percentages.

The usage mod's files are copied together, so imports and reloads use files inside Herdr's home.
After editing, run `just link` to refresh the mod.

- Claude Code: the [status line](../claude/statusline.sh) caches the 5h and 7d rate limits on every refresh.
  The mod reads the cache every minute, so the numbers only move while a Claude session runs.
  Partial snapshots keep previously reported windows. Claude drops expired windows from its payload;
  a missing or expired window shows 0% once either subscription window has been reported.
- Cursor: every 12 minutes the mod takes the first unexpired access token from the `cursor-agent` Keychain login,
  CLI auth, or desktop state database, the same order Orca uses. It calls the undocumented
  `cursor.com/api/usage-summary`, and for `unified_` plans `api/dashboard/get-current-period-usage`.
  The token stays in memory. If no token works or the API changes, the Cursor row stays hidden.
- Factory: every 12 minutes the mod calls the undocumented `api.factory.ai/api/billing/limits` with an existing
  API key. Standard rolling quotas show as 5h, 7d and 30d; legacy Standard/Premium billing isn't supported.
  Parsing follows
  [CodexBar's Factory provider](https://github.com/steipete/CodexBar/blob/main/docs/factory.md).
  Failed refreshes keep the last reading, marked `stale` (or `*` when folded or compact). No key shows
  `Factory: key needed`; a failed first request shows `Factory: unavailable`. The generic agent icon represents Factory.
- Baseten: every 15 minutes the mod calls the documented
  [`v1/billing/usage_summary`](https://docs.baseten.co/organization/billing) for the current UTC month and sums the
  pre-credit `subtotal` of every product it reports (dedicated, Model APIs, training, loops). Baseten updates usage hourly. The row has no
  bar, because pay-as-you-go spend has no quota, and it resets at the start of the next UTC month.
  Billing needs organization-wide permission, so a team key shows `Baseten: no billing access`. Use an Organization
  Admin's personal key, which expires within 90 days. Missing keys and failed refreshes behave like Factory's.
  The generic program icon represents Baseten.
- Vercel AI Gateway (via `fx`): every 12 minutes the mod runs `fx credits --json`
  ([fx-usage.js](mods/usage/fx-usage.js)) and shows the remaining credit balance in dollars (no bar, because prepaid
  credits have no monthly quota). If the team has an active Token Pass, it also shows the remaining pass credit with its
  reset countdown, plus the 5-hour pacing window when reported. If `fx` isn't installed or isn't signed in to AI
  Gateway, the rows stay hidden. Uses `mods/agent-launch/fx.png`.

### API keys

The mod reads the Factory and Baseten API keys from 1Password with `op`, using the same service account as
`just ssh-add-key`. See the [Factory](mods/usage/factory-usage.js) and [Baseten](mods/usage/baseten-usage.js)
credential loaders for the configured items and token source. The account must have read access to both items.

Keep `op` on Herdr's command `PATH` and the token file readable only by your user. The API keys stay in memory;
the mod doesn't copy them to Keychain or disk, inspect Droid's login or browser cookies, or log Factory or Baseten
API errors or bodies. The next refresh picks up changes to the 1Password items.

Use `herdr-app check herdr-app/mods/usage` from the repo root for the native mod check.

## Performance box

The [performance mod](mods/performance/main.js) sits under the usage box in the sidebar's first column. It shows the
number of pull requests opened today and this week (Monday through today, in local time) for GitHub and Tangled,
matching `../dashy`'s pull-request counts. On the compact rail it shows only the icons and `today/week` counts. Like
the usage box, it resizes its `performance` layout block to fit and folds from its header to a single summary line.

It polls every five minutes while the window is visible (and has a manual refresh button in the header), running the
logged-in CLIs directly so it stores no tokens ([pr-counts.js](mods/performance/pr-counts.js)):

- GitHub: runs `gh api graphql` with the `author:@me is:pr` search query, avoiding the REST search rate limit.
- Tangled: reads the active account from `tangled auth status`, lists its repositories with
  `tangled util api org.tangled.repo.listRepos`, and reads recent pull requests with
  `tangled util api org.tangled.repo.listPulls`.

Failed refreshes keep the last reading marked `stale`, and partial Tangled reads are marked `partial`. `just link`
copies the mod into Herdr's home. Use `herdr-app check ~/.config/herdr-app/mods/performance` for the native mod check.

## CLI (`just herdr-stats`)

[cli.mjs](cli.mjs) prints the same Usage and Performance data directly in a terminal for remote SSH sessions where
Herdr's sidebar panels are unavailable. It imports the same provider modules as the mods (`mods/usage/*.js` and
`mods/performance/pr-counts.js`) so readings and reset math stay identical. Run it via the recipes in
[`just/herdr.just`](../just/herdr.just) (from any directory, pass `-f ~/.dotfiles/justfile`):

- `just herdr-stats` prints both Usage and Performance.
- `just herdr-usage` or `just herdr-performance` (`just herdr-perf`) prints one section.
- `--compact` (`-c`) prints one-line summaries per section, matching the folded headers.
- `--json` (`-j`) prints structured JSON for scripting.
- `--no-color` disables ANSI styling (also off when piped or when `NO_COLOR` is set).
- `--timeout <ms>` overrides the default 30-second per-command and HTTP timeout.

## Not a setting anymore

- Sidebar collapse is already a compact rail.
- The agent list defaults to priority order.
- Pane headers already show the agent name.
- Toasts are in-app. Sounds stay on. There is no outer-terminal notification delivery.
- Sidebar row layouts are the shipped mods, not a config table.

## Third-party logos

Third-party brand logos and icons in this directory (`mods/agent-launch/droid.png`, `mods/agent-launch/fx.png`,
`mods/agent-launch/perplexity.png`, and `mods/performance/tangled.svg`) are excluded from the repository's
[MIT license](../LICENSE). They remain trademarks and property of their respective owners and are included only for
local desktop display.

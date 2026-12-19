---
name: obsidian
description: Work with an Obsidian vault using the agent's file tools and the official `obsidian` CLI. Use when the user asks to capture into their vault, find or update a note, set a frontmatter property, or run any Obsidian-side operation.
license: MIT
metadata:
  author: frytg
  created-by-agent: pi
  category: writing
  updated: '2026-12-19'
---

# Obsidian

Work with an Obsidian vault. The vault is a directory of plain Markdown files, so file tools handle most I/O; the
official `obsidian` CLI covers the rest. This skill routes between them. For CLI syntax, targeting, and the full
safety rules, load `obsidian-cli`.

## Requirements

- Obsidian 1.12.7+ installed (older releases don't have the CLI).
- **Settings → General → Command line interface** enabled.
- `obsidian` on `PATH`. macOS: `/usr/local/bin/obsidian` → the binary inside the app bundle. Linux: copied to `~/.local/bin/obsidian`.
- The CLI needs the app running (see `obsidian-cli`). File tools do not.

Quick check:

```bash
obsidian version
obsidian help
obsidian vaults
```

## The vault

Resolve the active vault's path with the CLI — it's the source of truth for file tools:

```bash
VAULT=$(obsidian vault info=path)
```

Use `$VAULT` for absolute paths to read/edit/write.

- **Check `<vault>/AGENTS.md` first.** Vaults may carry a root-level `AGENTS.md` (or similarly named conventions file) with vault-specific guidance — folder structure, naming conventions, frontmatter rules, what's off-limits. Read it before assuming defaults; treat it as a higher-priority overlay on the rules below.
- **Vault and skill rules beat generic syntax defaults.** The vault's `AGENTS.md` and the writing skill's own rules
  (for example `meeting-notes` or `dots-save-article`) override `obsidian-markdown`'s generic frontmatter and H1
  defaults.
- **Multiple vaults.** Run `obsidian vaults` to see registered names; `obsidian-cli` covers `vault=` targeting. With
  file tools there is no ambiguity — the path is the path.
- **Vault info fields.** `obsidian vault` prints the full info (name, path, file count, folder count, size). Use `info=<field>` to pull a single one — `path`, `name`, `files`, `folders`, `size`.
- **Vault layout on disk:**
  - Notes: `*.md`.
  - Config: `.obsidian/` (see Safety).
  - Canvases: `*.canvas` (JSON).
  - Attachments: vault-configured folder (often `_Assets/`).
- **Filenames may include emoji and other non-ASCII characters.** Quote paths in shell and don't split on whitespace; modern tools (`rg`, `find`, the file tools) handle UTF-8 by default.
- **Frontmatter, tags, wikilinks** are just Markdown — a `tags: [foo]` line in YAML, `#tag` inline, `[[Note Name]]` square-bracket links. Treat them as text unless the CLI offers a structured command.

## Tool selection

Three tools can touch the vault. Pick by intent.

**Agent file tools (`read`, `edit`, `write`) — first choice for file I/O.**

The vault is just a directory. Use your file tools directly:

- **Read a note:** open the absolute path under `$VAULT` with the read tool. No `obsidian read` round-trip.
- **Create a new note:** `write` the full file at the target path. Same outcome as `obsidian create`, no app required.
- **Edit an existing note:** `edit` with targeted `oldText`/`newText`. Atomic, diffable, undo-friendly. Replaces `obsidian append` / `prepend` / `property:set` for scalar properties.
- **Create from a template:** `obsidian template:read` to get the body, then `write` the new file. Faster than `obsidian create ... template=`.

Advantage: works whether or not the Obsidian app is running, atomic edits, and the agent's diff/undo semantics apply.

**CLI (`obsidian ...`) — for Obsidian-aware operations.**

Use it when the operation depends on the app's index, plugins, or link graph:

- **Search and discovery:** `search`, `files`, `folders`, `tags`, `tag`, `properties`, `backlinks`, `links`, `orphans`, `deadends`, `unresolved`. These read the index — no equivalent at the file level.
- **Daily note path:** `daily:path` to get today's path, then read/write it with file tools.
- **Structured properties** (arrays, dates, objects): `property:set` keeps YAML well-formed. Editing frontmatter directly with `edit` is fine for scalars but error-prone for arrays — `tags: [a, b]` vs `tags:\n  - a\n  - b` — and the CLI normalises.
- **Move / rename:** `move`, `rename` (see Safety).
- **App-side state:** `eval` (JS in the app context), `command` (any Obsidian command by ID), `plugin:*`, `theme:*`, `dev:*`.

**Bash + `rg`/`sed`/`jq` — for bulk operations across many files.**

When the work is regular and the per-file edit is scripted:

- Renaming a tag across hundreds of notes.
- Migrating frontmatter schema (e.g. `status` → `Status`).
- Sweeps where you'd otherwise loop the same edit.

Pattern: discover with `rg`, preview, script the edit, re-`rg` to confirm:

```bash
VAULT=$(obsidian vault info=path)
rg -l 'TODO' "$VAULT" --glob '*.md'           # discover
rg -c 'TODO' "$VAULT" --glob '*.md' | head    # preview counts
# ... apply edits ...
rg 'TODO' "$VAULT" --glob '*.md' | wc -l      # confirm
```

Avoid the CLI for bulk — every `obsidian` call spawns a Node process and talks to the running app, which is slow at scale.

## Common workflows

End-to-end recipes showing the right tool per step.

**Find a note and read it.** The CLI knows about wikilinks, aliases, and case; the file tool knows about bytes. Combine them.

```bash
# Locate the file the index knows about
obsidian search query="Recipe" format=tsv

# Then read it with the file tool at the resolved path
# (e.g. "$VAULT/Recipes/Recipe.md")
```

**Create a new note from a template.**

```bash
TEMPLATE_BODY=$(obsidian template:read name="Daily Standup")
# write the body into "$VAULT/Meetings/2026-07-13.md" with the file tool
```

**Update a scalar property.** Use the file tool.

```text
edit "$VAULT/Projects/Foo.md"  oldText="status: active"  newText="status: done"
```

**Set a structured property (array).** Use the CLI — it normalises YAML.

```bash
obsidian property:set file=Foo name=tags value="[work, urgent]"
```

**Append to the daily note.**

```bash
DAILY=$(obsidian daily:path)                  # → "2026-07-13.md"
edit "$VAULT/$DAILY"  oldText="...last line"  newText="...last line\n\n## Reflection"
```

**Find broken wikilinks.**

```bash
obsidian unresolved verbose counts
```

**Bulk-rename a tag across the vault.** Bash + `rg` for the discovery and confirmation loop, file tool for the edits.

```bash
VAULT=$(obsidian vault info=path)
rg -l '#old-tag' "$VAULT" --glob '*.md'       # discover
# for each file: edit "#old-tag" → "#new-tag" with the file tool
rg '#old-tag' "$VAULT" --glob '*.md' | wc -l  # confirm zero
```

## Related skills

- **obsidian-markdown** — note syntax: wikilinks, embeds, callouts, properties, tags, comments, highlights.
- **obsidian-cli** — CLI syntax, file and vault targeting, output flags, plugin and theme dev loop. Run `obsidian help` for the full command list.
- **json-canvas** — reading and writing `.canvas` files.

## Safety

`obsidian-cli` holds the full CLI safety rules. These are the costly mistakes:

- **Never pass `permanent` to `delete`** unless the user asks; without it, `delete` moves the file to the Obsidian
  trash.
- **Use `obsidian move`, not `mv`,** because `move` rewrites `[[wikilinks]]` and `mv` leaves them broken.
- **Don't edit `.obsidian/`** unless the user asks. Plugin state, workspace layout, and app settings live there — manual edits are silently overwritten.
- **Multiple vaults = silent wrong-target risk for the CLI.** When in doubt, pass `vault=<name>` explicitly, or use file tools with absolute paths.
- **Templating and metadata plugins may rewrite on save.** A direct edit can be touched up by a plugin (Linter, Templater) when the file next opens. If formatting matters, edit via the file tool and let the app do its pass on next save.

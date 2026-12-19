---
name: changelog-release
description: >-
  Cut a monorepo release: promote each shipped package's curated `## Unreleased` changelog bullets into a dated version
  section, bump that package's package.json version, and date the infra changelog. Only packages the branch touches.
  Use in monorepos when the user asks to prepare all required changelogs for release, bump version numbers across
  packages, or cut a multi-package release. Builds on the changelog-style skill for the shared rules. Not for a
  single-package repo (use changelog-style).
license: MIT
metadata:
  author: frytg
  created-by-agent: cursor
  category: engineering
  updated: '2026-12-19'
---

# Changelog release (monorepo)

Cut a release from **already-written Unreleased notes**, not from a fresh git-log rewrite. Only packages the branch ships.

Load the `changelog-style` skill first. It owns the shared rules, and this skill does not repeat them:

- Context checks: the working-tree rule (uncommitted changelog files are fine, anything else stops) and the base
  branch (§1).
- Commit classification and the strict semver bump (§3–4).
- The version edit (§7) and the closing line of the report (§8).
- Its Safety list.

This skill replaces the single-package parts: it picks packages, promotes curated notes instead of writing bullets from commits, and handles the date-only infra changelog.

## 1. Context

Run the `changelog-style` context checks, minus its single-package, commit-range, version-source, and tag checks,
which happen per package here. The range is the branch: `<base>..HEAD`. Then list the files on the branch:
`git diff --name-only <base>...HEAD`.

## 2. Which packages to release

A package is in scope when **both** are true:

1. The branch touches it (`packages/<name>/…`, or `infra/` for the infra changelog).
2. Its **first** `## Unreleased` section has at least one bullet.

Skip:

- Packages the branch did not touch, even if they have leftover Unreleased notes.
- Empty Unreleased sections.
- A **second** `## Unreleased` later in the same file (stale leftover — leave it).
- Deploy/image tag files (`kubernetes/_env/*.json` and similar). CI rewrites those on build.

`infra/CHANGELOG.md` has no `package.json` and **does not use version numbers**. Headings are ISO dates only (`## YYYY-MM-DD`). If `infra/` is in the diff and Unreleased has bullets, promote to `## YYYY-MM-DD` (today). Never invent a `vX.Y.Z` for infra.

## 3. Bump level (per package)

Bump each package on its own, from its `packages/<name>/package.json#version`. Classify with the `changelog-style` rules, but feed them that package's Unreleased bullets **and** the commits that touch its path (`git log <base>..HEAD -- packages/<name>`). Count the legacy `refact` type as `refactor`.

## 4. Write the changelog

Promote the first Unreleased block **as written**, as in `changelog-style` §5. Unlike there, never generate bullets
from commits: a package with an empty Unreleased block is not in scope (step 2).

Match **that file's** heading and list style:

- App packages: `## YYYY-MM-DD - v<new-version>`.
- Keep-a-Changelog subsections (`### Added` / `### Changed` / `### Fixed`) when the Unreleased block already uses them.
- Flat `- feat:` / `- fix:` / `- refact:` lists when the file already uses those.
- **`infra/CHANGELOG.md`:** `## YYYY-MM-DD` only — no `vX.Y.Z`, no package bump. Same date as the rest of the release. If that date heading already exists, append the new bullets under it rather than duplicating the heading.

Leave an empty Unreleased section on top:

```markdown
## Unreleased

## YYYY-MM-DD - vX.Y.Z

- existing bullet
```

If the changelog header points at a **public** changelog UI (e.g. a Vue module), add one short user-facing line for the new version at the top of that list. Tone and language must match the existing entries (do not paste engineering bullets into the public list).

## 5. Report and stop

Use the `changelog-style` report, with one row per package instead of the single Old/New block:

```text
Current branch: <branch>
Base branch:    <base>
Commits ahead:  <n>

| Package | Bump | Old | New |
|---|---|---|---|
| <name> | minor | x.y.z | x.y+1.0 |
| infra | — | — | ## YYYY-MM-DD |

Skipped: <names and why>
```

## Safety

The `changelog-style` Safety list applies, except its single-package rule. In addition:

- Never edit deploy/image tags by hand.
- Never bump a package the branch did not ship.
- Never invent a version number for `infra/CHANGELOG.md` — date headings only.
- Never fold a stale second Unreleased section into the new version.
- Never paraphrase Unreleased bullets into new wording; move them.

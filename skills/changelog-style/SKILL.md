---
name: changelog-style
description: >-
  Cut a release in a single-package repo: pick the semver bump from the conventional commits since the last `v*` tag
  (or take an explicit level or version), promote the `## Unreleased` notes in CHANGELOG.md into a dated version
  section or write them from the commits (Keep a Changelog 1.1.0), and update the version in package.json and every
  other manifest that carries it. Edits files only. Use when the user asks to cut a release, bump the version, prepare
  a version bump, refresh the changelog, or runs `/bump-version`. Not for monorepos or releases of many packages at
  once (use changelog-release).
license: MIT
metadata:
  author: frytg
  created-by-agent: pi
  category: engineering
  updated: '2026-12-19'
---

# Changelog style

Bump the project version based on the conventional commits since the last release and write the matching entry to
`CHANGELOG.md`. Every manifest that carries the version gets the new one.

An explicit level (`major`, `minor`, `patch`) or exact version from the user wins over the commit-based level.

## 1. Establish context

- **Working tree.** Uncommitted changes to changelog files are fine, because they are usually the Unreleased notes for
  this release. If anything else is uncommitted (`git status --porcelain`), stop and ask the user to commit or stash
  it.
- **Single package only.** If the repo is a monorepo (workspaces, or several `packages/*/package.json` with their own
  versions), stop and point the user to the `changelog-release` skill.
- **Base branch.** Try in order: `main`, `master`, then `git symbolic-ref refs/remotes/origin/HEAD`. Strip `origin/`
  from the result.
- **Commit range.** Start from the last release tag: `git describe --tags --abbrev=0 --match 'v*'`. If there is no
  `v*` tag, start from the base branch. `git log <start>..HEAD --oneline` must list at least one commit. If it lists
  none, stop with "no commits since `<start>` — nothing to release."
- **Version sources.** Read the version from `package.json`. Then find every other manifest in the repo root that
  carries the same version and must stay in sync: `jsr.json`, `deno.json`, `Cargo.toml`, `pyproject.toml`, and plugin
  manifests (such as `plugin.json`, `.claude-plugin/plugin.json`, `.cursor-plugin/plugin.json`). Without
  `package.json`, use the first of those that has a version. If none has one, stop. If two sources disagree, stop and
  report both values.
- **Already released.** If a tag `v<version>` (e.g. `v1.4.2`) already exists at HEAD, stop with "version `<version>`
  already tagged at HEAD — nothing to do."

## 2. Gather commits

Collect commit subjects and bodies for the range from step 1:

```bash
git log <start>..HEAD --pretty=format:'%H%x1f%s%x1f%b%x1e'
```

Use a non-printable delimiter (`%x1f` = US, `%x1e` = RS) so commit subjects and bodies can be parsed reliably even when
they contain colons, parens, or newlines.

## 3. Classify commits

For each commit, extract the conventional-commit **type** and **breaking flag**:

- **Type** — the first token of the subject before the first `(`, `!`, or `:`. Examples: `feat`, `fix`, `chore`,
  `docs`, `refactor`, `perf`, `style`, `test`, `build`, `ci`, `revert`.
- **Breaking flag** — `true` if either:
  - The subject ends in `!` before the colon (e.g. `feat(api)!: ...`), or
  - The body (or footer lines) contains `BREAKING CHANGE:` / `BREAKING-CHANGE:`.

Map to a semver bump level. Take the **highest** level across all commits:

- **major** — breaking flag set.
- **minor** — type is `feat`.
- **patch** — type is `fix`, `perf`, `refactor`, `revert`, `style`, `docs`, `test`, `chore`, `build`, or `ci`.
- **patch (warn in the report)** — no recognised type.

`major > minor > patch`. A single `BREAKING CHANGE` always wins over a `feat:`. Name the commits that decided the
level in the report.

## 4. Compute the new version

Apply semver rules to the current version:

- **major** — bump major, reset minor and patch to 0 (e.g. `1.4.2` → `2.0.0`).
- **minor** — bump minor, reset patch to 0 (e.g. `1.4.2` → `1.5.0`).
- **patch** — bump patch (e.g. `1.4.2` → `1.4.3`).

Apply strict semver on `0.x` too: a breaking change on `0.4.2` gives `1.0.0`. The user can pass an explicit level or
version to override.

## 5. Pick the changelog bullets

If the first `## Unreleased` section in `CHANGELOG.md` has bullets, promote them **as written**. Don't replace curated
bullets with commit subjects, don't paraphrase them, and don't add bullets from commits.

Otherwise, generate the bullets from the commits. Group them into Keep a Changelog sections, and drop non-user-facing
types unless they are breaking:

- **Added** — `feat`.
- **Changed** — `refactor`, `style`, `perf`, `revert`.
- **Fixed** — `fix`.
- **Removed** — only when a commit body explicitly contains `Removed:` (case-sensitive) followed by a one-line
  description. A `feat!:` or `fix!:` is breaking but is not necessarily a removal — leave the breaking flag in the
  relevant section.
- **Security** — `fix` commits whose body mentions `CVE-` or `security`.
- _(omit)_ — `docs`, `test`, `chore`, `build`, `ci`.

If a commit is breaking, prefix the bullet with `**BREAKING:**` in the relevant section. If nothing maps to a given
section, omit the heading entirely.

Format each entry as: `- <conventional-commit-subject>`. Keep the full conventional-commit structure (`type`, optional
`(scope)`, optional `!`, colon, subject) — do **not** strip the type/scope prefix. Do **not** append commit SHAs,
short hashes, or remote commit URLs. The changelog lists the changes themselves, not git log links.

Examples:

- `- feat(api): add pagination cursors`
- `- fix(auth): reject expired refresh tokens`
- `- **BREAKING:** feat(cli)!: rename --out to --output`

When several commits collapse into the same user-visible change, merge them into one bullet. Prefer the cleanest
conventional-commit subject over listing every commit separately.

## 6. Write `CHANGELOG.md`

Use today's date in `YYYY-MM-DD` (local time). The date is the release date, not the commit date.

- **Existing file** — keep its heading and list style, whatever it is (`## [1.5.0] - 2026-05-12`,
  `## 2026-05-12 - v1.5.0`, `## v1.5.0`). Put the new version section directly below `## Unreleased`, move the
  bullets into it, and leave an empty `## Unreleased` on top if the file uses one. Update the compare links at the
  bottom of the file if it has them.
- **New file** — create it with the [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) header, an empty
  `## [Unreleased]` section, and the new version as `## [x.y.z] - YYYY-MM-DD`.

Template for a new section in Keep a Changelog style:

```markdown
## [Unreleased]

## [<new-version>] - <YYYY-MM-DD>

### Added

- feat(scope): add something

### Changed

- **BREAKING:** feat(scope)!: rename the flag

### Fixed

- fix(scope): correct the edge case
```

## 7. Update the version sources

- Write the new version into every source from step 1.
- Preserve all other fields, formatting, key order, and existing indentation (tabs vs spaces, 2 vs 4). Use a targeted
  edit, not a rewrite.
- Leave lockfiles alone, even when they record the package's own version.
- Don't use `npm version`, `bun pm version`, `cargo set-version`, or similar commands. Edit the files directly so the
  bump works the same regardless of package manager.

## 8. Report and stop

Print a summary, then stop. Do not stage, commit, tag, or push.

```text
Current branch: <branch>
Range:          <last tag or base>..HEAD (<n> commits)

Bump:   <major|minor|patch>
Reason: <one-line summary, e.g. "1 feat, 2 fix, 1 BREAKING CHANGE"; name the deciding commits>
Old:    <old-version>
New:    <new-version>
Notes:  <promoted from Unreleased | generated from commits>

Files changed:
  M package.json
  M CHANGELOG.md
```

End with: "Run `git diff` to review. Stage and commit when you're ready."

## Safety

- **Never commit, tag, push, or merge.** This skill edits files only.
- **Never touch uncommitted work other than changelog files.** Stop and tell the user to commit or stash it first.
- **Never invent commit descriptions.** Prefer the commit subject exactly, including its conventional-commit
  type/scope/`!`. If you must fall back to a body line, keep the subject's conventional-commit prefix on the bullet.
  Never paraphrase beyond that.
- **Never rewrite history.** The skill reads `git log`; it does not run `git rebase`, `reset`, or `commit --amend`.

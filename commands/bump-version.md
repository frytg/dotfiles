---
description: Bump the version and turn the Unreleased changelog notes into a release section
argument-hint: '[major|minor|patch|x.y.z]'
---

Cut a release with the `changelog-style` skill. In a monorepo, use the `changelog-release` skill instead. Invoke the
skill through the harness if you can. Otherwise, read its `SKILL.md` in `~/.claude/skills/` or `~/.agents/skills/` and
follow it. If neither skill is available, stop and say so.

Treat any text after the command as the bump level (`major`, `minor`, `patch`) or as an exact version, and pass it to
the skill. It wins over the level the skill reads from the commits.

Do not commit, tag, or push. Report the old and new version and the list of changed files.

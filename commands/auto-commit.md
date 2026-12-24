---
description: Group all uncommitted changes into logical commits and commit them without asking
argument-hint: '[dev] [extra instructions]'
---

Commit every uncommitted change in the repo as one or more logical commits. The user ran this command, so this is an explicit request to commit without asking for confirmation. Never push. Treat any text after the command as extra instructions (for example "one commit only", a scope, or paths to leave out). A standalone `dev` or `!dev` asks for a dev rollout, see step 5.

1. **Check the repo state.** If a merge, rebase, cherry-pick, or revert is in progress, stop. Read `git status --short --untracked-files=all`, `git diff`, `git diff --staged`, and the content of untracked files. If there is nothing to commit, say so and stop, unless the user asked for a dev rollout (step 5).
2. **Check for secrets.** Leave out any file that looks like it holds a secret (`.env*`, keys, tokens, PEM blocks, unencrypted credentials), and anything that should be in `.gitignore` (build output, logs, caches). List what you left out and why.
3. **Use the fixed style.** Follow the "Title and commit style" section of the `create-pr` skill. Do not read `git log` or past pull requests to pick a style. If that skill is missing, use Conventional Commits: `<type>(<scope>): <description>` with the types `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `build`, `ci`, `revert`, a lowercase imperative description, and no trailing period.
4. **Group the changes.** Put each file in exactly one group, one group per logical change. Docs and config that belong to a feature go with that feature. Unrelated edits get their own group. If one file mixes unrelated changes, put it in the group it fits best and mention that in the report. Order the groups so each commit makes sense on its own, for example a dependency or helper before the feature that uses it.
5. **Add the dev marker** only when the user gave `dev` or `!dev`. Some repos roll a branch out to dev when the newest commit message holds a marker.
   - Find the rule: search the CI files (`.github/`, `.gitlab-ci.yml`, `.tangled/`) for `!dev`, and read what reads it.
   - If a rule exists, put the marker on its own line in the body of the **last** commit only. Keep it out of the subject.
   - If nothing reads it, commit without a marker, because it would do nothing. Say that in the report, and name the repo's own deploy skill or recipe if it has one.
   - If there is nothing to commit, make one empty commit with the marker (`git commit --allow-empty`, subject `chore: roll out to dev`) when the branch has unpushed commits or the CI rule has no `paths:` filter. Otherwise, skip it and say that the filter would ignore an empty commit. Never do this on the default branch.
6. **Commit each group.** Run `git add -A -- <paths>`, then `git commit -F - -- <paths>` with the message in a heredoc. The pathspec on `git commit` keeps other staged files out of that commit. Write the subject in the imperative mood, at most 72 characters, with no trailing period. Add a body only when the reason for the change is not clear from the diff. Do not add `Co-Authored-By:` trailers or other agent attribution unless the user explicitly asks for them. Never use `--no-verify` or `--amend`.
7. **Stop on failure.** If a hook or commit fails, show its output and stop. Don't retry and don't bypass the hook.
8. **Report** each commit as short hash and subject, whether the dev marker went in, then anything you left uncommitted.

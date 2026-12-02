---
description: Switch to the main branch and pull it from the remote
argument-hint: '[branch name, if not main]'
---

Switch the working tree to the main branch and bring it up to date with the remote. Treat any text after the command as the branch to use instead of `main`.

1. **Check the repo state.** If a merge, rebase, cherry-pick, or revert is in progress, stop. Run `git status --short` and note any uncommitted changes.
2. **Pick the branch.** Use the branch the user named, or else `main`. If `main` does not exist locally or on `origin`, use the remote default branch from `git symbolic-ref --short refs/remotes/origin/HEAD` and say so.
3. **Switch.** If you are already on the branch, skip this step. Otherwise, run `git switch <branch>`. Uncommitted changes carry over when they don't conflict. If git refuses because they would be overwritten, stop and show the error. Do not stash, reset, or discard changes unless the user asks.
4. **Pull.** Run `git pull --ff-only`. If the local branch has diverged from the remote, stop and show `git log --oneline --left-right @{u}...HEAD`, because a merge or rebase there is the user's call. Never force, reset, or push.
5. **Report** the branch, the old and new short hash, the number of commits pulled, and any uncommitted changes that came along.

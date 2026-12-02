---
name: agent-task-done
description: >-
  Close out a finished `agent-task` run: check that the worktree has no uncommitted or unpushed work, check that its
  pull request is merged or closed, remove the git worktree, delete the local branch, and close the herdr worktree
  space it runs in. Never deletes remote branches and never touches the main checkout's files. Runs only when the user
  calls it, because a task space stays open for follow-up changes until the user decides the task is finished. Use
  when the user says "task done", "agent-task-done", "/agent-task-done", "clean up this task", "remove this
  worktree", "close this task", or "we're done here" in a task space. Not for starting a task (use agent-task).
license: MIT
metadata:
  author: frytg
  created-by-agent: claude-code
  category: engineering
updated: 2026-12-02
---

# Agent task done

The outcome is a task that leaves nothing behind on this machine: no worktree, no local branch, no herdr worktree
space. The pull request and its remote branch stay on the forge. If something would be lost, nothing is removed and
the reply says what is left.

A task's herdr space stays open after `agent-task` finishes, so the user can ask for changes to the pull request. This
skill is the only step that ends it, and only the user starts it. herdr's own Remove worktree also closes the space
and the checkout, but keeps the branch and skips the pull request check.

## When to use

- The user reviewed the pull request, merged or closed it, and wants the task gone.
- A task stopped early and the user decided to drop it.

## Not for

- Starting or continuing a task. Use `agent-task`.
- The main checkout of a repo. This skill only removes linked worktrees.

## 1. Find the task

1. The input is a worktree path. Without one, use the current folder.
2. The folder is a linked worktree: `git rev-parse --git-dir` differs from `git rev-parse --git-common-dir`. If it is
   not, stop: this is a main checkout, and nothing here is removed.
3. Note the worktree path (`git rev-parse --show-toplevel`), the branch (`git branch --show-current`), and the main
   checkout (the parent folder of `git rev-parse --path-format=absolute --git-common-dir`).
4. Find the base branch with `gh repo view --json defaultBranchRef`. On other forges use
   `git symbolic-ref refs/remotes/origin/HEAD`.
5. Find the herdr space of the worktree: the space in `herdr-app ls` whose `folder` is the worktree path. Inside herdr,
   the `herdr.space` label of `hc get "$HC_TERMINAL_ID" --json` names the current space; use it only when the current
   folder is inside the worktree. Never pick the repo's main space. Without a match, note that no space is closed.

## 2. Check that nothing is lost

Stop and list what would be lost when any check fails. Do not stash, commit, or push on the user's behalf.

1. `git status --porcelain` is empty.
2. Every local commit is on the remote: `git log --oneline @{upstream}..HEAD` is empty. Without an upstream,
   `git log --oneline origin/<base>..HEAD` must be empty, which means the branch has no work at all.
3. The pull request for the branch is merged or closed:
   - GitHub: `gh pr view <branch> --json state,url`. If it is still open, print its URL and ask once whether to clean
     up anyway. If there is no pull request, check 2 already decided.
   - Tangled has no command to read it. Run `git fetch origin`. The branch counts as merged when
     `git merge-base --is-ancestor HEAD origin/<base>` passes, or when `git cherry origin/<base> HEAD` prints only
     lines that start with `-`. Otherwise ask once whether its pull request is merged or closed, because a squash
     merge looks unmerged to git.

   The pull request and the remote branch survive either way.

## 3. Remove

1. From the main checkout, run `git -C <main> worktree remove <worktree>`. Never pass `--force`. If git refuses, stop
   and print its message.
2. Delete the local branch with `git -C <main> branch -d <branch>`. A squash or rebase merge makes `-d` refuse; then
   use `-D`, but only when step 2 found the pull request merged or closed, the user said so on Tangled, or the branch
   had no commits ahead of the base.
3. Leave the remote branch alone. The forge's delete-on-merge setting or the user removes it.

## 4. Report, then close the space

1. Print the report:

   ```markdown
   Task done: <branch>

   - Pull request: <url> (merged | closed | open, cleaned up on request), or on Tangled: merged | closed per you
   - Removed: worktree <path>, local branch <branch>, herdr space
   - Kept: remote branch <branch>
   ```

2. Close the space from step 1 last, because closing it ends this session when the skill runs inside it:
   `herdr-app do space.close --id <space> --confirmed true`.
3. When step 1 found no space, skip this step and say which herdr space, if any, is still open.

## Checklist

- [ ] No uncommitted or unpushed work was removed.
- [ ] No `--force` on the worktree, and `-D` only after a merged or closed pull request or an empty branch.
- [ ] Only the worktree's own space was closed. The remote branch and the main checkout are untouched.

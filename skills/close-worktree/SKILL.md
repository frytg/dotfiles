---
name: close-worktree
description: >-
  Close a finished git worktree wherever it lives: an `agent-task` space under `~/.herdr/worktrees/`, a Claude Code
  worktree under `.claude/worktrees/`, a Cursor or Codex worktree, or any folder from `git worktree add`. Checks the
  current path to find the worktree and who made it, checks that nothing is uncommitted or unpushed and that its pull
  request is merged or closed, removes the worktree, deletes the local branch, and closes the herdr space or harness
  session that holds it. Never deletes remote branches and never touches the main checkout's files. Runs only when the
  user calls it, because a worktree stays open for follow-up changes until the user decides it is finished. Use when
  the user says "close worktree", "/close-worktree", "task done", "agent-task-done", "clean up this task", "remove
  this worktree", "close this task", or "we're done here" in a worktree. Not for starting a task (use agent-task).
license: MIT
metadata:
  author: frytg
  created-by-agent: claude-code
  category: engineering
  updated: '2026-12-19'
---

# Close worktree

The outcome is a worktree that leaves nothing behind on this machine: no worktree folder, no local branch, no herdr
space or harness session pointing at it. The pull request and its remote branch stay on the forge. If something would
be lost, nothing is removed and the reply says what is left.

A worktree often stays open after its work is pushed, so the user can ask for changes to the pull request. This skill
ends it, and only the user starts it. Harness buttons such as herdr's Remove worktree also remove the checkout, but
keep the branch and skip the pull request check.

## When to use

- The user reviewed the pull request, merged or closed it, and wants the worktree gone.
- An `agent-task` run or other work in a worktree stopped early and the user decided to drop it.

## Not for

- Starting or continuing a task. Use `agent-task`.
- The main checkout of a repo. This skill only removes linked worktrees.

## 1. Find the worktree

1. The input is a worktree path. Without one, use the current folder.
2. The folder is a linked worktree when `git rev-parse --git-dir` differs from `git rev-parse --git-common-dir`. If the
   folder is a main checkout, run `git worktree list`, present the linked worktrees as a numbered list, and ask which
   one to close. Never pick one yourself. If there is none, stop: nothing here is removed.
3. Note the worktree path (`git rev-parse --show-toplevel`), the branch (`git branch --show-current`, empty on a
   detached HEAD), and the main checkout (the parent folder of `git rev-parse --path-format=absolute
   --git-common-dir`).
4. Find the base branch with `gh repo view --json defaultBranchRef` on GitHub, or `defaultBranch` from
   `tangled repo view --repo <owner>/<repo> --template json` on Tangled. Otherwise use
   `git symbolic-ref --short refs/remotes/origin/HEAD` without the `origin/` prefix, or the branch that
   `git ls-remote --symref origin HEAD` names when that ref is missing.
5. Find the owner of the worktree from its path. It decides what step 4 closes:
   - `~/.herdr/worktrees/<repo>/<name>/`: a herdr worktree space, which is also where the board app puts `agent-task`
     runs. Find the space in `herdr-app ls` whose `folder` is the worktree path. Inside herdr, the `herdr.space` label
     of `hc get "$HC_TERMINAL_ID" --json` names the current space; use it only when the current folder is inside the
     worktree. Never pick the repo's main space.
   - `<main>/.claude/worktrees/<name>/`: Claude Code made it with `--worktree` or its worktree tool. Note whether this
     session entered it with that tool, because then step 3 uses the harness's own exit.
   - Another harness folder, such as `~/.cursor/worktrees/` or `~/.codex/worktrees/`: that harness made it and closes
     its own session. Nothing is closed for it here.
   - Anywhere else, such as `<main>/.worktrees/` or a sibling folder: plain `git worktree add`. Nothing else to close.

   herdr can also show a worktree from another location as a space. Check `herdr-app ls` for every path when herdr is
   installed, and note when no space matches.

6. If `git worktree list --porcelain` marks the worktree as `locked`, stop and print the lock reason. Something still
   uses it.

## 2. Check that nothing is lost

Stop and list what would be lost when any check fails. Do not stash, commit, or push on the user's behalf.

1. `git status --porcelain` is empty.
2. Every local commit is on the remote:
   - With an upstream, `git log --oneline @{upstream}..HEAD` is empty.
   - Without one, `git log --oneline origin/<base>..HEAD` must be empty, which means the branch has no work at all.
   - On a detached HEAD, `git branch -r --contains HEAD` must list a remote branch, or HEAD has no commits ahead of
     `origin/<base>`.
3. The pull request for the branch is merged or closed. Skip this on a detached HEAD or when check 2 found no commits.
   - GitHub: `gh pr view <branch> --json state,url`. If it is still open, print its URL and ask once whether to clean
     up anyway. If there is no pull request, check 2 already decided.
   - Tangled with a logged-in `tangled` CLI (`tangled auth status` passes): run `tangled pull view --repo <repo>
     --no-patch` inside the worktree. It shows the pull request of the current branch and its state. Treat an open one
     like GitHub above. If it finds no pull request, use the git check below.
   - Tangled without the CLI, and other forges: run `git fetch origin`. The branch counts as merged when
     `git merge-base --is-ancestor HEAD origin/<base>` passes, or when `git cherry origin/<base> HEAD` prints only
     lines that start with `-`. Otherwise ask once whether its pull request is merged or closed, because a squash
     merge looks unmerged to git.

   The pull request and the remote branch survive either way.

## 3. Remove

1. Move out of the worktree first: run every command below with `git -C <main>`, and `cd <main>` when the session's
   folder is inside the worktree, so the shell does not sit in a deleted folder.
2. If this Claude Code session entered the worktree with its worktree tool, call its exit with `action: "remove"`
   after the checks above pass. Never set `discard_changes`. It removes the worktree and the branch, so skip to
   step 4 when it succeeds.
3. Otherwise run `git -C <main> worktree remove <worktree>`. Never pass `--force`. If git refuses, stop and print its
   message.
4. Delete the local branch with `git -C <main> branch -d <branch>`. Skip this on a detached HEAD, and when the branch
   is the base or is checked out in another worktree. A squash or rebase merge makes `-d` refuse; then use `-D`, but
   only when step 2 found the pull request merged or closed, the user said so, or the branch had no commits ahead of
   the base.
5. Leave the remote branch alone. The forge's delete-on-merge setting or the user removes it.

## 4. Report, then close the space

1. Print the report:

   ```markdown
   Worktree closed: <branch or detached HEAD>

   - Pull request: <url> (merged | closed | open, cleaned up on request), or merged | closed per you, or none
   - Removed: worktree <path>, local branch <branch>, herdr space
   - Kept: remote branch <branch>
   ```

2. Close the herdr space from step 1 last, because closing it ends this session when the skill runs inside it:
   `herdr-app do space.close --id <space> --confirmed true`.
3. When step 1 found no herdr space, skip the close. Say which herdr space or harness session, if any, still points at
   the removed folder, so the user can close it.

## Checklist

- [ ] The worktree came from the given path or the current folder, never a guess from the main checkout.
- [ ] No uncommitted or unpushed work was removed.
- [ ] No `--force` and no `discard_changes`, and `-D` only after a merged or closed pull request or an empty branch.
- [ ] Only the worktree's own space was closed. The remote branch and the main checkout are untouched.

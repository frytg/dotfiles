---
description: Branch, commit all changes, and open a pull request without asking
argument-hint: '[branch name, purpose, or extra instructions]'
---

Take the current work to an open pull request: create a branch, commit everything, push, open or update the pull
request, and notify. The user ran this command, so this is an explicit request for every step without asking for
confirmation. Where a step below would ask, pick the safe default or stop with the reason. Treat any text after the
command as the branch name or purpose, or as extra instructions (for example "draft", a base branch, or paths to leave
out), and pass it to the steps it applies to.

Each step follows an existing command or skill. Invoke it through the harness if you can. Otherwise, read its file and
follow it: commands are in `~/.claude/commands/`, `~/.cursor/commands/`, or `~/.factory/commands/`, and skills are in
`~/.claude/skills/` or `~/.agents/skills/`. If a file is missing, stop before you change anything. The rules here win
where they differ.

**Run end to end in one pass.** Execute steps 1 through 7 without stopping between steps. Nested commands and skills
(`mk-branch`, `auto-commit`, `create-pr`, `merge-risk`) include standalone reply, report, or "nothing else"
instructions: ignore those stop and reply cues here. Never stop after `merge-risk` or after drafting the pull request
body, and do not print intermediate step reports. Only step 7 writes the user-facing report.

1. **Check first, change nothing.** Stop if a merge, rebase, cherry-pick, or revert is in progress, if there is no
   `origin` remote, or if the host's CLI is not logged in (`gh auth status` or `glab auth status`; skip this on other
   hosts). On Tangled, load the `tangled` skill and follow its "Write complete commands" rule. If `tangled auth status`
   fails or the CLI is missing, do not stop: continue as a host with no pull request CLI. Use the base branch the user
   named, or else the default branch. Run `git fetch origin <base>` and use `origin/<base>` for every comparison in
   all steps, because the local base may hold the same unpushed commits as the new branch. If there are no uncommitted
   changes and `git log origin/<base>..HEAD` is empty, say so and stop. If the current branch is not the base and its
   pull request is already merged or closed, stop, because new commits there would reuse a finished branch.

2. **Branch** with `mk-branch`, but only if the current branch is the base or default branch, or `HEAD` is detached.
   Otherwise, stay on the current branch, even if the text names another one, and mention that in the report. Branch
   from the current `HEAD`. If there is no text and no uncommitted change, derive the name from the commits in
   `origin/<base>..HEAD`. If the name is taken, pick another one. Never reset or move the local base branch.

3. **Commit** with `auto-commit`. If there is nothing to commit, continue with the existing commits. If a hook or
   commit fails, stop before the push and go to step 6.

4. **Check what will be pushed.** Read `git log origin/<base>..HEAD` and every patch in it with
   `git log -p origin/<base>..HEAD`, not only the final diff, because a secret that a later commit removes is still
   published. If there are no commits, or a commit contains a likely secret, stop before the push, say why, and go to
   step 6.

5. **Open or update the pull request** with the `create-pr` skill. Follow its exact `Body template` and embed
   `merge-risk` verbatim inside the body. Do not stop after `merge-risk` or after drafting the body, and do not print
   the body as a separate reply. This step is only done after `git push` and `gh pr create` / `gh pr edit` (or
   `glab mr create` / `glab mr update`, or `tangled pull create` / `tangled pull resubmit` and `tangled pull edit`, or
   writing the body file on hosts without a CLI) succeed. Files that step 3 left out on purpose do not fail its
   clean-tree check, but any other uncommitted change does. Never add them to get a clean tree. Never push to the base
   branch, force-push, use `--no-verify`, merge, or enable auto-merge. The one exception to the force-push rule: when
   `create-pr` update mode updates a Tangled pull request, it may run `git push --force-with-lease` on that pull
   request's own branch.

6. **Notify** the user once with an alert from the `sidetone-notify` skill, so it sounds and taps the Watch, whether
   the pull request opened or updated, or a step stopped the run. Send the pull request number, title, and URL, or the
   step that stopped and the reason. A skipped or failed push never changes the result, so go on to step 7.

7. **Report** using only the matching template below. Omit optional lines marked `(omit if none)`. Do not print the
   full pull request body in the reply, except on hosts with no pull request CLI. Don't undo finished steps.

   When a pull request opened or updated:

   ```markdown
   <pull request title> (<url>) [<ready | draft>]

   - Branch: `<branch>` -> `<base>`
   - Commits:
     - `<short hash>` <subject>
   - Merge risk: <low | medium | high> — <headline reason>
   - Push: <pushed to origin/<branch> | up to date>
   - Uncommitted: <paths and reason> (omit if none)
   - Local base note: <unpushed commits also on local <base>> (omit if none)
   - Open: <anything still open, such as missing screenshots or stayed on existing branch> (omit if none)
   - Sidetone: <Sidetone alert sent (<id>) | Sidetone push skipped: <reason>>
   ```

   On a host with no pull request CLI (such as Tangled without a logged-in `tangled` CLI), replace the top line with
   `Pull request ready to open: <new pull request url>`, add `- Body file: <path>` after `Push:`, and print the title
   and full body below the report.

   When a step stopped or failed:

   ```markdown
   Stopped at step <n> (<step name>): <reason>

   - Done: <branch, commits as `<short hash>` <subject>, or "none">
   - Next: <exact command or action to run next>
   - Sidetone: <Sidetone alert sent (<id>) | Sidetone push skipped: <reason>>
   ```

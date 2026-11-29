---
name: create-pr
description: >-
  Open or update a pull request whose visible part a reviewer reads in under a minute: a human-written title, one
  human-written line on what the change is, up to five bullets of changes, the `merge-risk` skill's assessment,
  before/after screenshots when the change is visible, a prototype link or test steps when the change can be tried, and
  every remaining detail agent-written inside one collapsed `<details>` block. Asks the human for the title and the
  line instead of generating them, shows the full draft, and pushes and opens the pull request only after approval. Use
  when the user asks to "create a PR", "open a pull request", "raise a PR", "put this up for review", "write the PR
  description", "update the PR description", "create-pr", or "/create-pr". Not for unattended dependency pull requests
  (use deps-auto) or for reviewing a diff (use code-review).
license: MIT
metadata:
  author: frytg
  created-by-agent: claude-code
  category: engineering
updated: 2026-11-29
---

# Create PR

A pull request body has two authors and two audiences. The top is **written by the human** and read by every
reviewer: a title and one line that say what the change is. The middle is **evidence**: merge risk, screenshots, and a
way to try the change. The rest is **agent-written** and collapsed, for the reviewer who wants depth. A reviewer who
reads only the visible part must still know what they approve.

The human-written parts are the point. An agent-written summary reads the same on every pull request, so reviewers
stop reading it. One line from the author shows that the author understands the change.

## When to use

- A branch is ready and the user asks to open a pull request.
- A pull request exists and its description needs to match new commits.
- The user asks for the description only, to paste it into a host without a CLI.

## Not for

- Unattended runs. This skill needs a human for the title and the line. Scheduled dependency updates use `deps-auto`.
- Reviewing the change. Use `code-review` first when the diff has not been reviewed.
- Committing. Uncommitted work is the user's call. See step 1.

## 1. Preflight

Stop with one line that names the failure when a check does not pass:

1. The current branch is not the base branch. Find the base with `gh repo view --json defaultBranchRef`, or
   `git symbolic-ref refs/remotes/origin/HEAD` on other hosts.
2. The branch has commits ahead of the base: `git log --oneline <base>..HEAD` is not empty.
3. The working tree is clean. If it is not, list the files and ask whether to commit them, leave them out, or stop.
   Never commit on your own.
4. The host is known from `git remote get-url origin`. GitHub needs `gh auth status` to pass. GitLab needs
   `glab auth status`.
5. Check for an open pull request on this branch: `gh pr view --json number,url,title,body`. If one exists, switch to
   [update mode](#update-mode).

## 2. Read the change

Read `git log <base>..HEAD` and `git diff <base>...HEAD`, plus the linked issue and the conversation when they exist.
Sort what you find into three piles: what a reviewer must know, what proves it works, and what is only background.
The piles map to the visible part, the evidence, and the `<details>` block.

## 3. Get the human-written parts

The title and the summary line come from the human, word for word.

1. If the request already contains a title or a line, use it as given.
2. Otherwise ask for both in one message. Add a two- or three-line digest of the diff so the human can answer without
   re-reading it. Wait for the answer.
3. Do not rewrite, extend, or polish what the human wrote. If the title breaks the repo's convention (compare with
   `git log` and merged pull request titles) or contains a typo, say so in one line and let the human decide.
4. If the human says "you write it", propose one title and one line, and use them only after the human approves or
   edits them. Do not offer a list of options.

The line is one sentence about what the change is, for a reader who has not seen the code. It is not a list of files.

## 4. Draft the change bullets

Add bullets only when the line does not carry the change alone. Zero bullets is correct for a small pull request.

- Five at most. If the change needs more, merge related items or move them into `<details>`. More than five distinct
  changes can also mean the pull request should be split. Say so, but do not split it unasked.
- One change per bullet, in terms of behavior ("Retries stop after 24 hours"), not files ("Edit `retry.ts`").
- Everything a reviewer or operator must act on is a visible bullet, never only in `<details>`: breaking changes,
  migrations, new environment variables, manual deploy steps, and drive-by changes.

## 5. Collect evidence

**Screenshots** apply when the diff changes something a person sees: UI, CLI output, rendered docs, an email, a
generated image.

1. "Before" is the base branch and "after" is the head. Use the same viewport, state, and data for both.
2. If the harness has a browser tool and the app runs locally, ask before you drive it, then capture both. Otherwise
   ask the human for the images.
3. The `gh` CLI cannot upload images. Use hosted URLs when the human supplies them. Otherwise keep the placeholders
   from the template, open the pull request as a draft, and give the human the local file paths to drag in.
4. Never commit screenshots to the branch only to show them in the body. Never reuse a screenshot from before the last
   visible change.

**Try it** applies when a reviewer can run or click the change.

- Link a prototype or preview only when it exists and the URL loads: a preview deployment, a design prototype, a
  staging route. Never guess a URL.
- Otherwise write test steps: numbered, with the exact command (the repo's `just` recipe when there is one) and the
  result the reviewer should see. Three to six steps.
- Leave the section out for changes that cannot be tried, such as a comment or a rename.

## 6. Assess merge risk

Run this after step 5, because the Verification verdict depends on the evidence. Load the `merge-risk` skill in this
order:

1. If the harness lists a `merge-risk` skill, invoke it through the harness's skill mechanism.
2. Otherwise, if `../merge-risk/SKILL.md` exists next to this skill's directory, read it and follow it.
3. Otherwise, leave the section out and tell the human that the `merge-risk` skill is not available.

Give it the draft title, line, and bullets as the description. Put its output in the body verbatim. Do not soften a
verdict to make the pull request look better. If screenshots are still placeholders, the assessment says so.

## 7. Write the details block

Everything else goes into one `<details>` block, agent-written and labeled as such. Leave out empty sections:

- **Context** — why the change exists, and the issue it belongs to.
- **Changes** — by area, with the reason for each. The reviewer has the diff, so explain intent, not lines.
- **Decisions** — trade-offs made and the alternatives that were rejected.
- **Verification** — the commands that ran and their results, and what was not tested.
- **Follow-ups** — work left out on purpose.

Keep a blank line after `<summary>` and before `</details>`. Without them, GitHub does not render the Markdown inside.

## 8. Show the draft and wait

Print the title and the full body. Open the pull request only on an explicit go ("create it", "LGTM", "ship it").
Apply edits and show the draft again when the human changes anything other than their own two parts.

## 9. Push and open

The go from step 8 covers pushing this branch and opening the pull request. It covers nothing else.

1. Write the body to a temporary file outside the repo.
2. Push with `git push -u origin <branch>`. Never force-push. Never push to the base branch.
3. Open the pull request:
   - GitHub: `gh pr create --base <base> --title "<title>" --body-file <file>`. Add `--draft` when the human asked for
     a draft or when screenshot placeholders remain.
   - GitLab: `glab mr create` with the same title, description, and branches.
   - Other hosts with no tool for creating pull requests: the pushed branch plus the body file is the result. Report
     the branch, the file path, and the URL where the human opens the pull request.
4. Add labels, reviewers, or a milestone only when the human named them.
5. Never merge and never enable auto-merge.

## Update mode

When a pull request already exists for the branch:

1. Keep the existing title and summary line. They are the human's. Change them only when the human gives new ones.
2. Redo steps 4 to 7 against the current diff, show the new body, and wait for the go.
3. Push new commits when there are any, then run `gh pr edit <number> --body-file <file>`.
4. End the body with `(updated by <agent name>)` in place of the "created by" line.

## Body template

Leave out every section that does not apply. Do not write "N/A".

```markdown
<the human-written line, word for word>

- <change, as behavior>
- <change a reviewer must act on>

Closes #<issue>

<merge-risk skill output, verbatim in its own format>

## Screenshots

| Before                      | After                      |
| --------------------------- | -------------------------- |
| <!-- drag "before" here --> | <!-- drag "after" here --> |

## Try it

Prototype: <url>

1. <command or click>
2. <what the reviewer should see>

<details>
<summary>Details (agent-written)</summary>

### Context

<why this change exists>

### Changes

- <area>: <what changed and why>

### Decisions

- <choice>: <reason, and the alternative that was rejected>

### Verification

- `<command>`: <result>
- Not tested: <gap>

### Follow-ups

- <work left out on purpose>

</details>

(created by <agent name>)
```

The last line names the agent that ran, for example `(created by Claude Code)`.

## Example shape

Acme's webhook worker gets age-capped retries.

- **Title, from the human:** `feat(webhooks): stop retrying events older than 24h`
- **Line, from the human:** "Webhook events now stop retrying after 24 hours and land in a dead-letter queue instead
  of looping forever."
- **Bullets, drafted by the agent:** the retry cap, the dead-letter path, and the new `WEBHOOK_MAX_AGE_HOURS`
  variable, because an operator must set it.
- **Screenshots:** none. Nothing a person sees changed.
- **Try it:** three steps that send one stale event with the repo's test recipe and show it in the dead-letter list.
- **Details:** why 24 hours, why a second adapter on the existing delivery port, the test commands and results, and
  the alerting follow-up.

## Checklist

- [ ] The title and the summary line are the human's words, unedited.
- [ ] Five bullets at most, and each one is about behavior.
- [ ] Nothing a reviewer must act on is only inside `<details>`.
- [ ] The merge-risk output is verbatim, or the human knows why it is missing.
- [ ] Screenshots are present for every visible change, or the pull request is a draft with placeholders.
- [ ] Every link was opened and every test step was run.
- [ ] The human approved the draft before the push.
- [ ] No commit, force-push, merge, or auto-merge happened without a request.
- [ ] The body ends with the agent attribution line.

Reply with the pull request URL, its state (draft or ready), and anything the human still has to do, such as
dragging in screenshots.

---
name: create-pr
description: >-
  Open or update a pull request a reviewer can read in under a minute: a plain-language title, one line on what the
  change is, up to five bullets, the `merge-risk` skill's assessment, before/after screenshots only when the agent can
  capture and attach them itself, a prototype link or test steps when it can be tried, and the rest inside one
  collapsed `<details>` block. Uploads screenshots with the host CLI's `--attach` (`gh`, `glab`, `tangled`) and
  publishes long GitHub evidence as pull request artifacts when `gh pr-artifact` is installed. Writes the title and the
  line from the diff, keeps the user's words when given, and doesn't ask them to approve the wording. Use when the
  user asks to "create a PR", "open a pull request", "raise a PR", "put this up for review", "write the PR
  description", "update the PR description", "create-pr", or "/create-pr". Not for uncommitted work (use auto-pr),
  unattended dependency pull requests (use deps-auto), or reviewing a diff (use code-review).
license: MIT
metadata:
  author: frytg
  created-by-agent: claude-code
  category: engineering
  updated: '2026-12-24'
---

# Create PR

A pull request body has a visible part and a collapsed part. The visible part is plain language a reviewer can read
in under a minute: a title and one line that say what the change is, then the evidence. The rest sits in one
`<details>` block for the reviewer who wants depth. A reviewer who reads only the visible part must still know what
they approve.

Write that opening yourself, in words a person would use. Do not ask the user to draft it, and do not stop to have
them check the wording.

## When to use

- A branch is ready and the user asks to open a pull request.
- A pull request exists and its description needs to match new commits.
- The user asks for the description only, to paste it into a host without a CLI.

## Not for

- Unattended dependency updates. Those use `deps-auto`.
- Reviewing the change. Use `code-review` first when the diff has not been reviewed.
- Committing. Uncommitted work stays uncommitted (see step 1). `auto-pr` commits it and then runs this skill.

## 1. Preflight

Stop with one line that names the failure when a check does not pass. Do not turn the failure into a question.

1. The current branch is not the base branch. Find the base with `gh repo view --json defaultBranchRef` on GitHub, or
   `defaultBranch` from `tangled repo view --repo <owner>/<repo> --template json` on Tangled. Otherwise use
   `git symbolic-ref --short refs/remotes/origin/HEAD` without the `origin/` prefix, or the branch that
   `git ls-remote --symref origin HEAD` names when that ref is missing.
2. The branch has commits ahead of the base: `git log --oneline origin/<base>..HEAD` is not empty (fall back to
   `<base>..HEAD` if `origin/<base>` does not exist). Use that same base ref for `git log` and `git diff` in step 2.
3. The working tree is clean. If it is not, list the files and stop. Never commit on your own. Files that a parent
   command (such as `auto-pr`) intentionally left uncommitted do not fail this check.
4. The host is known from `git remote get-url origin`. GitHub needs `gh auth status` to pass. GitLab needs
   `glab auth status`. Tangled (`tangled.org`): load the `tangled` skill and follow its "Write complete commands" rule,
   which sets the `--repo <repo>` of every `tangled` command below. When `tangled auth status` fails or the CLI is
   missing, do not stop: treat Tangled as a host without a pull request CLI, and name installing the `tangled` CLI
   ([Homebrew tap](https://tangled.org/tangled.org/homebrew-tap)) or `tangled auth login <handle>` in the reply.
5. Check for a pull request on this branch: `gh pr view --json number,url,title,body,state` on GitHub,
   `glab mr view --output json` (its `state`) on GitLab, and `tangled pull view --no-patch` on Tangled. That one call
   takes no `--repo`, because with `--repo` the CLI ignores the checked-out branch and asks for an ID. It finds only
   an open pull request, and Tangled's JSON has no source branch to find a closed one. So on Tangled, treat the branch
   as merged when `origin/<branch>` exists and `git merge-base --is-ancestor origin/<branch> origin/<base>` succeeds.
   If it is open, switch to [update mode](#update-mode). If it is merged or closed, stop with one line, because new
   commits there would reuse a finished branch. Hosts without a CLI skip this check.
6. When the diff changes something a person sees, run every capture and upload probe in
   [references/attachments.md](references/attachments.md#probe-every-path-first). On GitHub, also check whether
   [pull request artifacts](#artifacts) are available: `gh extension list` shows `github/gh-pr-artifact`, or the
   harness exposes a GitHub MCP tool that publishes pull request artifacts. These checks never stop the skill. A
   missing extension does not mean uploads are unavailable, because `gh` has its own `--attach`. Do not install
   anything on your own.

## 2. Read the change

Read `git log <base>..HEAD` and `git diff <base>...HEAD`, plus the linked issue and the conversation when they exist.
Sort what you find into three piles: what a reviewer must know, what proves it works, and what is only background.
The piles map to the visible part, the evidence, and the `<details>` block.

## 3. Write the opening

The title and the opening line are plain language. A reviewer who has not seen the code should understand the change
from those two lines alone.

1. If the request already contains a title or a line, use those words. Do not rewrite them.
2. Otherwise write the title in the [title and commit style](#title-and-commit-style), and one sentence about what
   the change is. It is not a list of files.
3. Do not ask the user for this wording. Do not offer alternatives. Do not comment on typos or title style.

### Title and commit style

This one style applies to every pull request title and every commit subject that an agent writes. It is fixed on
purpose. Do not read `git log` or past pull request titles to pick a style, because copying history copies its
mistakes. Other skills and commands point here.

- Format: `<type>(<scope>): <description>`. Add `!` before the colon for a breaking change:
  `feat(api)!: drop the v1 routes`.
- Type: one of `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `build`, `ci`, `revert`.
- Scope: one lowercase word for the area that changes, such as a top-level folder, package, or module (`skills`,
  `api`, `auth`). Leave out the scope and its parentheses when the change spans the whole repo.
- Description: English, imperative mood, lowercase first word, no trailing period. Say what changes for a reader in
  plain words, not which files changed.
- Length: 72 characters at most for the whole subject.
- A pull request title follows the same format. With one commit, the title is that commit's subject. With several, it
  covers all of them.
- A commit body is optional. Add one only when the reason is not clear from the diff.
- The only exception is a rule the repo writes down, such as a commitlint config or a commit section in
  `CONTRIBUTING.md` or `AGENTS.md`. Follow that rule instead.

## 4. Draft the change bullets

Add bullets only when the line does not carry the change alone. Zero bullets is correct for a small pull request.

- Five at most. If the change needs more, merge related items or move them into `<details>`. If more than five
  distinct changes remain, say once in the reply that the pull request covers more than one change. Do not ask
  whether to split it, and do not split it.
- One change per bullet, in terms of behavior ("Retries stop after 24 hours"), not files ("Edit `retry.ts`").
- Everything a reviewer or operator must act on is a visible bullet, never only in `<details>`: breaking changes,
  migrations, new environment variables, manual deploy steps, and drive-by changes.

## 5. Collect evidence

**Screenshots** apply when the diff changes something a person sees: UI, CLI output, rendered docs, an email, a
generated image. Add them only when you can make them and put them in the body on your own. Otherwise leave the
section out.

1. You can make them on your own when a capture probe from preflight step 6 passed: the repo's own recipe (such as
   `just screenshots`), `agent-browser`, a simulator, or plain command output. Asking the user for images, or driving a
   desktop GUI with a computer-use tool, does not count.
2. You can attach them on your own when an upload probe passed: `--attach` on `gh pr create` and `gh pr edit`, on
   `glab mr create` and `glab mr update`, or on `tangled pull create` and `tangled pull edit`. On GitHub without
   `--attach`, the fallback is a `screenshots` [artifact](#artifacts). Text output needs no upload: show it as
   "before" and "after" fenced code blocks.
3. Capture and attach them as [references/attachments.md](references/attachments.md) describes: the same state for
   both images, the base branch from a separate worktree, and the host's reference rules.
4. If either part fails after every probe, leave out the Screenshots section. Do not add placeholders, do not open a
   draft because of it, and do not ask the user for images.
5. "Before" is the base branch and "after" is the head. Use the same viewport, state, and data for both.
6. Never commit screenshots to the branch only to show them in the body. Never reuse a screenshot from before the last
   visible change.

**Try it** applies when a reviewer can run or click the change.

- Link a prototype or preview only when it exists and the URL loads: a preview deployment, a design prototype, a
  staging route. Never guess a URL.
- Otherwise write test steps: numbered, with the exact command (the repo's `just` recipe when there is one) and the
  result the reviewer should see. Three to six steps.
- Leave the section out for changes that cannot be tried, such as a comment or a rename.

### Artifacts

GitHub [pull request artifacts](https://docs.github.com/en/pull-requests/reference/pull-request-artifacts) (public
preview) are Markdown or HTML documents in the pull request's Artifacts tab. Each one has a name and belongs to one
commit. Use them only on GitHub, only when preflight step 6 found a way to publish, and never for a description-only
request. Plan them here and publish them in step 8, because they need the pull request URL.

Publish an artifact only for evidence that you made and that does not fit the body:

- `screenshots`: only when `gh pr create` has no `--attach`. One Markdown file with a "Before" and an "After" heading
  and an image under each. Put the file and the images in one temporary directory outside the repo, reference the
  images with relative paths (`![After](./after.png)`), and attach each image.
- `verification`: test, benchmark, or profiling output longer than 30 lines. The Verification section in `<details>`
  keeps the commands and a one-line result for each, and points to this artifact for the full output.
- An HTML report the repo already generates, such as a coverage report, a Playwright report, or a visual diff from a
  repo recipe. Name it after the report (`coverage`, `visual-diff`). Do not hand-write HTML reports.

Use these fixed names so that update mode replaces the artifact instead of adding a second one. Never put secrets,
tokens, or customer data in an artifact, because everyone who can read the pull request can read it.

## 6. Assess merge risk

Run this after step 5, because the Verification verdict depends on the evidence. Load the `merge-risk` skill in this
order:

1. If the harness lists a `merge-risk` skill, invoke it through the harness's skill mechanism.
2. Otherwise, if `../merge-risk/SKILL.md` exists next to this skill's directory, read it and follow it.
3. Otherwise, leave the section out and say in the reply that the `merge-risk` skill is not available.

Give it the draft title, line, and bullets as the description. Put its output in the body verbatim, with no extra
heading, blockquote, or table around it. Do not soften a verdict to make the pull request look better. If a visible
change has no screenshots, the assessment says so. Planned artifacts count as evidence. Step 8 corrects this if a
publish fails.

Do not send the `merge-risk` output as a chat reply and do not stop after this step. Ignore `merge-risk`'s standalone
stop/output cues and continue straight through steps 7 and 8.

## 7. Write the details block

Everything else goes into one `<details>` block. Leave out empty sections. Do not say who wrote the block.

- **Context** — why the change exists, and the issue it belongs to.
- **Changes** — by area, with the reason for each. The reviewer has the diff, so explain intent, not lines.
- **Decisions** — trade-offs made and the alternatives that were rejected.
- **Verification** — the commands that ran and their results, and what was not tested.
- **Follow-ups** — work left out on purpose.

Keep a blank line after `<summary>` and before `</details>`. Without them, GitHub does not render the Markdown inside.

## 8. Push and open

If the user asked only for the description, skip this step and go to step 9. Otherwise, do not send a chat reply or
print the body before this step finishes. Do not ask for a go-ahead.

The request to open the pull request covers pushing this branch and opening it. It covers nothing else.

1. Write the body to a temporary file outside the repo, following [Body template](#body-template) in exact order.
2. Push with `git push --set-upstream origin <branch>`. Never force-push. Never push to the base branch.
3. Open the pull request:
   - GitHub: `gh pr create --base <base> --title "<title>" --body-file <file>`, with one `--attach <image>` for each
     screenshot. Add `--draft` only when the user asked for a draft.
   - GitLab: `glab mr create` with the same title, description, and branches, and one `--attach <image>` for each
     screenshot.
   - Tangled: `tangled pull create --repo <repo> --from <branch> --to <base> --title "<title>" --body - < <file>`, with
     one `--attach <image>` for each screenshot. Tangled has no draft pull requests: when the user asked for a draft,
     open it anyway and say so under `Open`.
   - When some uploads fail, the pull request still opens. Do not open it again. Follow the partial-failure steps in
     [references/attachments.md](references/attachments.md#upload-on-github).
   - Other hosts with no tool for creating pull requests, and Tangled without a logged-in `tangled` CLI: the pushed
     branch plus the body file is the result. On Tangled, the pull request opens at
     `https://tangled.org/<owner>/<repo>/pulls/new`, from the branch into the base. For a repo-DID `origin`
     (`git@tangled.org:did:plc:...`), resolve `<owner>/<repo>` with
     `tangled repo view --repo <repo-did> --template json`, which needs no login, and never from legacy
     `sh.tangled.repo` records or the knot's `git push` banner. Without the CLI, use
     `https://tangled.org/<repo-did>/pulls/new`, which redirects. Use the repo's own host when `origin` names another
     one. Never open the pull request through the web page or by writing AT Protocol records.
4. Publish the artifacts planned in step 5, pinned to the head commit you captured the evidence on:
   - Markdown: `gh pr-artifact publish <pr-url> --name <name> --body-file <file> --attach <image> --commit <sha>`,
     run from the artifact's temporary directory, with one `--attach` for each image.
   - HTML: `gh pr-artifact publish <pr-url> <file.html> --commit <sha>`.
   - Through a GitHub MCP tool: the same name, content, attachments, and commit.
   - `<sha>` is the full `git rev-parse HEAD`.
5. If a publish fails, for example because the account has not turned on the Pull Request Artifacts feature preview,
   do not retry it. Remove what the body says about that artifact, run step 6 again without it, and update the body
   with `gh pr edit <number> --body-file <file>`.
6. Add labels, reviewers, or a milestone only when the user named them.
7. Never merge and never enable auto-merge.

## 9. Reply

- **Called by another command or skill** (such as `auto-pr` or `agent-task`): do not send a standalone reply here;
  hand control back so the caller finishes its remaining steps and prints its own report. A caller that follows the
  pull request afterwards runs [scripts/watch-pr.sh](scripts/watch-pr.sh) in the background. This skill does not.
- **Description-only request**: print the title and full body, then stop. If the user later sends an edit, apply it
  without asking them to review the wording first.
- **Host without a pull request CLI**: print the branch, the body file path, the URL to open the pull request, and the
  title and full body.
- **Standalone open or update**: reply with this exact format (omit `Open` when empty):

  ```markdown
  <title> (<url>) [<ready | draft>]

  - Merge risk: <low | medium | high> — <headline reason>
  - Open: <anything still open, such as missing screenshots or unavailable merge-risk>
  ```

  When evidence was left out only because no upload path was available, say so under `Open` with the fix: upgrade
  `gh` to a version with `--attach`, or `gh extension install github/gh-pr-artifact` and the Pull Request Artifacts
  feature preview for long output.

## Update mode

When a pull request already exists for the branch:

1. Keep the existing title and opening line when they still describe the change. When they do not, rewrite them in
   plain language. Do not ask which version to keep.
2. Redo steps 4 to 7 against the current diff. Do not print a reply or stop before updating the pull request.
3. Push new commits when there are any, then run `gh pr edit <number> --title "<title>" --body-file <file>` (or
   `glab mr update` with the full `--description` on GitLab), with one `--attach` for each new screenshot. When the
   visible change did not move, keep the uploaded URLs from the current body instead of uploading again. On Tangled,
   in this order:
   1. Push. A Tangled pull request is a series of versions, so the branch's commits may have been rewritten since the
      last push (fixups folded in, as the `tangled` skill recommends). When they were, push with
      `git push --force-with-lease origin <branch>`, never plain `--force` and never to the base branch. If the lease
      fails, stop and report it, because someone else pushed to the branch. Otherwise a plain push is enough.
   2. Run `tangled pull resubmit <number> --repo <repo>`, because a pushed branch does not update the pull request on
      its own.
   3. Run `tangled pull edit <number> --repo <repo> --title "<title>" --body - < <file>`.
4. Publish artifacts again under the same names with the new head commit when their evidence changed, so that each one
   replaces the old version. Leave an artifact alone when its evidence did not change. Then continue to step 9.

## Body template

Keep this exact section order and heading levels. Do not wrap the `merge-risk` output in a heading, blockquote, or
table, and do not add extra top-level sections. Leave out every section that does not apply. Do not write "N/A".

```markdown
<one sentence, in plain language, about what the change is>

- <change, as behavior>
- <change a reviewer must act on>

Closes #<issue>

<merge-risk skill output, verbatim in its own format>

## Screenshots

| Before                  | After                 |
| ----------------------- | --------------------- |
| ![Before](./before.png) | ![After](./after.png) |

<local paths that `--attach` rewrites; on GitLab, one line that says the images are at the end of the description;
or, when the screenshots are a pull request artifact:>

Before and after screenshots are in the `screenshots` artifact on the Artifacts tab.

## Try it

Prototype: <url>

1. <command or click>
2. <what the reviewer should see>

<details>
<summary>Details</summary>

### Context

<why this change exists>

### Changes

- <area>: <what changed and why>

### Decisions

- <choice>: <reason, and the alternative that was rejected>

### Verification

- `<command>`: <result>
- Full output: `verification` artifact
- Not tested: <gap>

### Follow-ups

- <work left out on purpose>

</details>
```

Do not add an agent attribution line (such as `(created by ...)` or `(updated by ...)`) unless the user explicitly asks
for one.

## Example shape

Acme's webhook worker gets age-capped retries.

- **Title:** `feat(webhooks): stop retrying events older than 24h`
- **Line:** "Webhook events now stop retrying after 24 hours and land in a dead-letter queue instead of looping
  forever."
- **Bullets:** the retry cap, the dead-letter path, and the new `WEBHOOK_MAX_AGE_HOURS` variable, because an operator
  must set it.
- **Screenshots:** none. Nothing a person sees changed.
- **Try it:** three steps that send one stale event with the repo's test recipe and show it in the dead-letter list.
- **Details:** why 24 hours, why a second adapter on the existing delivery port, the test commands and results, and
  the alerting follow-up.

## Checklist

- [ ] The title and the opening line are plain language, or the user's exact words when they supplied them.
- [ ] The user was not asked to write, edit, or approve that wording.
- [ ] Five bullets at most, and each one is about behavior.
- [ ] Nothing a reviewer must act on is only inside `<details>`.
- [ ] The merge-risk output is verbatim, or the reply says why it is missing.
- [ ] Screenshots are in the body only when you captured and attached them yourself. No placeholders.
- [ ] A visible change without screenshots ran every probe in `references/attachments.md` first.
- [ ] Every artifact the body names was published, under a fixed name, pinned to the head commit it describes.
- [ ] The `gh-pr-artifact` extension was not installed without a request.
- [ ] Every link was opened and every test step was run.
- [ ] The description-only request stopped before pushing. An open-or-update request pushed and opened or updated the
      pull request without stopping after `merge-risk` or asking for a second yes.
- [ ] No commit, merge, or auto-merge happened without a request. The only force-push was `--force-with-lease` to
      update a Tangled pull request branch.
- [ ] No agent attribution line was added unless the user explicitly asked for one.

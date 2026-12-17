---
name: create-issue
description: >-
  Turn a conversation, plan, or sketch into a publishable GitHub or Tangled issue, optionally sliced
  into tracer-bullet child issues linked with native sub-issue and blocking relationships (body
  sections on Tangled). Use when the
  user asks to "create an issue", "open a ticket", "file this", "write a spec/PRD to GitHub",
  "break this into tickets", "slice this", or uses "create-issue", "to-spec", or "to-tickets"
  phrasing. Not for reading existing issues (use read-issue), standalone design docs (use rfc), or
  implementing an issue (use agent-task).
license: MIT
compatibility: Requires the gh CLI for GitHub publishing and the tangled CLI for Tangled publishing; falls back to local Markdown files for other hosts.
metadata:
  author: frytg
  category: engineering
  inspiration: mattpocock/skills to-spec + to-tickets
  updated: '2026-12-17'
---

# Create issue

The output is a tight, publishable GitHub issue (or a parent issue plus vertically sliced child
issues wired with native sub-issue and blocking edges). Draft first, publish only after explicit
user approval.

- **Spec only** (default): one issue when the work is a single grab-able unit or only needs tracking.
- **Spec + tickets**: parent plus children when the user asks to break it down, or the work clearly
  needs multiple vertical slices.

## When to use

- The user wants to turn a conversation, plan, or sketch into a GitHub issue ("create an issue",
  "open a ticket", "file this", "write a spec/PRD to GitHub").
- The user wants a larger change broken into vertically sliced, dependency-ordered tickets
  ("break this into tickets", "slice this", "to-tickets", "to-spec").
- The user wants local Markdown issue drafts for a repo that is not hosted on GitHub or Tangled.

## Not for

- Reading or summarizing an existing issue. Use `read-issue`.
- Writing a standalone RFC or design doc outside an issue tracker. Use `rfc`.
- Deep back-and-forth pressure-testing before a plan exists. Use `peer-clarify`.
- Implementing an issue and opening a pull request. Use `agent-task`.

## Principles

- **Synthesize, don't interview.** Only ask when a gap would produce a wrong issue (repo target,
  success criterion, seam that changes the body). Look up facts.
- **Domain language over file paths.** Use glossary, `AGENTS.md`, or `CONTEXT.md` terms when
  present; respect nearby ADRs. Paths and big code dumps go stale. Exception: a trimmed
  decision-shaped prototype snippet (schema, type, state machine), marked as such.
- **Vertical slices.** End-to-end behaviour per ticket (not schema-then-API-then-UI). Demoable
  alone. Sized for one fresh agent context.
- **One artifact.** Prefer a single tight issue over a PRD plus tickets plus a side doc. Scale body
  length to the stakes.
- **Publish needs explicit approval.** Never open issues unprompted after freeform chat.
- **Don't touch unrelated issues** the user did not ask to close or rewrite.

## Process

### 1. Resolve target

Need `owner/repo`: argument or URL the user gave, then `git remote get-url origin` if it points to `github.com` or
`tangled.org`, otherwise ask once. A Tangled target needs `tangled auth status` to pass. If the `tangled` CLI is missing
or logged out, use the local fallback and name installing the `tangled` CLI
([Homebrew tap](https://tangled.org/tangled.org/homebrew-tap)) or `tangled auth login <handle>` in the report.

If the user provides an issue number or URL as source, fetch its body and comments and build from
that plus the conversation.

### 2. Explore just enough

If the area is unfamiliar, skim code, glossary, and ADRs. Prefer existing **seams** over new ones:
fewer is better, and one high seam is ideal. Add prefactors only when they truly unblock ("make the
change easy, then make the easy change"), as their own early ticket. Skip the tour if the
conversation already holds the decision record.

### 3. Seam check (light)

Before drafting, state in a few bullets: primary seam(s), any new seam (justify), and prefactors or
"none". Ask for one confirmation. Do not expand into `peer-clarify` unless the user pushes back.

### 4. Draft the parent

Use the [default template](#default-issue-body). Match depth to the work: a one-line fix can be
title plus `Done when`; a multi-day feature may add `Approach` and `Out of scope`. **Drop empty
sections** and never pad.

Lead with user-facing pain and a checkable done-state. Do not open with process metadata or a story
ladder.

### 5. Tickets (only if splitting)

1. Draft vertical slices with **blocking edges** (none means it can start now). Prefactors first.
2. Show a numbered plan only (title, blocked by, delivers) with no API writes yet.
3. Confirm granularity, edges, and merges or splits. Iterate until the user approves.

**Wide refactors** break pure vertical slicing when one mechanical change fans so wide no slice
stays green. Sequence **expand -> migrate batches -> contract**:

1. **Expand**: introduce the new form beside the old.
2. **Migrate**: batches by package or directory, each blocked by expand; the old form keeps CI
   green.
3. **Contract**: delete the old form once callers are gone; blocked by every migrate batch.

If batches still cannot stay green alone, share an integration branch and block a final
integrate-and-verify ticket, with green CI promised only there.

### 6. Publish after approval

Publish only after an explicit go ("create it", "publish", "LGTM", etc.).

- **Parent**: create with `gh issue create --repo <owner/repo> --title ... --body-file -`. Pass
  `--label` only if the user named labels or the repo already has a clear agent-ready label the
  user did not forbid (never invent `ready-for-agent`). Pass `--type`, `--milestone`, `--assignee`,
  or `--attach` only when set or unambiguous.
- **Children**: create in dependency order (blockers first) with the child template below. Wire
  native GitHub relationships directly on creation:

  ```sh
  gh issue create --repo <owner/repo> \
    --title "<slice title>" \
    --parent <parent-number> \
    --blocked-by <blocker-numbers> \
    --body-file -
  ```

  Omit `--blocked-by` when the slice has no blockers. If `gh` rejects `--parent` or `--blocked-by`
  (older CLI or unsupported host), link via REST after creation (`POST /repos/{owner}/{repo}/issues/{parent}/sub_issues`
  with `sub_issue_id`, and `POST /repos/{owner}/{repo}/issues/{child}/dependencies/blocked_by` with
  `issue_id`). Fall back to body-only `Parent` and `Blocked by` sections only when both CLI and
  REST linking fail. Return a compact index: number, title, URL, and blocked-by.

- **Tangled**: create each issue with
  `tangled issue create --repo <owner/repo> --title "<title>" --body - < <file>`, with the headless
  environment and long flags from the `tangled` skill. The label and assignee rules above
  apply to `--label` and `--assign`; check `tangled label list --repo <owner/repo>` before you pass a label. Tangled
  has no sub-issues or blocking links, so create children in dependency order and give each one the
  `Parent` and `Blocked by` sections, filled with the issue URLs the CLI printed for the parent and
  blockers. Return the same compact index.
- **Local fallback**: only when neither GitHub nor a logged-in Tangled CLI is the target. Write under
  `${TMPDIR:-/tmp}/issues-<slug>/` (`00-parent.md`, `01-...`) in dependency order using the same bodies (including
  `Parent` and `Blocked by` sections since native links do not exist). Report the path. Never write draft files into the
  repo unasked.

### 7. Stop

Report the created URLs (or local draft path). Do not start implementing unless the user asks.

## Default issue body

Short by default. Add optional sections only when they change what the implementer does. Use plain
bullet lists instead of `- [ ]` checkboxes: in agentic workflows nobody clicks through checkboxes,
so unchecked boxes leave false incomplete noise on closed issues.

```markdown
## Problem

<user-perspective pain — one short paragraph>

## Done when

- <checkable outcome>
- <edge or failure that matters>

## Approach

- <load-bearing decisions already made — modules/interfaces in domain terms, not file paths>
- <seam under test>
```

Add only if needed:

```markdown
## Out of scope

- ...

## Notes

- <deferred questions, prototype snippet>
```

**Title:** short, specific, outcome-shaped; not "misc" or "improvements."

**Do not default to user-story ladders.** If role x capability narration helps a product surface,
fold 1 to 3 real paths into `Problem` or `Done when` instead of a separate performative list. Skip
empty Implementation or Testing essay sections; `Approach` holds decisions and the test seam when
they matter.

## Child issue body

```markdown
## What to build

<end-to-end behaviour this slice unlocks — user perspective>

## Done when

- <checkable outcome>
- <edge or failure that matters>
```

When native GitHub `--parent` and `--blocked-by` linking is unavailable (always on Tangled, and for
local drafts), add the sections below. On Tangled, write issue URLs instead of `#<n>`:

```markdown
## Parent

#<parent-number>

## Blocked by

- #<n> — <title>
- None — can start immediately
```

Local drafts may use slice numbers and titles before GitHub issue numbers exist.

## Anti-patterns

- Interviewing when the conversation already decided the shape
- Horizontal tickets when a vertical slice would demo value
- Filing without explicit user approval
- Long templates with empty sections
- Using `- [ ]` task checkboxes in `Done when` instead of plain bullets
- Writing `Parent:` or `Blocked by:` only in Markdown when native `--parent` / `--blocked-by` work
- Giant code pastes or brittle file paths in bodies
- Inventing labels or process the repo does not use
- Editing or closing unrelated issues without a clear ask
- Starting implementation right after publish

## Example shape

Acme webhook worker needs age-capped retries and a dead-letter path.

**Seam:** existing `Delivery` interface; dead-letter as a second adapter on the same port.

**Parent title:** Age-capped webhook retries with dead-letter

**Done when:** events older than the cap stop retrying; exhausted events land in dead-letter; one
partner end-to-end test covers both.

**If split:**

1. Expand retry policy + clock seam — blocked by none
2. Deliver -> retry -> dead-letter for one failing partner — blocked by 1
3. Ops signal (metric or log field) for dead-letter rate — blocked by 2

Publish only after the user approves.

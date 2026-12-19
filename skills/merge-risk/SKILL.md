---
name: 'merge-risk'
description: >-
  Rate how risky it is to merge a pull request or branch, and return one short Markdown block: a low, medium, or high
  headline with the one reason that decides the level, one line per weak category (Impact, Verification, Rollback
  cost, Error detection, Alignment) with at most two gaps each, and one line that names the categories that pass. The
  level comes from fixed category weights, so missing screenshots, tests, monitoring, or an easy rollback move it, not
  diff size. `create-pr` embeds the block in the pull request body and `code-review` closes with it. Use when the user
  asks "is this safe to merge", "merge risk", "how risky is this PR", or wants a risk verdict on a diff. Not for a
  full defect review (use code-review).
metadata:
  license: MIT
  source: https://github.com/warpdotdev/common-skills/blob/main/.agents/skills/merge-risk/SKILL.md
  credits: 'Based on the pr skill by Matt Pocock'
  credits-url: 'https://github.com/mattpocock/skills/blob/main/skills/engineering/pr/SKILL.md'
  updated: '2026-12-19'
---

Output format:

```markdown
**Merge risk: <low | medium | high>** — <the one reason that decides the level>

- ⚠️ **<category>: <verdict>** — <gap>; <second gap>
- 👀 **<category>: <verdict>** — <gap>
- ✅ <category>, <category>, <category>
```

The reader decides in five seconds whether to look closer. Write for that:

- **Headline:** the level plus one sentence of 20 words at most. Name the gap that drives the level. For `low`, name
  what makes the merge safe.
- **One line per category that is not ✅.** Put ⚠️ lines first, then 👀 lines. Inside a tier, order by weight: Impact,
  Verification, Rollback cost, Error detection, Alignment.
- **Gaps only.** Two per line at most, and keep the two that carry the most risk. Write each as a short clause that
  makes the fix obvious ("no screenshot of the new empty state"), not as a description of the diff.
- **Link the file** when the reader needs it to find the gap. No other links.
- **One last line for every ✅ category,** names only. A category that passed gets no explanation. Write
  `Error detection (N/A)` when that is its verdict.
- **Nothing else inside the block.** No intro, no closing sentence, no score, and no restatement of what the PR
  does.

When every category is ✅, the output is the headline and the ✅ line.

When another skill or command invokes this skill (such as `create-pr` or `code-review`), this block is only one
section of the caller's output. Do not send it as a final reply and do not stop here; embed it verbatim and continue
the caller's remaining steps.

Example:

```markdown
**Merge risk: medium** — the retry change runs on every webhook delivery and has no test for the stale-event path.

- ⚠️ **Verification: poor** — no test for events older than the cap ([retry-policy.ts](src/retry-policy.ts))
- 👀 **Impact: medium** — every delivery now goes through the new policy
- ✅ Alignment, Rollback cost, Error detection
```

These are the **categories** and **verdicts** that affect risk, with descriptions of what "low risk" means:

- **Alignment (poor ⚠️ / decent 👀 / good ✅):** Code aligns with the description and source issue, when present. Behavior assumptions and drive-bys must be documented.
- **Impact (large ⚠️ / medium 👀 / small ✅):** Scope is contained and away from sensitive code paths.
  - Consider blast radius: potential impact or scope of the changes introduced by this PR. Consider all possibilities. Examples are layout shift, breakages for consumers, mobile responsiveness, etc.
  - Sensitive areas carry outsized risk regardless of diff size: auth, permissions, payments, PII, secrets, data migrations, dependency bumps, and infra or config changes. Flag any that are touched, and call out anything that widens access, weakens validation, or logs sensitive data.
- **Verification (poor ⚠️ / decent 👀 / good ✅):** Behavior is verified, where applicable.
  - Changes to the user experience **need** end-to-end proof as screenshots or recordings. Changes that could meaningfully affect performance **need** profiling. Prefer before-and-after evidence to standalone proof. When this coverage is lacking, it's a failure.
  - Edge cases must be tested, or documented when they aren't; review the code closely and link the user to relevant code when only documentation is present.
- **Rollback cost (high ⚠️ / medium 👀 / low ✅):** The code is reversible once merged. Consider one-way vs. two-way doors. You can walk back through two-way doors, but not one-way doors. A PR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors.
- **Error detection (poor ⚠️ / decent 👀 / good ✅ / N/A ✅):** If applicable, critical flows should be monitored; If this breaks in production, someone should find out before users report it. Look for swallowed errors or fallbacks that hide breakage.

Generate a risk score for merging this PR on a scale of low - medium - high.

Verdicts:

- ⚠️ = 3
- 👀 = 2
- ✅ = 1

Weights:

- Impact = 2x
- Verification = 2x
- Rollback cost = 1.5x
- Error detection = 1x
- Alignment = 1x

Score = Σ(score × weight) / Σ(weights).

- low: < 1.5
- medium: 1.5 – < 2.25
- high: ≥ 2.25

Keep the numerical score and its calculations internal; do not include them in the output.

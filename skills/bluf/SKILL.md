---
name: bluf
description: >-
  Generate decision-ready summaries in BLUF (Bottom Line Up Front) format. Use when the user asks for a summary,
  brief, status report, executive summary, recap, or "what does X say" where the reader needs the answer first and the
  supporting context second. Not for meeting transcripts (use meeting-notes), podcast links (use
  podcast-bluf-summary), or model comparisons (use compare-ai-model).
metadata:
  category: writing
  updated: '2026-12-19'
---

# BLUF — Bottom Line Up Front

State the answer in the first sentence, then provide only the context the reader needs to act on it. The reader should be able to stop after the headline and still walk away with the conclusion.

## When to use

- Summarizing notes, weekly reviews, status updates, incident reports, threads, articles.
- Producing a decision brief — "should we do X?"
- Recap emails to a manager or team.
- Anytime the user says _summarize_, _brief me_, _BLUF_, _bottom line_, _status_, _recap_.

## Not for

- TL;DR lists for skimming (use a plain summary or bullet list).
- Meeting transcripts or meeting notes. Use `meeting-notes`, which writes a decision log in its own format.
- Inputs where the conclusion isn't yet clear — flag the ambiguity and ask, don't pick a side.

## Output structure

```markdown
# [Title — topic in 3-7 words]

**BLUF:** [The answer in one sentence.] [2-4 sentences of maximum context: critical who/what/when/why, decision or action required, deadline if any. The reader can act on this paragraph alone.]

## [Supporting sections, in order of importance, not chronology:]

- Wins / Outcomes
- Risks / Watchlist
- Open items / Carry-over
- Next steps / Decisions needed
- Key quotes / data points (only if load-bearing)
```

## Rules

1. **The headline is the answer.** Not a topic, not "Summary of X" — the conclusion. If the answer is genuinely unknown or the user asked an open question, frame the headline as the question — don't force a one-sided statement.
2. **Lead with the dominant risk or decision.** If there's a yes/no question, answer it. If there's a tradeoff, name the dominant side.
3. **No throat-clearing.** No "In this document…", no restating the prompt. Start with the substance.
4. **Cut anything that doesn't change a decision.** If a detail doesn't affect what the reader will do next, omit it.
5. **Be specific.** Names, numbers, dates, links. "Things are going well" is useless.
6. **Use the writer's voice when it's good.** When summarizing someone else's note, preserve their terms and framing — don't re-paraphrase into corporate mush.
7. **Structure follows this skill, wording follows `my-voice`.** When writing in the user's voice, take the layout and
   length from here and the word choice and punctuation from `my-voice`.
8. **Mark uncertainty.** "Appears to", "unclear", or list the interpretations — don't pick one and pretend.
9. **One BLUF per output.** Depth comes from sections, not nested conclusions.
10. **Bullets vs. numbered lists.** Under `## Decisions needed` (or any section presenting options for the reader to
    approve, deny, or comment on), use a numbered list. Under `## Status` / `## Risks` / etc., use plain bullets and
    skip emoji — the section header carries the topic. When bullets stand alone (chat, IM, status-quickie with no
    sections), prefix each line with the topic and one matching emoji — pick by content, not decoration. Cap at seven
    bullets per output; switch to sections if more is needed. Skip emoji in formal reports regardless.

## Length

- BLUF paragraph: 2-4 sentences, ~50-100 words.
- Total output: 150-400 words typical, 600 max.
- If you can't fit it in 400 words, the input probably wants an analysis, not a BLUF — say so.
- Other skills that produce a BLUF use this range unless they state a tighter cap and why.

## What to avoid

- "In summary…", "To summarize…", "Overall…" — anti-BLUF.
- Topic sentences that don't contain the answer.
- Three-item lists in the BLUF paragraph (use sections).
- Hedging that softens the answer ("It might be argued that…").
- Restating the source's structure chronologically instead of by importance.
- Mirroring the source's headers if they aren't decision-relevant.

## Example (good)

Input: a 20-message thread about a Friday service migration with five services to cut over.

```markdown
# Acme migration — on track for Friday, payments test still unproven

**BLUF:** Migration ships Friday with four of five services cut over in staging; payments passes the schema check but rollback failed in this morning's dry run, so we're blocked on one re-test before we go. **Hold the cutover for an extra half-day to re-run the rollback test — the dominant risk is silent data drift in `orders_v2`, where three rows already mismatched the legacy table during staging and we don't yet have a reconciler.**

## Status

- Cutover in staging: auth, catalog, search, billing. Payments pending re-test.
- Rollback dry run at 09:00 failed at step 4 (queue drain) — stuck consumer.

## Decisions needed

1. Today EOD: confirm the half-day delay, or override with VP-Eng sign-off.
2. Tomorrow 14:00: re-run the rollback dry run; cut over if it passes.

## Watchlist

- `orders_v2` row drift — 3 mismatches found, 0 reconciled.
- On-call coverage thin Saturday; PagerDuty rotation still has the gap.
```

## Example (bad)

```markdown
# Weekly Summary

This week was a productive week with many things happening. Overall, there was a lot of progress in various areas.

## Work

Some work was done on various projects.

## Training

Training was lighter this week due to holidays.
```

Buries the lead, no specifics, mirrors the source's chronology, adds nothing the reader couldn't have guessed.

---
name: be-delusional
description: >-
  Rewrite a tame task into one aggressive, concrete, verifiable prompt that pushes the same axis by an order of
  magnitude. Names the modest ceiling in the current ask, picks a 10x or 100x leap, a large deletion, a full-surface
  check, or a proof, and locks that target to an invariant and a proof bar. Stops after the rewrite and waits for
  approval. Use when the user says "be delusional", "/be-delusional", "10x this", "100x this", "push this way harder",
  "make this prompt more aggressive", or "order of magnitude version". Not a direction check (use first-principles)
  and not a required minimal patch.
license: MIT
metadata:
  author: frytg
  created-by-agent: fx
  category: productivity
  updated: '2026-11-29'
---

# Be delusional

The output is one rewritten prompt. It demands an order-of-magnitude result on the same problem, with a guardrail
that cannot be traded away and a check that can fail. It is not a plan, not a patch, and not a list of extra features.

A modest ask gets a modest change. "A bit faster" invites a tweak. "One hundred times faster, same results" forces a
different design. Landing partway to that target still beats the modest goal, but only when the guardrail and the
check stay in the prompt.

## When to use

- The user says "be delusional", "10x this", "100x this", "push this harder", or "make this prompt more aggressive".
- The request would accept a small improvement when the real lever is a different design, a large deletion, or a
  sweep of every case.
- The user wants the ask rewritten before any work starts.

## Not for

- Checking whether the current path is still the right one. Use `first-principles`.
- Clarifying an unformed plan. Use `peer-clarify`.
- A routine mechanical edit, or any task where the user already required the smallest conservative patch.
- Adding features or side work. That is scope creep, not a harder target.

## Input

The task is the text after the trigger. If none follows, use the latest request in this conversation. If there is
no task, ask for it in one line and stop.

If the task sits in a codebase, inspect the relevant files, measurements, history, or tests first. The new target
must cite a real baseline. If you cannot find one, say what is missing and stop. Do not invent a number.

## Rules

- Push one axis: speed, size, cost, reliability, coverage, or rigor. Do not add a second product goal.
- Pair the extreme target with one invariant that stays true. Without that guardrail the push can "win" by dropping
  behavior.
- Make the target falsifiable. Ban "world-class", "dramatically better", and "cleaner". Use a number, a fraction,
  or a universal scope such as every past bug, every endpoint, or zero remaining.
- If the full target is impossible, the prompt must demand evidence of the real ceiling. A faked win is a failure.

## Workflow

1. **Name the modest ceiling.** State the small outcome the current request would accept, and the local tweak it
   would invite. One or two sentences.
2. **Pick the lever.** Choose the sharpest mode. Combine two only when the second one serves the first.
   - **Leap.** Move a measured metric (latency, throughput, memory, cost, build time, bundle size, token use) to
     10x or 100x past what tuning can reach.
   - **Subtraction.** Remove at least half the code, config, dependencies, or steps, and keep every required
     behavior.
   - **Systematize.** Stop fixing one case. Turn the whole surface into a permanent automated check.
   - **Prove.** Extract the implicit invariants and formally check them, fuzz them, or return a concrete
     counterexample.
3. **Name the invariant.** State what must stay true so the push cannot drop edge cases, break callers, or skip
   the hard part.
4. **Name the proof bar.** State the measurement, suite, diff stat, or search that decides success. Also state
   the real ceiling: if a physical, algorithmic, or architectural wall blocks the full target, what evidence
   shows that wall.
5. **Rewrite and stop.** Put the upgraded prompt in one fenced block. Then one line offering to run it. Do not
   start the work unless the user says yes.

If step 2 has no measurable axis and no universal surface, say so and stop. Do not invent a flashy target.

## Rewrite

The block is the prompt the user can hand to an agent. Write it in the user's voice: short, direct, imperative.
It must contain the order-of-magnitude target, the baseline, the invariant, and the proof bar, including what to
show if the full target is impossible.

Shape, using stand-in names:

```text
Make the Acme invoice export 100x faster than the current p95 of 4.2s on the fixture set in bench/export.
Keep every field and every error the suite already asserts. Prove it with that bench.
If 100x is impossible, show the measurement that pins the real ceiling and stop there.
```

## Checklist

- The ceiling, lever, invariant, and proof bar are each concrete.
- The prompt stays on the original axis.
- No new features were added.
- Work has not started.

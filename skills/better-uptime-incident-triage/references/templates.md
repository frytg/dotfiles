# Templates

Output formats for the `better-uptime-incident-triage` skill. The rules for what each field must hold live in
`SKILL.md`; these are the shapes to fill in.

## Comment

Markdown rendered by Better Stack's comment view. Plain text is also fine; use markdown when structure helps.

```markdown
## Triage — {severity} ({confidence} confidence)

**Started:** {started_at_iso} ({age_minutes}m ago)
**Monitor:** {monitor_name} ({monitor_kind}, regions: {regions})
**Cause (reported):** {cause_or_response_excerpt}
**Suspected cause:** {category} — {one-line evidence}
**Blast radius:** {regions} · {user_impact} · {scope}

{summary_paragraph}

---

_Suggested next step: {next_step} • Triage by pi skill `better-uptime-incident-triage` at {iso_timestamp}_
```

The footer line is the audit trail. Keep it. When the rubric changes, the footer is what makes old comments traceable.

## Memory entry

One plain-text record per triage, appended to `MEMORIES.md`. The values below are synthetic.

```text
2025-03-09T17:38:00Z — incident 23, monitor 2
Severity: P2
Cause: app (medium confidence)
Blast radius: US and EU customers hitting / see 404; isolated
Summary: GET / returns 404 from us-east-1 for the last 4 minutes.
  Stock 404 from the app, not the LB, so likely a recent deploy.
  Suggested next step: check the homepage deploy in the last 30 minutes.
Evidence: 1 prior incident in 7 days; 24h availability 99.98%;
  p95 response time 412 ms
Comment: drafted (no write tool available)
Open questions: none
```

## INCIDENTS.md section

One Markdown section per incident, keyed by id. The values below match the synthetic incident in
[example.md](example.md).

```markdown
## Incident 451 — api.orders.write (2026-05-12)

Started: 2026-05-12T08:14:22Z
Status at triage: Started
Monitor: 88 (api.orders.write, http, regions us/eu)
Severity: P2
Cause: capacity (medium confidence)
Blast radius: EU customers hitting POST /orders; orders placement
degraded; isolated on this monitor, trending toward widespread
Summary: POST /orders returns 500 from eu-west-1 after a 90-minute
latency climb (p95 220ms -> 1.4s). Likely capacity saturation, not
a deploy - no recent ship to orders. Suggested next step: check
orders pool saturation and connection counts to the upstream auth
service before the EU region also tips over.
Evidence: 30d 99.97%, 7d 99.81%, 24h 98.4% (degrading);
p95 220ms -> 1.4s over 90 minutes;
4 prior incidents on monitor 88 in 7 days, all infra, all resolved
by LB rule change.
Comment: drafted (no write tool available)
Open questions: see MEMORIES.md

## Timeline

- 2026-05-12T08:14:22Z incident created
- 2026-05-12T08:38:00Z triage completed by pi

## Feedback

(none yet)
```

The `## Feedback` subsection is the part that grows over time. When the user comes back and corrects the assessment,
append a dated bullet here. When a postmortem is added, add a `## Postmortem` subsection with the user's notes. The
section is meant to be a long-lived record of one incident; `MEMORIES.md` is the index that points at it.

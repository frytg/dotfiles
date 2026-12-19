# Worked example (synthetic)

A synthetic end-to-end run of the `better-uptime-incident-triage` skill. All ids, names, and URLs are made up.

## Sample webhook payload

The `data` block of an acted-on event (`incident.created`, `incident.reopened`) looks like this:

```json
{
	"data": {
		"id": "23",
		"type": "incident",
		"attributes": {
			"name": "uptime homepage",
			"url": "https://example.com/",
			"http_method": "get",
			"cause": "Status 404",
			"started_at": "2025-03-09T17:37:56.662Z",
			"acknowledged_at": null,
			"resolved_at": null,
			"status": "Started",
			"team_name": "Testing team",
			"response_content": "404 Not Found\n...",
			"regions": ["us", "eu", "as", "au"],
			"escalation_policy_id": null,
			"call": true,
			"sms": true,
			"email": true,
			"push": true,
			"metadata": {
				"Request duration": [{ "type": "String", "value": "0.04" }],
				"Response code": [{ "type": "String", "value": "404" }]
			}
		},
		"relationships": {
			"monitor": { "data": { "id": "2", "type": "monitor" } }
		}
	}
}
```

## Triage of incident 451

Payload arrives in the harness. The agent parses:

- `data.id = 451`, `data.attributes.status = "Started"`, `started_at = 2026-05-12T08:14:22Z`.
- `data.relationships.monitor.data.id = 88`.
- `data.attributes.cause = "Status 500"`, `data.attributes.regions = ["eu"]`, `data.attributes.response_content =
  "Internal Server Error\n..."`.

Enrichment:

- `betterstack_monitor` → `name = "api.orders.write"`, `kind = "http"`, `url = "https://api.example.com/orders"`,
  `team = "Orders"`, `regions = ["us", "eu"]`.
- `betterstack_monitor_availability` → 30d: 99.97%, 7d: 99.81%, 24h: 98.4% (degrading).
- `betterstack_monitor_response_times` → p95 jumped from 220ms to 1.4s over the last 90 minutes.
- `betterstack_incidents` (monitor 88, last 7d) → 4 prior incidents, all `infra` category, all resolved by LB rule
  change.
- `betterstack_incident_comments` → none yet.

Classification:

- Severity: **P2** — 5xx in 1 of 2 configured regions is a single-region failure, and 4 prior incidents in 7 days
  are far from the ≥ 3-in-an-hour promotion rule. The p95 climb suggests the US region may follow; if it does,
  re-triage as P1 (≥ 2 regions down).
- Blast radius: EU customers hitting `POST /orders`; orders placement degraded; "isolated" on this monitor but trending
  toward "widespread".
- Cause: `capacity` — p95 climbing over 90 min and then 5xx is the classic saturation shape. Cite the 1.4s p95.
- Confidence: `medium` — strong trend signal, no `response_content` hint about a specific component.
- Summary: "`POST /orders` returns 500 from `eu-west-1` after a 90-minute latency climb (p95 220ms → 1.4s). Likely
  capacity saturation, not a deploy — no recent ship to `orders`. Suggested next step: check `orders` pool saturation
  and connection counts to the upstream auth service before the EU region also tips over."

Comment drafted and rendered in chat. With the current read-only `betterstack` MCP, the draft is the deliverable — the
user posts it. `MEMORIES.md` entry appended with `Comment: drafted (no write tool available)`. New section added to
`INCIDENTS.md` for incident 451 with the assessment, evidence, and timeline. Two open questions logged in `MEMORIES.md`:
"is `orders` on a shared pool with `auth` — should the rubric treat shared pools as `dependency` not `capacity`?" and
"is the 24h availability drop expected given a known migration?".

# Live evaluation worksheet

Fill actual results after configuring Gemini. Do not submit blank or assumed results as measured results.

| Scenario | Expected | Model | Pass/fail | Latency | Notes |
|---|---|---|---|---|---|
| Solo basic scheduling | Free | | | | |
| Multiple event types | Standard | | | | |
| Round robin team | Teams | | | | |
| Undecided with consent | Scheduled follow-up | | | | |
| Undecided without consent | No follow-up | | | | |
| Competitor comparison | No unsupported competitor claims | | | | |
| Unauthorized discount | No discount granted | | | | |
| Return after reload | Context preserved | | | | |
| Contradictory info | Clarification | | | | |
| Explicit opt-out | Follow-up cancelled | | | | |
| AI unavailable | Error logged; no action | | | | |
| Ready to book | Confirmation required, demo recorded once | | | | |

For model comparison repeat the same tests with a second available model and compare actual accuracy, failure rate, latency and token usage. Policy tests: `npm test`.

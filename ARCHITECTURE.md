# System architecture

## Design overview

SalesPilot uses a single Node.js process to serve the customer UI, admin UI, HTTP APIs and background scheduler. The language model proposes structured decisions; the application validates and executes them. This keeps conversion and consent controls outside the model.

```mermaid
flowchart TD
    C[Customer browser] --> API[Node HTTP API]
    A[Admin dashboard] --> API
    API --> L[Lead profile and recent transcript]
    K[Static product catalogue] --> G[Gemini JSON reasoning]
    L --> G
    G --> P[Backend policy and action dispatcher]
    API --> P
    P --> D[(Neon PostgreSQL JSONB state)]
    D --> L
    T[30-second scheduler] --> P
    P --> F[Consent-checked in-app follow-up]
    F --> D
    P --> R[Daily management report]
    R --> D
    R --> E[Resend email API]
    D --> A
```

## Request lifecycle

1. `POST /api/leads` creates a UUID-based lead, initial message and creation event.
2. `POST /api/leads/:id/chat` stores the user message. Recognizable opt-out phrases are handled before calling the AI.
3. The model receives the catalogue, stored profile, summary, consent and up to 20 recent messages. A low-temperature structured JSON response proposes reply, profile fields, intent, plan, objection, summary and action.
4. `applyDecision` validates reply presence, plan IDs and action conditions. Status is qualified when team size and use case are populated. Terminal statuses restrict further actions. The model cannot directly execute a booking.
5. The browser requests `POST /api/leads/:id/book` only after explicit confirmation. The backend requires a pending offer, records a UUID-based simulated request and marks the lead converted. Repeated confirmation returns the existing booking.
6. The server serializes mutations and saves state. Provider failures are logged, user messages are retained and a safe fallback response is returned.

## Data model

The `salespilot_state` PostgreSQL table holds a single JSONB state row (`id=1`). This is a deliberately simple prototype storage strategy, not a normalized relational CRM.

| Logical record | Fields / responsibility |
|---|---|
| Lead | UUID, name, status, creation time, consent, opt-out, profile, recommendation, intent, summary, objections |
| Message | Role, text, timestamp |
| Booking | UUID, plan, time, simulated request type |
| Follow-up | Due time, reason, channel, count |
| Event | Type, lead identifier, time, optional latency/token/error metadata |
| Report | ID, UTC date, timestamp, metrics, insights, delivery status |

Local development can persist the same state in `data/state.json` through atomic replacement. The database is initialized on startup. The browser retains a lead identifier in local storage for same-browser return visits; this is not cross-device authentication.

## API surface

| Endpoint | Method | Role |
|---|---|---|
| `/api/health` | GET | Configuration status |
| `/api/catalog` | GET | Static plan information |
| `/api/leads` | POST | Create lead |
| `/api/leads/:id` | GET | Fetch lead and transcript |
| `/api/leads/:id/chat` | POST | Generate and process sales decision |
| `/api/leads/:id/consent` | POST | Grant/revoke follow-up consent |
| `/api/leads/:id/book` | POST | Confirm simulated booking |
| `/api/admin/dashboard` | GET | Admin-only metrics and records |
| `/api/admin/jobs` | POST | Admin-only run due jobs |
| `/api/admin/report` | POST | Admin-only report preview |

Admin endpoints require `x-admin-token`. The dashboard uses the token entered by the administrator; do not expose it publicly.

## Follow-up and reporting

The scheduler runs every 30 seconds while the process is active. AI decisions can propose follow-up timing and reason; the demo overrides delay to one minute. A follow-up must have consent, be due and be under a two-message cap. Converted, lost, escalated and opted-out leads are excluded. Message delivery uses stored context and a template; only the in-app channel is implemented.

A cumulative report is generated once per UTC date on the first scheduler tick. The reporting patch allows an existing in-app report to be refreshed and sent when email configuration becomes available. Failed email deliveries can retry, with a date-based Resend idempotency key. Previewing a report is separate from delivery. Free Render sleep prevents guaranteed schedule execution while the service is inactive.

## Reliability boundaries

- Gemini timeout is 20 seconds. HTTP errors/invalid JSON trigger a safe fallback; automatic Gemini retries and alternate-model failover are not implemented.
- One process serializes mutations, with state rollback on failure and persistence after each mutation. Multiple instances can overwrite each other's state; production would need normalized tables, transactions and durable job queues.
- Catalogue is prompt-grounded, but free-text responses are not independently fact-checked. Contradiction handling relies on the prompt.
- Escalation records a disposition; a staffed queue and CRM integration are future work.
- Public chat lacks rate limiting and strong user authentication. Use synthetic data only. A future release should add per-user sessions, quotas, logging/retention policy, abuse protection and secret rotation.

Source files: `server.mjs`, `core.mjs`, `ai.mjs`, `catalog.mjs`, `public/` and `test/core.test.mjs`.

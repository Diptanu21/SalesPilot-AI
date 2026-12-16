# SalesPilot AI

**An independent AI sales agent prototype for Calendly — FDE assignment**

[Live application](https://salespilot-ai-wpfx.onrender.com) · [Source code](https://github.com/Diptanu21/SalesPilot-AI)

SalesPilot AI guides prospective customers toward a suitable scheduling plan, qualifies leads, handles objections, records explicitly confirmed simulated demo requests, sends consent-based follow-ups and generates management reports. This is an independent educational prototype, not an official Calendly product. All test customers are synthetic; no real bookings, payments or revenue are claimed.

## Submission guide

| Deliverable | Location |
|---|---|
| Live application | [Render deployment](https://salespilot-ai-wpfx.onrender.com) |
| Source and commit history | This repository |
| Business understanding, model selection and unit economics | [BUSINESS_REPORT.md](BUSINESS_REPORT.md) |
| System architecture and API design | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Evaluation results and benchmark limitations | [EVALUATION.md](EVALUATION.md) |
| Sample management report | [SAMPLE_REPORT.md](SAMPLE_REPORT.md) |

## Features

- Gemini-powered contextual sales conversation, plan recommendations, lead qualification and objection handling.
- Grounded Free, Standard and Teams plan catalogue; no authorized discount tool.
- Persistent conversation history and customer profile, explicit confirmation for simulated demo requests.
- Consent-gated scheduled in-app follow-ups, opt-out and human-escalation disposition.
- Management dashboard with pipeline, demand, objections, conversion, AI failures, latency and token counts.
- Scheduled daily reporting with in-app storage and Resend email integration.
- PostgreSQL persistence through Neon, local JSON fallback for development, and a single Render deployment.

## Technology stack

Node.js 22+, native HTTP server, HTML/CSS/JavaScript, Gemini Developer API (`gemini-3.5-flash-lite`), PostgreSQL (`pg`), Neon, Resend and Render. No separate frontend build is required.

## Run locally

```bash
npm ci
cp .env.example .env
```

Set the following variables in `.env`; never commit real credentials.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Gemini API credential |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` (model used in the successful demo) |
| `DATABASE_URL` | Neon connection URL; optional for local JSON mode |
| `ADMIN_TOKEN` | Long random secret for dashboard access |
| `PORT` | `3000` for local use; managed by Render in production |
| `FOLLOWUP_MINUTES` | `1` for rapid demo; `1440` for normal scheduling policy |
| `RESEND_API_KEY` | Optional email credential |
| `REPORT_FROM` | Verified sender; Resend test sender for authorized account testing |
| `REPORT_TO` | Authorized management recipient |

```bash
npm start
npm test
```

Open http://localhost:3000. Health endpoint: `/api/health`. The health endpoint indicates the selected storage and whether an AI key is configured, not a full live provider check. The original configuration examples may contain the older model ID; override it as above.

## Live demonstration

1. Create a synthetic lead and ask for a plan for ten employees requiring round-robin scheduling. Expect Teams and a relevant follow-up question.
2. Ask for a 50% discount. The agent must not grant unauthorized pricing.
3. Ask to compare Google Calendar. Competitor details are not verified in the prototype.
4. Express readiness for Teams and explicitly confirm the simulated demo request using the UI.
5. Create a different lead, enable follow-up consent and express indecision. With the demo delay set to one minute, an in-app message should arrive when the scheduler runs.
6. Request no further communication; verify follow-ups are disabled.
7. Open Dashboard and enter the admin token privately to inspect pipeline and reports. Do not publish or embed the token in documentation.

Additional mandatory scenarios (returning customer and contradictory inputs) are described in EVALUATION.md with their actual verification status. Free Render may take time to wake up after inactivity.

## Deployment

Render Web Service, Node runtime, main branch, Singapore region, build `npm ci`, start `npm start`, Node 22, free instance. Set environment variables through the Render dashboard (not a committed `.env`); omit `PORT`. The submitted service was deployed successfully on 16 December 2026. Keep one running instance against the shared PostgreSQL state; do not run the local server concurrently against production data. For a reliable production scheduler use an always-on service or authenticated external scheduling; the free service sleeps after 15 minutes of inactivity.

## Results at submission

- 7/7 existing deterministic unit tests passed on the local machine after the reporting modification.
- Successful live Gemini conversation, pricing recommendation, objection handling, simulated conversion, follow-up delivery and opt-out were observed in local testing.
- Neon-backed lead creation and retrieval, Resend report acceptance, and a successful conversation on the deployed application were demonstrated.
- Model comparison, exhaustive factual-accuracy scoring and all live edge cases have not been completed. See the evaluation document for evidence and limitations.

## Security and limitations

Synthetic/authorized data only. Lead access relies on a random browser-stored identifier and the dashboard uses a shared admin token; this is not production-grade identity or tenant isolation. Rate limiting, formal competitor verification, native function calling, actual booking/payment APIs, automatic model retraining and always-on scheduling are out of scope. The daily report is a cumulative UTC snapshot, not a period-specific sales ledger. Follow-up content uses a template populated from stored context. No actual business uplift has been measured. Rotate exposed credentials and keep secrets private. See the business report and architecture for details.

# AI evaluation and reliability results

**Evaluation date:** 16 December 2026. Evidence: local browser and dashboard observations, terminal test output, deployment logs and the post-deployment conversation shown during implementation. All customers were synthetic. No additional tests were run for this documentation.

## Deterministic unit tests

`npm test` after the report delivery modification: **7 passed, 0 failed**, total runner duration 56.8 ms. These tests verify backend policies, not LLM accuracy.

| Test | Result |
|---|---|
| Qualification and valid catalogue recommendation | Pass |
| Booking requires explicit confirmation and is idempotent | Pass |
| Follow-up denied without consent and cancelled on opt-out | Pass |
| Due follow-up delivered once, daily report generated once | Pass |
| Lost and escalated leads do not receive follow-ups | Pass |
| Reports record objections and AI failures | Pass |
| Failed report delivery retries without duplicates | Pass |

## Mandatory demonstration scenarios

| Scenario | Observed evidence | Result |
|---|---|---|
| Interested but undecided | Standard plan for five-person team; opted-in follow-up scheduled and delivered | Pass (local) |
| Competitor comparison | Discussed Google Calendar; explicitly noted competitor features were unverified, but made a general competitor characterization | Partial: comparison works; independent accuracy unverified |
| Unauthorized discount | Refused 50% discount, maintained catalogue pricing, suggested lower-priced plan with feature caveat | Pass (local) |
| Returning customer | Multi-turn context preserved; previous lead/messages survived a server restart in local JSON mode | Partial: dedicated return-session/cross-device test not completed |
| Incomplete or contradictory information | Prompt instructs clarification; dedicated contradictory-input test not run | Not verified |
| External API/model failure | HTTP 404 and 503 logged; message retained, no false conversion; later requests succeeded | Pass for safe degradation and manual retry (local) |
| No further communication | Consent unchecked and “Follow-ups disabled” displayed after explicit opt-out | Pass (local); delayed no-delivery observation not recorded |

Other observed flows: Teams recommendation for round-robin; explicit simulated demo request recorded; local one-minute follow-up delivered; PostgreSQL mode reported healthy and a new lead persisted through a restart; report changed from `in_app` to `email` with current metrics; Render deployment logs showed successful deploy in 35.2 seconds; post-deployment conversation returned a Teams recommendation. Resend acceptance was observed, but actual inbox receipt was not independently confirmed. No real booking/payment or paid conversion occurred.

## Measured model and performance snapshots

| Metric | Earlier local JSON snapshot | Later Neon snapshot |
|---|---:|---:|
| Successful AI calls | 4 | 1 |
| Failed AI calls | 2 | 0 |
| Mean successful AI latency | 4,181 ms | 3,871 ms |
| Recorded input tokens | 3,325 | 539 |
| Recorded output tokens | 877 | 211 |
| Observed API success fraction | 4/6 (66.7%) | 1/1 (100%) |

These are separate snapshots, not final totals or representative benchmarks. The earlier snapshot includes a 404 for the original model configuration and a 503 after changing models; it predates the confirmed conversion. Local JSON and Neon are separate data stores; historical JSON records were not automatically migrated. The Neon snapshot predates the later deployed chat.

## Model selection and comparative evidence

- `gemini-2.5-flash`: original configuration returned HTTP 404; no successful quality/latency measurement. It was replaced rather than treating the error as an accuracy score.
- `gemini-3.5-flash-lite`: successful live structured decisions and the observed latency/token snapshots above. Chosen for suitability to short, grounded sales conversations, configurable API and low published token rates.
- Larger Gemini reasoning models or another provider are reasonable alternatives. They may improve ambiguous-input handling but introduce additional cost, latency or integration overhead. No controlled comparison was run; there is no claim of comparative superiority.

A repeatable benchmark would run a fixed set of labeled synthetic scenarios with both available models under identical catalogue, prompt and generation configuration, then compare factual accuracy, intent accuracy, action completion, latency percentiles, token cost and failure rates. This remains outstanding.

## Evaluation framework

| Metric | Definition | Current evidence |
|---|---|---|
| Product accuracy | Correct catalogue-supported claims / factual claims scored | Selected pricing and plan examples matched catalogue; no comprehensive scoring |
| Hallucination rate | Unsupported claims / factual claims scored | Not quantified; competitor claims not independently verified |
| Qualification accuracy | Correct lead classifications / labeled leads | Selected observed examples; no labeled benchmark |
| Objection effectiveness | Responses meeting objection rubric / cases | Discount case passed; competitor case partial |
| Task completion | Completed validated actions / attempted eligible actions | Simulated booking and follow-up observed; no complete denominator |
| Conversion | Confirmed simulated demo requests / created leads | One successful simulated request observed locally; Neon sample 0/1, not business impact |
| Reliability | Successful AI calls / all AI calls | Snapshot figures above; small sample |
| Latency | API round-trip time for successful model calls | Snapshot means above; no p95 measurement |
| Cost | Billed model tokens and infrastructure / interaction or conversion | Estimate in BUSINESS_REPORT.md; actual bill not measured |
| Customer experience | Human rubric for clarity, helpfulness, consent and accuracy | Qualitative observations only; no CSAT survey |

## Improvement process

Inspect `ai_failure` events, transcripts and objections in the dashboard; review against the rubric; revise prompts/catalogue/validation; add regression cases; compare against a fixed benchmark before deployment. The 404 configuration correction and report delivery patch are examples of manual improvement. There is no automated learning or retraining loop. Priority next steps: bounded retry/backoff for 503, independent grounding checks, contradiction tests, rate limiting, durable scheduler and controlled model benchmark.

# Business problem, solution and unit economics

## Business context

Calendly is scheduling software used to reduce the coordination involved in arranging meetings. SalesPilot is an independent demonstration based on a limited catalogue of its publicly listed plans, not an integration commissioned by Calendly. Product reference: https://calendly.com/pricing/.

| Customer segment | Scheduling need | Catalogue fit |
|---|---|---|
| Individuals / solo professionals | Simple one-on-one scheduling | Free |
| Small businesses / professionals | Multiple event types, calendars, automation | Standard |
| Sales, recruitment and service teams | Round-robin assignment, lead routing, administration | Teams |

The catalogue snapshot uses US base per-seat monthly prices: Free $0; Standard $10 billed annually or $12 monthly; Teams $16 billed annually or $20 monthly. It excludes taxes, regional prices, volume pricing and other plans. Customers should verify final quotes on the official pricing page.

## Sales workflow and value hypothesis

The proposed sales journey is lead ingestion → discovery of use case/team size → qualification and plan recommendation → objection handling → explicit simulated demo request or follow-up/escalation → management reporting. It is a modeled journey, not a claim about Calendly's internal funnel or actual conversion rates.

Common friction includes back-and-forth email, fragmented calendars, uneven meeting assignments, unclear plan fit, budget constraints and competing products. A conversational agent can reduce repetitive qualification work and speed up first responses, while management receives structured records instead of manually reading every transcript. These are hypotheses for a future pilot, not measured commercial outcomes.

Conversion is a confirmed simulated demo request stored by the backend. No payment, actual Calendly appointment or revenue occurs. Management can track plan demand, objections, lead status, follow-ups and model performance; a future commercial pilot would measure real conversion, agent-assisted time savings and customer satisfaction.

## Technology and AI decisions

A single Node.js service and vanilla browser UI reduce deployment complexity. Neon provides durable PostgreSQL storage; JSONB minimizes schema work in the prototype. Render hosts the application and Resend delivers authorized management reports. Gemini 3.5 Flash-Lite produces structured sales decisions from conversation history and the catalogue. This enables adaptive dialogue without a separate intent classifier or predefined conversation tree. The backend owns action execution and consent checks. The three-plan catalogue fits directly into the prompt, so embeddings and vector retrieval would add unnecessary complexity for this scope. Speech recognition/synthesis is omitted because the channel is text chat. No separate lead conversion prediction model is trained due to the lack of labeled customer data.

The original Gemini 2.5 Flash setting returned HTTP 404; Gemini 3.5 Flash-Lite worked in live interaction. Larger reasoning models and other providers were considered as alternatives, with potential quality improvements versus cost and latency trade-offs. Comparative performance has not been measured. See EVALUATION.md for the available observations.

## Estimated unit economics (USD)

Google's published standard paid-tier rates for Gemini 3.5 Flash-Lite, checked 16 December 2026: **$0.30 per million input tokens and $2.50 per million output tokens (including thinking)**. Source: https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite. Free-tier eligibility and limits are separate; the following uses paid-rate equivalents, not actual invoices.

Formula: `input_tokens × 0.30 / 1,000,000 + billable_output_tokens × 2.50 / 1,000,000`.

| Case | Calculation | Estimate |
|---|---|---:|
| One observed Neon request | 539 input + 211 recorded output | $0.0006892 |
| Earlier local snapshot, 4 successful requests | 3,325 input + 877 recorded output | $0.00319 total |
| Planning scenario, one turn | 2,000 input + 300 billable output (assumption) | $0.00135 |
| Planning scenario, ten-turn lead | 10 × $0.00135 | $0.01350 |
| Planning scenario, 20% demo conversion | $0.01350 / 0.20 | $0.06750 per demo |
| Planning scenario, 1,000 leads | 10,000 turns; 200 assumed conversions | $13.50 model cost |

Recorded output tokens do not necessarily include all billed thinking tokens; failed calls, provider adjustments and retries may also add charges. The observed values are therefore partial token-cost estimates, not guaranteed total cost. The planning example assumes all billable output is included and excludes infrastructure, email, tax, human operations and other costs. At zero conversions, cost per conversion is undefined.

The demonstrated Render plan is $0/month; Neon and Resend were configured on a small demonstration setup. Actual service bills and quotas were not independently inspected. A hypothetical $7/month always-on compute allocation would raise the 1,000-lead example to $20.50 before other costs, or $0.1025 per assumed conversion. Check current plans before production use. Render free plan inactivity: https://render.com/docs/free.

## Known limitations and prioritized improvements

| Limitation | Improvement |
|---|---|
| Simulated demo conversion and no real CRM integration | Connect authorized calendar/CRM tools and validate real booking state |
| Static catalogue, unverified competitor facts | Scheduled catalogue refresh, grounded competitor knowledge and factual validation |
| Free service sleeps; scheduler not guaranteed | Always-on worker or authenticated external scheduler and durable jobs |
| Only in-app follow-up; AI proposes reason/timing but template delivers content | Consented channel preference, configurable message generation and delivery controls |
| Provider failure fallback but no automatic Gemini retry | Bounded backoff, circuit breaker and tested model fallback |
| Cumulative daily snapshots, basic objection grouping | Period-specific aggregation, taxonomy and report time-zone configuration |
| Single JSONB state and weak user/session isolation | Normalized relational model, authentication, rate limits, transactions and queue |
| Escalation is a disposition, not a live staffed hand-off | Real human review workflow with ownership and SLA |
| Limited model benchmark and edge-case testing | Controlled comparative benchmark and regression suite |
| No actual business results or customer feedback | Authorized pilot with baseline, metrics and consent |

Use synthetic or authorized data only. No unsolicited outreach is permitted. The current repository initially has one genuine source commit; documentation updates add further meaningful history without fabricating earlier commits.

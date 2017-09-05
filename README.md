# Reliable Webhooks

Outbound webhook delivery for SaaS integrations with **at-least-once** semantics, bounded retries, and protection for subscriber endpoints.

## Problem

Fan-out HTTP callbacks often fail due to network blips, slow clients, or bursts of events. Naive retry loops can overwhelm a recovering endpoint. This service spaces retries with exponential backoff and applies **per-subscriber rate limits** so delivery stays fair under load.

## Goals (2017)

- Durable queue of delivery attempts with visibility timeouts
- PostgreSQL for delivery state and audit trail
- Redis for rate limiting and lightweight coordination
- Optional AWS SNS/SQS for cross-region fan-out
- HMAC signatures so recipients can verify origin

## Non-goals (initial)

- Inbound webhook ingestion from third parties (only outbound from this app)
- Multi-tenant billing or UI dashboards

## Running locally

```bash
npm install
npm run build
npm start
```

Environment variables will be documented as modules land.

## License

MIT

Repository targets Node 8 LTS and TypeScript 2.5 for broad hosting compatibility.

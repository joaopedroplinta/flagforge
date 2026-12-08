# Changelog

All notable changes to FlagForge are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-07

### Added

- **Control Plane (`control-plane/` — Laravel for Go + Inertia v3 + React 19 + Tailwind v4):**
  - Multi-project and multi-environment (`dev`, `staging`, `prod`) workspace management with strict cross-tenant isolation (`404` on foreign resources).
  - Feature flags with kill switch, percentage rollouts, attribute targeting rules, multivariate A/B variations, and 1-click audit diff (`before`/`after`) rollback.
  - Cross-environment flag promotion (`POST /flags/{flag}/promote`) with inline configuration preview, `flag.promoted` audit log, and immediate Redis snapshot sync.
  - Durable progressive rollout workflows (`workflows/progressive_rollout.go`) with automatic abort to `0%` on error-rate threshold breach.
  - Signed HMAC-SHA256 webhooks (`X-FlagForge-Signature: t=<ts>,v1=<hex>`) with encrypted secrets at rest, async `DeliverWebhookJob` delivery, and SSRF-safe HTTPS-only dialer.
  - Operator 2FA using RFC 6238 TOTP, encrypted secrets at rest, 8 single-use SHA-256 recovery codes, and `/mfa-challenge` login flow.
  - Live Rust Engine Playground with authenticated server-side proxy, W3C `traceparent` propagation, `cURL | TypeScript SDK` snippet switcher, `X-Cache-Layer` indicator, and live `429` burst visualizer.
  - 24h traffic distribution donut chart and hourly stacked bar chart in Quotas & Analytics.
  - Full bilingual UI (`pt-BR` default and `en`), Forge Orange visual identity (`#D9480F` + Space Grotesk + IBM Plex Mono), password visibility toggles, and interactive spotlight guided tour (`driver.js`).

- **Evaluation Engine (`eval-engine/` — Laravel for Rust / Tokio + Axum):**
  - Headless high-throughput endpoints: `POST /api/v1/evaluate`, `POST /api/v1/evaluate/batch` (up to 50 flags), `POST /api/v1/telemetry/error`, and `GET /api/v1/health`.
  - L1 in-memory snapshot cache invalidated in real time via Redis Pub/Sub (`flagforge:snapshots:invalidated`) with automatic Redis and PostgreSQL fallback, exposed via `X-Cache-Layer`.
  - Deterministic `SHA-256(flag_key:user_id)` bucketing and multivariate evaluation.
  - Single-script atomic Redis Lua enforcement for per-minute RPM and monthly plan quotas with zero race conditions under burst load.
  - Asynchronous `RecordTelemetry` queue worker persisting hits, `429` blocks, and client errors to `evaluation_metrics`.

- **Official SDK (`sdks/js/` — `@flagforge/sdk`):**
  - Zero-dependency ESM JavaScript/TypeScript client with full `.d.ts` typings, `evaluate`, `evaluateBatch`, `reportError`, `traceparent` support, and `node:test` unit suite.

- **Deployment, Security & Open Source Governance:**
  - Production multi-stage Dockerfiles and `fly.toml` manifests for Fly.io (`gru`) + Neon PostgreSQL + Upstash Redis ([docs/DEPLOY_FLY.md](docs/DEPLOY_FLY.md)).
  - MIT License, Contributor Covenant Code of Conduct, Contributing Guide, Security Policy, GitHub Issue/PR templates, Dependabot config, and SHA-pinned GitHub Actions CI.

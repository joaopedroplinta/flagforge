# FlagForge

**English** · [Português](README.pt-BR.md)

A **Feature Flags, Progressive Rollout and Per-Plan Quota** platform built on a **Control Plane vs Data Plane** architecture, using the official **Laravel for Go** and **Laravel for Rust** releases in the same product.

**Live demo:** [dashboard](https://flagforge-control-plane.fly.dev) · [evaluation engine](https://flagforge-eval-engine.fly.dev/api/v1/health) (Fly.io, `gru` region; the first request may take a few seconds while the machine wakes up).

## The Problem

Product teams in B2B SaaS need to turn features on and off without a deploy (kill switch), release them gradually by percentage or segment (canary rollout), run A/B tests that stay consistent per user and enforce usage limits (per-minute rate limit and monthly quota per plan), all without putting database latency on the critical path of client applications.

## Interface

### Landing Page and Interactive Engine Simulator

![FlagForge landing page and simulator](docs/screenshots/01-landing.png)

### Feature Flags, Rollout and Environment Promotion Dashboard

![FlagForge feature flags dashboard](docs/screenshots/02-dashboard-flags.png)

### Live Rust Engine (L1 Cache, Latency and Atomic Redis Lua Burst)

![FlagForge Live Rust Engine playground](docs/screenshots/03-live-playground.png)

## Architecture (Control Plane vs Data Plane)

```mermaid
flowchart LR
    Operator["Operator / Browser"] -->|"Inertia + React"| Go["Control Plane (Laravel Go :8000)"]
    Go -->|"Transactional writes + Audit Log + Workflows"| PG[("PostgreSQL 17")]
    Go -->|"JSON snapshot + Pub/Sub invalidation"| Redis[("Redis 7")]
    Go -->|"HMAC-SHA256 webhooks (SSRF-safe)"| Webhook["External endpoints (HTTPS)"]
    Client["Client app / @flagforge/sdk / k6"] -->|"POST /api/v1/evaluate + X-API-Key + traceparent"| Rust["Evaluation Engine (Laravel Rust :8001)"]
    Rust -->|"0. In-memory L1 cache (invalidated via Pub/Sub)"| Rust
    Rust -->|"1. Snapshot < 1ms + 2. Atomic Lua RPM/Quota"| Redis
    Rust -->|"Fallback on cache miss"| PG
    Rust -->|"Async RecordTelemetry job"| Queue[("Queue Worker (Rust)")]
    Queue -->|"Upsert evaluation_metrics"| PG
    Go -->|"Durable Workflow checks error rate"| PG
```

### Why split between Laravel Go and Laravel Rust

- **Control Plane (`control-plane/`, Laravel for Go + Inertia v3 + React + Tailwind v4):**
  - Session authentication with multi-key rate limiting (per account+IP, per IP and global), **TOTP 2FA (RFC 6238)** with 8 single-use recovery codes and a `/mfa-challenge` flow, session rotation and Inertia `EncryptHistory`.
  - Multi-project and multi-environment management (`prod`, `staging`, `dev`) with per-owner isolation (cross-tenant attempts return `404`) and **flag promotion between environments** (`dev -> staging -> prod`) with a configuration preview, a `flag.promoted` log entry and instant Redis sync.
  - API keys generated with a CSPRNG (`crypto/rand`, 256 bits). Only the SHA-256 hash is stored in PostgreSQL, and the raw key is shown once via Inertia flash.
  - **Signed webhooks (`HMAC-SHA256`):** async queue delivery (`DeliverWebhookJob`) with an `X-FlagForge-Signature: t=<ts>,v1=<hex>` header, secret encrypted at rest (`crypt.EncryptString`) and SSRF protection (HTTPS only, rejection of internal hosts and of non-canonical numeric IP notation such as `2130706433` or `0x7f.1`, private/loopback/link-local/CGNAT blocking in the dialer and no redirects).
  - **Audit log with `before`/`after` diff and one-click rollback, with confirmation** (restores the flag's previous state and republishes the snapshot to Redis).
  - **Durable Workflows (`workflows/progressive_rollout.go`):** advance the percentage rollout in steps (e.g. `10% -> 25% -> 50% -> 100%`), sleep between steps without blocking goroutines (`run.Sleep`) and **abort back to 0% automatically** if the error rate reported in `evaluation_metrics` exceeds the configured threshold.
  - **Bilingual UI (PT-BR / EN) + guided tour:** the whole app in Portuguese (default) and English with an instant language switch on every screen (validation messages, toasts and audit events from the server are translated too, and the starter workspace is created in the language chosen at sign-up), KPIs refreshed automatically every 10s, an interactive spotlight tour (`driver.js`), an SVG ring chart plus a **24h stacked bar chart (hourly)** in Quotas, and a burst/latency visualizer with `cURL | TypeScript SDK` snippets in the playground.
  - **Live Playground + W3C Trace Context:** an authenticated proxy that checks the current operator owns the API key, propagates or generates the `traceparent` header (OpenTelemetry) and fires single evaluations and bursts at the Rust engine, showing `X-Cache-Layer` (`l1`, `redis`, `postgres`), latency, the deterministic bucket and live `429 Too Many Requests`.

- **Data Plane / Evaluation Engine (`eval-engine/`, Laravel for Rust / Tokio + Axum):**
  - Endpoints `POST /api/v1/evaluate`, `POST /api/v1/evaluate/batch` (up to 50 flags per call), `POST /api/v1/telemetry/error` and `GET /api/v1/health`.
  - **In-memory L1 cache + Redis Pub/Sub invalidation:** keeps `Arc<EnvironmentSnapshot>` in a `RwLock<HashMap>` (30s safety TTL), invalidated in real time through the `flagforge:snapshots:invalidated` channel, with automatic fallback to Redis and PostgreSQL. The serving layer is exposed in the `X-Cache-Layer` header and the `cache_layer` JSON field.
  - **Fully deterministic evaluation (`SHA-256(flag_key:user_id)`):** the same user always lands in the same percentage bucket and the same multivariate A/B variation, with no local state.
  - **Atomic rate limit (RPM) + monthly quota in a single Redis Lua script:** no race conditions under concurrent bursts. Responses carry `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-Quota-Limit`, `X-Quota-Used`, `X-Snapshot-Version`, `X-Cache-Layer` and `Retry-After` (`429`, with the seconds left until the 1-minute window rolls over).
  - **Async telemetry via queues (`jobs/record_telemetry.rs`):** records hits, blocks (`429`) and reported errors in `evaluation_metrics` outside the HTTP request's critical path.

- **Official SDK (`sdks/js/`, `@flagforge/sdk`):**
  - Zero-dependency JavaScript/TypeScript client (ESM + `.d.ts` declarations) with `evaluate`, `evaluateBatch`, `reportError`, optional `traceparent` propagation and unit tests in `node:test`.

## Monorepo Layout

```text
flagforge/
├── control-plane/      # Laravel for Go + Inertia React/TypeScript (:8000)
├── eval-engine/        # Laravel for Rust / Tokio + Axum (:8001)
├── sdks/js/            # Official @flagforge/sdk (zero-dependency JS/TS)
├── benchmarks/         # k6 and Node.js load and atomicity scripts
├── docker-compose.yml  # PostgreSQL 17 + Redis 7 (bound to 127.0.0.1, hardened)
├── Makefile            # Shortcuts for infra, dev, tests, build and benchmarks
└── .env.example        # Docker Compose environment variables
```

Each service has its own README: [Control Plane](control-plane/README.md) · [Evaluation Engine](eval-engine/README.md).

## Requirements

- Go `1.27+`
- Rust `1.99+` (tested with `1.100.1`)
- Unified Laravel CLI (`curl -fsSL https://laravel.com/install.sh | sh`)
- Node.js `22+`
- Docker + Docker Compose

## Running Locally

1. **Start PostgreSQL and Redis:**
   ```bash
   cp .env.example .env
   # Set POSTGRES_PASSWORD and REDIS_PASSWORD in .env
   make up
   ```

2. **Configure each service's `.env`** (`control-plane/.env` and `eval-engine/.env`) with `DATABASE_URL` and `REDIS_URL` pointing at the local Docker services, then run migrations and seed:
   ```bash
   make migrate
   make seed
   ```
   `make seed` creates the demo user (`demo@flagforge.dev`) and a starter project (`Acme SaaS`) with 3 flags (`ai-checkout`, `pricing-experiment`, `legacy-export-v1`). It writes the generated password and the local API keys to `control-plane/storage/app/demo-credentials.txt` (mode `0600`, gitignored) and prints only masked prefixes in the terminal.

3. **Run both services in separate terminals:**
   ```bash
   # Terminal 1: Control Plane (Laravel Go + Vite + queue/workflow worker on :8000)
   make dev-go

   # Terminal 2: Evaluation Engine (Laravel Rust + telemetry worker on :8001)
   make dev-rust
   ```

4. **Open the dashboard:** go to `http://127.0.0.1:8000`, sign in (or create an account at `/register` to provision a full workspace instantly) and try the flags in the **Live Rust Engine** tab.

## Production Deploy (Fly.io + Neon + Upstash)

The repository ships a multi-stage `Dockerfile` and a `fly.toml` for both services in the `gru` region (São Paulo). The Control Plane calls the engine over HTTPS (`https://flagforge-eval-engine.fly.dev`), which wakes the machine up when auto-stop has shut it down.

Follow the full guide in [docs/DEPLOY_FLY.md](docs/DEPLOY_FLY.md).

## Automated Tests

```bash
make test
```

Runs, in order:
- **Control Plane (Go):** `go vet`, HTTP feature tests (auth, login throttling, flag CRUD/toggle/rollback, cross-tenant 404 isolation, API key rotation with snapshot invalidation) and **Durable Workflow** tests with time travel (`workflowtest.Start` + `client.Travel`, covering a full advance and the error-rate auto-abort), plus `tsc --noEmit` and `vp build`.
- **Evaluation Engine (Rust):** `cargo clippy --all-targets -- -D warnings` and HTTP integration tests covering API key authentication, segmentation rules, kill switch, deterministic A/B bucketing, rate limit/quota enforcement (`429`), batch evaluation and `RecordTelemetry` job persistence.

## Benchmarks and Concurrency Proof

With `eval-engine` running on `:8001` and the `prod` environment API key:

```bash
# Node.js runner (throughput + atomicity proof: 35 parallel requests against a 20 RPM limit)
make bench API_KEY=ff_prod_your_key_here

# Or with k6
API_KEY=ff_prod_your_key_here k6 run benchmarks/evaluate.js
```

### Local Results

Measured on Ubuntu 26.04 x86_64 with local Docker (PostgreSQL 17 + Redis 7), running the **Laravel Rust** release binary (`eval-engine`) under 32 concurrent Node.js workers (`benchmarks/run.mjs`). Each request reads the snapshot from Redis, runs the atomic RPM/monthly quota Lua script and enqueues the `RecordTelemetry` job:

| Metric | Measured value |
| --- | --- |
| Throughput (`POST /api/v1/evaluate`, 1,000 reqs, 32 concurrent) | **2,581 req/s** (`0.39s` total, 100% HTTP `200`) |
| Latency p50 / p95 / p99 | **11.08 ms** / **22.00 ms** / **44.68 ms** |
| Parallel atomicity burst (35 simultaneous reqs, 20 RPM limit) | **20 `200 OK` / 15 `429`** (no race condition) |
| Telemetry upsert in the Rust worker (`RecordTelemetry`) | **~1.3 ms / job** |
| Compiled binary (Go Control Plane vs Rust Eval Engine release) | **37 MB** (`1.7s` build) vs **74 MB** (`~1.5s` incremental) |
| Observed RSS memory | **30.8 MB** (Go) / **69.9 MB** (Rust under load) |

## Security Decisions

- API keys generated with a CSPRNG (`crypto/rand`, 256 bits) and stored only as SHA-256 hashes. Local seed credentials are written to a `0600` file outside git.
- Multi-tenant isolation in the Control Plane, including the `/playground/evaluate` proxy (it checks that the API key's SHA-256 hash belongs to one of the authenticated operator's environments, returns `404` otherwise and never leaks internal URLs in `502` errors).
- Minimal surface on both planes: no `GET /api/version` endpoint, no open starter broadcast channels, and a strictly headless `eval-engine` (no web routes, session or Inertia).
- Brute-force protection on credential endpoints with multi-key rate limiting (login, sign-up and invalid API key), a password policy of at least 8 characters with uppercase, lowercase, number and symbol (live checklist at sign-up), screening of common and email-derived passwords, and an explicit `TRUSTED_PROXIES` boundary in Go and Rust (`*` is not accepted).
- Security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` and `HSTS` over HTTPS), `.env.example` templates with `APP_DEBUG=false` and `SESSION_ENCRYPT=true`, `statement_timeout=5000ms` and a provisioning script for a least-privilege `flagforge_app` PostgreSQL role.
- Explicit CORS allowlist via `CORS_ALLOWED_ORIGINS` in the Evaluation Engine. The playground proxy only uses the server-side `EVAL_ENGINE_URL` (no SSRF, no redirects followed).
- Docker images pinned by SHA-256 digest, running as non-root (`70:70` and `999:999`), `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true`, bound to `127.0.0.1`, and GitHub Actions pinned to full 40-character SHAs.

## Contributing

Contributions are welcome. Before opening a pull request, please read:

- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)

## License

Distributed under the **MIT** license. See [LICENSE](LICENSE) for details.

# FlagForge — Evaluation Engine

**English** · [Português](README.pt-BR.md)

FlagForge's data plane, built with **Laravel for Rust** (Tokio + Axum). It answers flag evaluations from client applications. It reads the snapshot published by the [Control Plane](../control-plane/README.md), enforces rate limit and monthly quota atomically, and records telemetry off the critical path. It is strictly headless: no web routes, session or Inertia.

Architecture overview, security decisions and benchmarks: [main README](../README.md).

## API

Authenticate with the environment's API key, in the `X-API-Key` header or as `Authorization: Bearer <key>`.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/v1/evaluate` | Evaluate one flag for a user |
| `POST` | `/api/v1/evaluate/batch` | Evaluate up to 50 flags in one call |
| `POST` | `/api/v1/telemetry/error` | Report an error for rollout auto-abort |
| `GET` | `/api/v1/health` | Health check |

```bash
curl -X POST http://127.0.0.1:8001/api/v1/evaluate \
  -H "X-API-Key: ff_prod_..." \
  -H "Content-Type: application/json" \
  -d '{"flag_key":"ai-checkout","user_id":"u-42","tenant_id":"acme","plan":"pro"}'
```

Responses carry `X-Cache-Layer` (`l1`, `redis` or `postgres`), `X-Snapshot-Version`, `X-RateLimit-*` and `X-Quota-*`. When a limit is hit, the response is `429` with `Retry-After`.

## How It Works

1. **L1 cache** in memory, invalidated in real time via Redis Pub/Sub (`flagforge:snapshots:invalidated`), with fallback to Redis and PostgreSQL.
2. **Deterministic evaluation** by `SHA-256(flag_key:user_id)`: the same user always lands in the same bucket and the same variation.
3. **Per-minute rate limit and monthly quota** checked and incremented in a single Lua script (`src/engine/quota.rs`), with no race conditions.
4. **Telemetry** recorded by the `RecordTelemetry` job in a separate queue worker.

## Development

Prerequisites and local infrastructure (PostgreSQL + Redis) are in the [main README](../README.md#running-locally).

```bash
cp .env.example .env   # set DATABASE_URL, REDIS_URL and CORS_ALLOWED_ORIGINS
npm ci
# the schema is created by the Control Plane (make migrate at the repo root)
npm run dev            # API on http://127.0.0.1:8001 + telemetry worker
```

## Checks

```bash
cargo clippy --all-targets -- -D warnings
cargo test
```

## Configuration

Variables are documented in `.env.example`. The main ones:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL (snapshot fallback and telemetry) |
| `DB_STATEMENT_TIMEOUT_MS` | Query timeout |
| `REDIS_URL` | Snapshots, Pub/Sub, rate limit and quota |
| `CORS_ALLOWED_ORIGINS` | Explicit origin allowlist |
| `TRUSTED_PROXIES` | Trusted proxy CIDRs |

## Deploy

`Dockerfile` and `fly.toml` are ready for Fly.io. Step-by-step guide in [docs/DEPLOY_FLY.md](../docs/DEPLOY_FLY.md).

## Security

Do not open a public issue for vulnerabilities. Follow the [security policy](../SECURITY.md).

## License

MIT. See [LICENSE](../LICENSE). The application skeleton comes from Laravel for Rust, also MIT ([LICENSE.md](LICENSE.md)).

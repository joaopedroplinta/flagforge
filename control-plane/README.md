# FlagForge — Control Plane

**English** · [Português](README.pt-BR.md)

FlagForge's operations dashboard, built with **Laravel for Go** + Inertia v3 + React 19 + TypeScript + Tailwind v4. It owns every write: accounts, projects, environments, flags, API keys, rollouts, webhooks and the audit log. It also publishes each environment's snapshot to Redis for the [Evaluation Engine](../eval-engine/README.md).

Architecture overview, security decisions and benchmarks: [main README](../README.md).

## Responsibilities

- Session authentication, TOTP 2FA with recovery codes, and login and sign-up rate limiting.
- CRUD for projects, environments (`prod`, `staging`, `dev`) and feature flags, with per-owner isolation (`404` for another tenant's resources).
- Flag promotion between environments, an audit log with `before`/`after` diff, and rollback.
- Progressive rollout with Durable Workflows (`workflows/progressive_rollout.go`) and error-rate auto-abort.
- API keys generated with `crypto/rand` and stored only as SHA-256 hashes.
- HMAC-SHA256 signed webhooks, delivered through the queue and protected against SSRF.
- Playground with an authenticated proxy to the Evaluation Engine.

## Layout

| Folder | Contents |
| --- | --- |
| `routes/` | Web routes |
| `handlers/` | HTTP controllers |
| `actions/` | Business logic (snapshots, webhooks, workspace seeding) |
| `models/` | ORM models |
| `jobs/`, `workflows/` | Queue jobs and Durable Workflows |
| `database/` | Migrations and seeders |
| `resources/js/` | Inertia + React frontend (pages, components, PT-BR/EN i18n) |
| `tests/feature/` | HTTP and workflow tests |

## Development

Prerequisites and local infrastructure (PostgreSQL + Redis) are in the [main README](../README.md#running-locally).

```bash
cp .env.example .env   # set DATABASE_URL, REDIS_URL and EVAL_ENGINE_URL
npm ci
laravel migrate        # the schema is shared with the Evaluation Engine
npm run dev            # Go server + queue worker + Vite on http://127.0.0.1:8000
```

## Checks

```bash
go vet ./...
go test ./...
npm run types:check
npm run build
```

## Configuration

Variables are documented in `.env.example`. The main ones:

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Public dashboard URL (also sets the accepted host) |
| `DATABASE_URL` | PostgreSQL |
| `REDIS_URL` | Snapshots, invalidation Pub/Sub and cache |
| `EVAL_ENGINE_URL` | Evaluation Engine URL used by the playground |
| `TRUSTED_PROXIES` | Trusted proxy CIDRs (required behind the Fly Proxy) |

## Deploy

`Dockerfile` and `fly.toml` are ready for Fly.io. Step-by-step guide in [docs/DEPLOY_FLY.md](../docs/DEPLOY_FLY.md).

## Security

Do not open a public issue for vulnerabilities. Follow the [security policy](../SECURITY.md).

## License

MIT. See [LICENSE](../LICENSE). The application skeleton comes from Laravel for Go, also MIT ([LICENSE.md](LICENSE.md)).

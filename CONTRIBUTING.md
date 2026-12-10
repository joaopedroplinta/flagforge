# Contributing to FlagForge

**English** · [Português](CONTRIBUTING.pt-BR.md)

Thank you for your interest in contributing to FlagForge. This document explains how the monorepo is organized, how to run checks locally, and how to submit pull requests.

By participating in this project, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Monorepo Layout

- `control-plane/` — Laravel for Go + Inertia v3 + React 19 + TypeScript + Tailwind v4 (`:8000`)
- `eval-engine/` — Laravel for Rust (Tokio + Axum) + Redis Lua + async telemetry worker (`:8001`)
- `sdks/js/` — Zero-dependency official JavaScript/TypeScript SDK (`@flagforge/sdk`)
- `benchmarks/` — Load and atomicity verification scripts (`k6` and Node.js)

## Prerequisites

- Go `1.27+`
- Rust `1.99+` (with `rustfmt` and `clippy`)
- Node.js `22+`
- Docker and Docker Compose
- Laravel unified CLI (`curl -fsSL https://laravel.com/install.sh | sh`)

## Local Development Setup

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/flagforge.git
   cd flagforge
   ```
2. Start local PostgreSQL 17 and Redis 7:
   ```bash
   cp .env.example .env
   # Set POSTGRES_PASSWORD and REDIS_PASSWORD in .env
   make up
   ```
3. Configure `control-plane/.env` and `eval-engine/.env` from their `.env.example` templates, then run migrations and seed data:
   ```bash
   make migrate
   make seed
   ```
4. Start both services in separate terminals:
   ```bash
   make dev-go
   make dev-rust
   ```

## Branching and Commit Conventions

- Create a focused branch from `main` (for example: `feat/flag-tags`, `fix/l1-cache-invalidation`, `docs/sdk-examples`).
- Use clear, conventional commit messages:
  - `feat: ...` for new features
  - `fix: ...` for bug fixes
  - `refactor: ...` for code restructuring without behavior change
  - `test: ...` for adding or updating tests
  - `docs: ...` for documentation updates
  - `chore: ...` for build, CI, or dependency maintenance

## Code Quality and Testing Requirements

Before opening a pull request, make sure every suite passes cleanly:

```bash
# Control Plane (Go + TypeScript/React)
cd control-plane
go vet ./...
go test ./tests/feature
npm run types:check
npm run build

# Evaluation Engine (Rust)
cd ../eval-engine
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test

# Official JS/TS SDK
cd ../sdks/js
npm test
```

You can also run the combined project suite from the repository root with `make test`.

## Guidelines for Specific Areas

- **Bilingual UI (PT-BR and EN):** Any new user-facing copy in `control-plane/resources/js/` must be added to both `pt-BR` and `en` in `control-plane/resources/js/i18n/translations.ts`. New server-side messages need a translation in `control-plane/resources/js/i18n/serverText.ts`.
- **Bilingual docs:** when you change a document, update its other-language version too (`*.md` and `*.pt-BR.md`).
- **Security Boundaries:**
  - Never commit `.env` files, credentials, or secrets.
  - Keep multi-tenant isolation strict (`404` on foreign resources).
  - Outbound HTTP requests (such as webhooks) must preserve HTTPS-only and SSRF protections.
- **Data Plane Latency:** Changes to `eval-engine` must keep the hot evaluation path free of synchronous database writes and preserve atomic Redis Lua quota/RPM enforcement.

## Submitting a Pull Request

1. Keep pull requests small and focused on a single concern.
2. Fill out the pull request template with context, testing steps, and screenshots for UI changes.
3. Ensure CI checks pass before requesting review.

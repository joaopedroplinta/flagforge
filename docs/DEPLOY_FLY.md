# Production Deploy: Fly.io + Neon + Upstash

**English** · [Português](DEPLOY_FLY.pt-BR.md)

This guide deploys both **FlagForge** planes to the **Fly.io** `gru` region (São Paulo), using **Neon** (PostgreSQL, free plan) and **Upstash** (Redis, free plan).

## Production Architecture

- **Control Plane (`flagforge-control-plane`):** a `shared-cpu-1x` (256 MB) Fly Machine running Laravel for Go + Inertia React + an embedded worker (`queue:work` for webhooks and durable workflows).
- **Evaluation Engine (`flagforge-eval-engine`):** a `shared-cpu-1x` (256 MB) Fly Machine running Laravel for Rust (Tokio + Axum) + the Pub/Sub-backed L1 cache + the `RecordTelemetry` worker.
- **Control Plane -> Engine over HTTPS:** the Live Playground calls `https://flagforge-eval-engine.fly.dev`. Going through the Fly Proxy wakes the engine machine when auto-stop has shut it down. The private `.internal` address does not wake stopped machines, and Flycast is HTTP-only (it conflicts with `force_https`).
- **PostgreSQL (Neon):** a shared database over TLS (`sslmode=require`), with migrations run automatically by the `release_command` in `control-plane/fly.toml`.
- **Redis (Upstash):** JSON snapshots, Pub/Sub invalidation (`flagforge:snapshots:invalidated`) and the atomic RPM/quota Lua script over `rediss://`.

---

## Prerequisites

1. Install the Fly.io CLI and log in:
   ```bash
   curl -L https://fly.io/install.sh | sh
   fly auth login
   ```
2. Create a free **Neon** project (https://neon.tech) in the closest region (`sa-east-1` or `us-east-1`) and copy the **direct** connection string (no `-pooler` in the host), with `?sslmode=require`. Neon's pooler rejects the `statement_timeout` parameter the Evaluation Engine sends on connect.
3. Create a free **Upstash** Redis database (https://upstash.com) in the **São Paulo (`sa-east-1`)** region and copy the TLS URL, in this format:
   ```text
   rediss://default:<UPSTASH_PASSWORD>@<HOST>.upstash.io:6379
   ```
4. Generate a 32-byte base64 `APP_KEY` for each service:
   ```bash
   echo "base64:$(openssl rand -base64 32)"
   ```

---

## 1. Deploy the Evaluation Engine (Rust)

```bash
cd eval-engine

# Create the Fly.io app (if the name is taken, change `app` in eval-engine/fly.toml)
fly apps create flagforge-eval-engine

# Set secrets (replace with real values)
fly secrets set \
  APP_KEY="base64:<YOUR_RUST_APP_KEY>" \
  APP_URL="https://flagforge-eval-engine.fly.dev" \
  CORS_ALLOWED_ORIGINS="https://flagforge-control-plane.fly.dev" \
  DATABASE_URL="postgres://<USER>:<PASS>@<NEON_HOST>/<DB>?sslmode=require" \
  REDIS_URL="rediss://default:<UPSTASH_PASS>@<UPSTASH_HOST>.upstash.io:6379"

# Build (multi-stage Docker) and release to gru
fly deploy
```

Check the health endpoint:

```bash
curl https://flagforge-eval-engine.fly.dev/api/v1/health
```

---

## 2. Deploy the Control Plane (Go + React)

If you renamed the `eval-engine` app, update `EVAL_ENGINE_URL` in `control-plane/fly.toml` to `https://<YOUR_RUST_APP>.fly.dev`.

```bash
cd ../control-plane

# Create the Fly.io app
fly apps create flagforge-control-plane

# Set secrets
fly secrets set \
  APP_KEY="base64:<YOUR_GO_APP_KEY>" \
  APP_URL="https://flagforge-control-plane.fly.dev" \
  DATABASE_URL="postgres://<USER>:<PASS>@<NEON_HOST>/<DB>?sslmode=require" \
  REDIS_URL="rediss://default:<UPSTASH_PASS>@<UPSTASH_HOST>.upstash.io:6379"

# Build (Vite + Go), run `migrate --force` in the release_command and release to gru
fly deploy
```

`control-plane/fly.toml` already sets `TRUSTED_PROXIES = '172.16.0.0/12'`, the range the Fly Proxy connects from. Without it, the app generates `http://` redirects, which the browser blocks during Inertia navigations.

---

## 3. Post-Deploy Check

1. Open `https://flagforge-control-plane.fly.dev` and create an account at `/register`. Sign-up provisions a starter project, 3 environments and 3 demo flags, in the chosen language.
2. Open the **Live Rust Engine** tab and click **Evaluate once** and **Burst x25** to confirm Control Plane -> Engine communication, the `X-Cache-Layer: l1` header and the `429 Too Many Requests` block.
3. Update the repository's **Website** field (`homepageUrl`) on GitHub:
   ```bash
   gh repo edit joaopedroplinta/flagforge --homepage "https://flagforge-control-plane.fly.dev"
   ```

## Operations and Cost

- Both `fly.toml` files use `auto_stop_machines = 'stop'` and `min_machines_running = 0` to keep portfolio demos at minimal cost (the machine wakes in ~1-2s on first access). To remove cold starts in continuous production, use `min_machines_running = 1`.
- Upstash Redis only uses database `0`, so both `fly.toml` files already set `REDIS_DB = '0'` and `REDIS_CACHE_DB = '0'`.
- To scale queue workers separately, set `ENABLE_EMBEDDED_WORKER = 'false'` and add a dedicated `[processes]` group for `queue:work`.

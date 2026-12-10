# Deploy em Producao: Fly.io + Neon + Upstash

Este guia sobe os dois planos do **FlagForge** na regiao `gru` (Sao Paulo) do **Fly.io**, usando **Neon** (PostgreSQL free tier) e **Upstash** (Redis free tier).

## Arquitetura de Producao

- **Control Plane (`flagforge-control-plane`):** Fly Machine `shared-cpu-1x` (256 MB) rodando Laravel for Go + Inertia React + worker embutido (`queue:work` para webhooks e durable workflows).
- **Evaluation Engine (`flagforge-eval-engine`):** Fly Machine `shared-cpu-1x` (256 MB) rodando Laravel for Rust (Tokio + Axum) + cache L1 com Pub/Sub + worker `RecordTelemetry`.
- **Control Plane -> Engine via HTTPS:** O Live Playground chama `https://flagforge-eval-engine.fly.dev`. Passar pelo Fly Proxy acorda a maquina do motor quando o auto-stop a desligou; o endereco privado `.internal` nao acorda maquinas paradas, e o Flycast e so HTTP (conflita com `force_https`).
- **PostgreSQL (Neon):** Banco compartilhado via TLS (`sslmode=require`), com migrations executadas automaticamente no `release_command` do `control-plane/fly.toml`.
- **Redis (Upstash):** Snapshots JSON, invalidacao Pub/Sub (`flagforge:snapshots:invalidated`) e script Lua atomico de RPM/quota via `rediss://`.

---

## Pre-requisitos

1. Instalar o CLI do Fly.io e autenticar:
   ```bash
   curl -L https://fly.io/install.sh | sh
   fly auth login
   ```
2. Criar um projeto gratuito no **Neon** (https://neon.tech) na regiao mais proxima (`sa-east-1` ou `us-east-1`) e copiar a `DATABASE_URL` (com `?sslmode=require`).
3. Criar um banco Redis gratuito no **Upstash** (https://upstash.com) na regiao **Sao Paulo (`sa-east-1`)** e copiar a URL TLS no formato:
   ```text
   rediss://default:<UPSTASH_PASSWORD>@<HOST>.upstash.io:6379
   ```
4. Gerar uma `APP_KEY` de 32 bytes em base64 (use chaves diferentes ou a mesma conforme sua politica):
   ```bash
   echo "base64:$(openssl rand -base64 32)"
   ```

---

## 1. Subir o Evaluation Engine (Rust)

```bash
cd eval-engine

# Cria o app no Fly.io (se o nome ja estiver em uso, altere `app` em eval-engine/fly.toml)
fly apps create flagforge-eval-engine

# Configura secrets (substitua pelos valores reais)
fly secrets set \
  APP_KEY="base64:<SUA_APP_KEY_RUST>" \
  APP_URL="https://flagforge-eval-engine.fly.dev" \
  CORS_ALLOWED_ORIGINS="https://flagforge-control-plane.fly.dev" \
  DATABASE_URL="postgres://<USER>:<PASS>@<NEON_HOST>/<DB>?sslmode=require" \
  REDIS_URL="rediss://default:<UPSTASH_PASS>@<UPSTASH_HOST>.upstash.io:6379"

# Faz o build remoto (Docker multi-stage) e publica em gru
fly deploy
```

Valide o health check:

```bash
curl https://flagforge-eval-engine.fly.dev/api/v1/health
```

---

## 2. Subir o Control Plane (Go + React)

Se voce alterou o nome do app do `eval-engine`, atualize `EVAL_ENGINE_URL` em `control-plane/fly.toml` para `https://<SEU_APP_RUST>.fly.dev`.

```bash
cd ../control-plane

# Cria o app no Fly.io
fly apps create flagforge-control-plane

# Configura secrets
fly secrets set \
  APP_KEY="base64:<SUA_APP_KEY_GO>" \
  APP_URL="https://flagforge-control-plane.fly.dev" \
  DATABASE_URL="postgres://<USER>:<PASS>@<NEON_HOST>/<DB>?sslmode=require" \
  REDIS_URL="rediss://default:<UPSTASH_PASS>@<UPSTASH_HOST>.upstash.io:6379"

# Faz build (Vite + Go), executa `migrate --force` no release_command e sobe em gru
fly deploy
```

---

## 3. Verificacao Pos-Deploy

1. Abra `https://flagforge-control-plane.fly.dev` e crie uma conta em `/register` (o cadastro ja provisiona automaticamente um projeto inicial, 3 ambientes e 3 flags de demonstracao).
2. Abra a aba **Motor Rust ao Vivo** e clique em **Avaliar 1x** e **Rajada x15** para confirmar a comunicacao Control Plane -> Engine, o header `X-Cache-Layer: l1` e o bloqueio `429 Too Many Requests`.
3. Atualize o campo **Website** (`homepageUrl`) no repositorio do GitHub:
   ```bash
   gh repo edit joaopedroplinta/flagforge --homepage "https://flagforge-control-plane.fly.dev"
   ```

## Notas de Operacao e Custo

- Os dois `fly.toml` usam `auto_stop_machines = 'stop'` e `min_machines_running = 0` para manter o custo minimo em demonstracoes de portfolio (acorda automaticamente em ~1-2s no primeiro acesso). Para eliminar qualquer cold start em producao continua, mude `min_machines_running = 1`.
- Como o Upstash Redis utiliza apenas o banco `0`, ambos `fly.toml` ja definem `REDIS_DB = '0'` e `REDIS_CACHE_DB = '0'`.
- Para escalar workers de fila separadamente no futuro, defina `ENABLE_EMBEDDED_WORKER = 'false'` e adicione um grupo `[processes]` dedicado para `queue:work`.

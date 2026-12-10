# Deploy em Produção: Fly.io + Neon + Upstash

[English](DEPLOY_FLY.md) · **Português**

Este guia sobe os dois planos do **FlagForge** na região `gru` (São Paulo) do **Fly.io**, usando **Neon** (PostgreSQL, plano gratuito) e **Upstash** (Redis, plano gratuito).

## Arquitetura de Produção

- **Control Plane (`flagforge-control-plane`):** Fly Machine `shared-cpu-1x` (256 MB) rodando Laravel for Go + Inertia React + worker embutido (`queue:work` para webhooks e durable workflows).
- **Evaluation Engine (`flagforge-eval-engine`):** Fly Machine `shared-cpu-1x` (256 MB) rodando Laravel for Rust (Tokio + Axum) + cache L1 com Pub/Sub + worker `RecordTelemetry`.
- **Control Plane -> Engine via HTTPS:** o Live Playground chama `https://flagforge-eval-engine.fly.dev`. Passar pelo Fly Proxy acorda a máquina do motor quando o auto-stop a desligou. O endereço privado `.internal` não acorda máquinas paradas, e o Flycast é só HTTP (conflita com `force_https`).
- **PostgreSQL (Neon):** banco compartilhado via TLS (`sslmode=require`), com migrations executadas automaticamente no `release_command` do `control-plane/fly.toml`.
- **Redis (Upstash):** snapshots JSON, invalidação Pub/Sub (`flagforge:snapshots:invalidated`) e script Lua atômico de RPM/quota via `rediss://`.

---

## Pré-requisitos

1. Instalar o CLI do Fly.io e autenticar:
   ```bash
   curl -L https://fly.io/install.sh | sh
   fly auth login
   ```
2. Criar um projeto gratuito no **Neon** (https://neon.tech) na região mais próxima (`sa-east-1` ou `us-east-1`) e copiar a connection string **direta** (sem `-pooler` no host), com `?sslmode=require`. O pooler do Neon recusa o parâmetro `statement_timeout` que o Evaluation Engine envia na conexão.
3. Criar um banco Redis gratuito no **Upstash** (https://upstash.com) na região **São Paulo (`sa-east-1`)** e copiar a URL TLS no formato:
   ```text
   rediss://default:<UPSTASH_PASSWORD>@<HOST>.upstash.io:6379
   ```
4. Gerar uma `APP_KEY` de 32 bytes em base64 para cada serviço:
   ```bash
   echo "base64:$(openssl rand -base64 32)"
   ```

---

## 1. Subir o Evaluation Engine (Rust)

```bash
cd eval-engine

# Cria o app no Fly.io (se o nome já estiver em uso, altere `app` em eval-engine/fly.toml)
fly apps create flagforge-eval-engine

# Configura os secrets (substitua pelos valores reais)
fly secrets set \
  APP_KEY="base64:<SUA_APP_KEY_RUST>" \
  APP_URL="https://flagforge-eval-engine.fly.dev" \
  CORS_ALLOWED_ORIGINS="https://flagforge-control-plane.fly.dev" \
  DATABASE_URL="postgres://<USER>:<PASS>@<NEON_HOST>/<DB>?sslmode=require" \
  REDIS_URL="rediss://default:<UPSTASH_PASS>@<UPSTASH_HOST>.upstash.io:6379"

# Faz o build (Docker multi-stage) e publica em gru
fly deploy
```

Valide o health check:

```bash
curl https://flagforge-eval-engine.fly.dev/api/v1/health
```

---

## 2. Subir o Control Plane (Go + React)

Se você alterou o nome do app do `eval-engine`, atualize `EVAL_ENGINE_URL` em `control-plane/fly.toml` para `https://<SEU_APP_RUST>.fly.dev`.

```bash
cd ../control-plane

# Cria o app no Fly.io
fly apps create flagforge-control-plane

# Configura os secrets
fly secrets set \
  APP_KEY="base64:<SUA_APP_KEY_GO>" \
  APP_URL="https://flagforge-control-plane.fly.dev" \
  DATABASE_URL="postgres://<USER>:<PASS>@<NEON_HOST>/<DB>?sslmode=require" \
  REDIS_URL="rediss://default:<UPSTASH_PASS>@<UPSTASH_HOST>.upstash.io:6379"

# Faz o build (Vite + Go), executa `migrate --force` no release_command e sobe em gru
fly deploy
```

O `control-plane/fly.toml` já define `TRUSTED_PROXIES = '172.16.0.0/12'`, a faixa de onde o Fly Proxy conecta. Sem isso, a aplicação gera redirects com `http://`, que o navegador bloqueia durante as navegações do Inertia.

---

## 3. Verificação Pós-Deploy

1. Abra `https://flagforge-control-plane.fly.dev` e crie uma conta em `/register`. O cadastro já provisiona um projeto inicial, 3 ambientes e 3 flags de demonstração, no idioma escolhido.
2. Abra a aba **Motor Rust ao Vivo** e clique em **Avaliar 1x** e **Rajada x25** para confirmar a comunicação Control Plane -> Engine, o header `X-Cache-Layer: l1` e o bloqueio `429 Too Many Requests`.
3. Atualize o campo **Website** (`homepageUrl`) do repositório no GitHub:
   ```bash
   gh repo edit joaopedroplinta/flagforge --homepage "https://flagforge-control-plane.fly.dev"
   ```

## Operação e Custo

- Os dois `fly.toml` usam `auto_stop_machines = 'stop'` e `min_machines_running = 0` para manter o custo mínimo em demonstrações de portfólio (a máquina acorda em ~1-2s no primeiro acesso). Para eliminar o cold start em produção contínua, use `min_machines_running = 1`.
- Como o Upstash Redis usa apenas o banco `0`, os dois `fly.toml` já definem `REDIS_DB = '0'` e `REDIS_CACHE_DB = '0'`.
- Para escalar os workers de fila separadamente, defina `ENABLE_EMBEDDED_WORKER = 'false'` e adicione um grupo `[processes]` dedicado para `queue:work`.

# FlagForge — Evaluation Engine

[English](README.md) · **Português**

Data plane do FlagForge, feito em **Laravel for Rust** (Tokio + Axum). Ele responde às avaliações de flags das aplicações clientes. Lê o snapshot publicado pelo [Control Plane](../control-plane/README.pt-BR.md), aplica rate limit e quota mensal de forma atômica e grava telemetria fora do caminho crítico. É estritamente headless: sem rotas web, sessão ou Inertia.

Visão geral da arquitetura, decisões de segurança e benchmarks: [README principal](../README.pt-BR.md).

## API

Autenticação por API key do ambiente, no header `X-API-Key` ou `Authorization: Bearer <chave>`.

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/v1/evaluate` | Avalia uma flag para um usuário |
| `POST` | `/api/v1/evaluate/batch` | Avalia até 50 flags em uma chamada |
| `POST` | `/api/v1/telemetry/error` | Reporta erro para o auto-abort do rollout |
| `GET` | `/api/v1/health` | Health check |

```bash
curl -X POST http://127.0.0.1:8001/api/v1/evaluate \
  -H "X-API-Key: ff_prod_..." \
  -H "Content-Type: application/json" \
  -d '{"flag_key":"ai-checkout","user_id":"u-42","tenant_id":"acme","plan":"pro"}'
```

As respostas trazem `X-Cache-Layer` (`l1`, `redis` ou `postgres`), `X-Snapshot-Version`, `X-RateLimit-*` e `X-Quota-*`. Quando o limite é atingido, a resposta é `429` com `Retry-After`.

## Como funciona

1. **Cache L1** em memória, invalidado em tempo real via Redis Pub/Sub (`flagforge:snapshots:invalidated`), com fallback para Redis e PostgreSQL.
2. **Avaliação determinística** por `SHA-256(flag_key:user_id)`: o mesmo usuário cai sempre no mesmo bucket e na mesma variação.
3. **Rate limit por minuto e quota mensal** checados e incrementados em um único script Lua (`src/engine/quota.rs`), sem race condition.
4. **Telemetria** gravada pelo job `RecordTelemetry` em um worker de fila separado.

## Desenvolvimento

Pré-requisitos e infraestrutura local (PostgreSQL + Redis) estão no [README principal](../README.pt-BR.md#como-rodar-localmente).

```bash
cp .env.example .env   # ajuste DATABASE_URL, REDIS_URL e CORS_ALLOWED_ORIGINS
npm ci
# o schema é criado pelo Control Plane (make migrate na raiz)
npm run dev            # API em http://127.0.0.1:8001 + worker de telemetria
```

## Verificações

```bash
cargo clippy --all-targets -- -D warnings
cargo test
```

## Configuração

As variáveis estão documentadas em `.env.example`. As principais:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | PostgreSQL (fallback de snapshot e telemetria) |
| `DB_STATEMENT_TIMEOUT_MS` | Timeout de query |
| `REDIS_URL` | Snapshots, Pub/Sub, rate limit e quota |
| `CORS_ALLOWED_ORIGINS` | Allowlist explícita de origens |
| `TRUSTED_PROXIES` | CIDRs de proxies confiáveis |

## Deploy

`Dockerfile` e `fly.toml` prontos para Fly.io. Passo a passo em [docs/DEPLOY_FLY.pt-BR.md](../docs/DEPLOY_FLY.pt-BR.md).

## Segurança

Não abra issue pública para vulnerabilidades. Siga a [política de segurança](../SECURITY.pt-BR.md).

## Licença

MIT. Veja [LICENSE](../LICENSE). O esqueleto da aplicação vem do Laravel for Rust, também MIT ([LICENSE.md](LICENSE.md)).

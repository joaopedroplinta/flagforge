# FlagForge

[English](README.md) · **Português**

Plataforma de **Feature Flags, Rollout Progressivo e Controle de Quotas por Plano** construída com arquitetura **Control Plane vs Data Plane**, explorando os lançamentos oficiais **Laravel for Go** e **Laravel for Rust** no mesmo produto.

**Demo ao vivo:** [painel](https://flagforge-control-plane.fly.dev) · [motor de avaliação](https://flagforge-eval-engine.fly.dev/api/v1/health) (Fly.io, região `gru`; a primeira requisição pode levar alguns segundos enquanto a máquina acorda).

## Problema Real

Times de produto em SaaS B2B precisam ligar/desligar funcionalidades sem deploy (kill switch), liberar recursos gradualmente por porcentagem ou segmento (canary rollout), rodar testes A/B consistentes por usuário e aplicar limites de uso (rate limit por minuto e quota mensal por plano) — sem acoplar latência de banco de dados na rota crítica das aplicações clientes.

## Interface

### Landing Page e Simulador Interativo do Motor

![FlagForge Landing Page e Simulador](docs/screenshots/01-landing.png)

### Painel de Feature Flags, Rollout e Promoção entre Ambientes

![FlagForge Dashboard de Feature Flags](docs/screenshots/02-dashboard-flags.png)

### Live Rust Engine (Cache L1, Latência e Rajada Atômica no Redis Lua)

![FlagForge Live Rust Engine Playground](docs/screenshots/03-live-playground.png)

## Arquitetura (Control Plane vs Data Plane)

```mermaid
flowchart LR
    Operator["Operador / Browser"] -->|"Inertia + React"| Go["Control Plane (Laravel Go :8000)"]
    Go -->|"Escrita transacional + Audit Log + Workflows"| PG[("PostgreSQL 17")]
    Go -->|"Snapshot JSON + Pub/Sub invalidation"| Redis[("Redis 7")]
    Go -->|"Webhooks HMAC-SHA256 (SSRF-safe)"| Webhook["Endpoints Externos (HTTPS)"]
    Client["App Cliente / @flagforge/sdk / k6"] -->|"POST /api/v1/evaluate + X-API-Key + traceparent"| Rust["Evaluation Engine (Laravel Rust :8001)"]
    Rust -->|"0. L1 Cache em memória (invalidado via Pub/Sub)"| Rust
    Rust -->|"1. Snapshot < 1ms + 2. Lua RPM/Quota Atômico"| Redis
    Rust -->|"Fallback em cache miss"| PG
    Rust -->|"Job assíncrono RecordTelemetry"| Queue[("Queue Worker (Rust)")]
    Queue -->|"Upsert evaluation_metrics"| PG
    Go -->|"Durable Workflow checa taxa de erro"| PG
```

### Por que dividir entre Laravel Go e Laravel Rust

- **Control Plane (`control-plane/` — Laravel for Go + Inertia v3 + React + Tailwind v4):**
  - Autenticação por sessão com rate limiting multi-chave (por conta+IP, por IP e global), **2FA TOTP (RFC 6238)** com 8 códigos de recuperação de uso único e fluxo `/mfa-challenge`, rotação de sessão e `EncryptHistory` no Inertia.
  - Gestão multi-projeto e multi-ambiente (`prod`, `staging`, `dev`) com isolamento por dono (retorna `404` em tentativas cross-tenant) e **promoção de flags entre ambientes** (`dev -> staging -> prod`) com pré-visualização da configuração, log `flag.promoted` e sincronização instantânea no Redis.
  - Geração de API Keys via CSPRNG (`crypto/rand`, 256 bits), armazenando somente o hash SHA-256 no PostgreSQL e exibindo a chave bruta uma única vez via Inertia flash.
  - **Webhooks assinados (`HMAC-SHA256`):** entrega assíncrona via fila (`DeliverWebhookJob`) com header `X-FlagForge-Signature: t=<ts>,v1=<hex>`, segredo criptografado em repouso (`crypt.EncryptString`) e proteção contra SSRF (apenas HTTPS, recusa de hosts internos e de IPs em notação numérica não canônica como `2130706433` ou `0x7f.1`, bloqueio de IPs privados/loopback/link-local/CGNAT no dialer e zero redirects).
  - **Audit Log com diff `before`/`after` e rollback em 1 clique, com confirmação** (restaura o estado anterior da flag e republica o snapshot no Redis).
  - **Durable Workflows (`workflows/progressive_rollout.go`):** avança automaticamente o rollout percentual em etapas (ex: `10% -> 25% -> 50% -> 100%`), dorme entre passos sem bloquear goroutines (`run.Sleep`) e **aborta automaticamente de volta para 0%** se a taxa de erro reportada em `evaluation_metrics` ultrapassar o limite configurado.
  - **Interface bilíngue (PT-BR / EN) + Tour Guiado:** sistema completo em português (padrão) e inglês com alternador de idioma instantâneo em todas as telas (mensagens de validação, toasts e eventos de auditoria vindos do servidor também são traduzidos, e o workspace inicial é criado no idioma escolhido no cadastro), KPIs atualizados automaticamente a cada 10s, guia interativo com spotlight (`driver.js`), gráfico de anel SVG + **gráfico de barras empilhadas 24h (hora a hora)** em Quotas e visualizador de rajadas/latência + snippets `cURL | TypeScript SDK` no playground.
  - **Live Playground + Trace Context W3C:** proxy autenticado que valida a posse da API key pelo operador atual, propaga/gera header `traceparent` (OpenTelemetry) e dispara avaliações unitárias e rajadas (burst) direto no motor Rust exibindo `X-Cache-Layer` (`l1`, `redis`, `postgres`), latência, bucket determinístico e `429 Too Many Requests` ao vivo.

- **Data Plane / Evaluation Engine (`eval-engine/` — Laravel for Rust / Tokio + Axum):**
  - Endpoints `POST /api/v1/evaluate`, `POST /api/v1/evaluate/batch` (até 50 flags em 1 chamada), `POST /api/v1/telemetry/error` e `GET /api/v1/health`.
  - **Cache L1 em memória + invalidação via Redis Pub/Sub:** mantém `Arc<EnvironmentSnapshot>` em `RwLock<HashMap>` (TTL de segurança de 30s) invalidado em tempo real pelo canal `flagforge:snapshots:invalidated`, com fallback automático para Redis e PostgreSQL, expondo a camada atendida via header `X-Cache-Layer` e campo JSON `cache_layer`.
  - **Avaliação 100% determinística (`SHA-256(flag_key:user_id)`):** o mesmo usuário sempre cai no mesmo bucket percentual e na mesma variação A/B multivariada sem estado local.
  - **Rate Limit (RPM) + Quota Mensal atômicos em 1 script Redis Lua:** zero race condition sob rajadas concorrentes, retornando headers `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-Quota-Limit`, `X-Quota-Used`, `X-Snapshot-Version`, `X-Cache-Layer` e `Retry-After` (`429`, com os segundos que faltam para a janela de 1 minuto virar).
  - **Telemetria assíncrona via Filas (`jobs/record_telemetry.rs`):** grava hits, bloqueios (`429`) e erros reportados em `evaluation_metrics` fora do caminho crítico da requisição HTTP.

- **SDK Oficial (`sdks/js/` — `@flagforge/sdk`):**
  - Cliente JavaScript/TypeScript zero-dependências (ESM + declarações `.d.ts`) com `evaluate`, `evaluateBatch`, `reportError`, propagação opcional de `traceparent` e testes unitários em `node:test`.

## Estrutura do Monorepo

```text
flagforge/
├── control-plane/      # Laravel for Go + Inertia React/TypeScript (:8000)
├── eval-engine/        # Laravel for Rust / Tokio + Axum (:8001)
├── sdks/js/            # SDK oficial @flagforge/sdk (JS/TS zero-dependências)
├── benchmarks/         # Scripts k6 e Node.js para carga e prova de atomicidade
├── docker-compose.yml  # PostgreSQL 17 + Redis 7 (bind 127.0.0.1, hardened)
├── Makefile            # Atalhos de infra, dev, testes, build e benchmark
└── .env.example        # Variáveis de ambiente do Docker Compose
```

Cada serviço tem seu próprio README: [Control Plane](control-plane/README.pt-BR.md) · [Evaluation Engine](eval-engine/README.pt-BR.md).

## Requisitos

- Go `1.27+`
- Rust `1.99+` (testado com `1.100.1`)
- Laravel CLI unificada (`curl -fsSL https://laravel.com/install.sh | sh`)
- Node.js `22+`
- Docker + Docker Compose

## Como Rodar Localmente

1. **Subir PostgreSQL e Redis:**
   ```bash
   cp .env.example .env
   # Edite POSTGRES_PASSWORD e REDIS_PASSWORD no .env
   make up
   ```

2. **Configurar `.env` dos serviços** (`control-plane/.env` e `eval-engine/.env`) apontando `DATABASE_URL` e `REDIS_URL` para o Docker local, então rodar migrations e seed:
   ```bash
   make migrate
   make seed
   ```
   O comando `make seed` cria o usuário demo (`demo@flagforge.dev`), um projeto inicial (`Acme SaaS`) com 3 flags (`ai-checkout`, `pricing-experiment`, `legacy-export-v1`) e grava a senha gerada e as API Keys locais em `control-plane/storage/app/demo-credentials.txt` (permissão `0600`, gitignored), exibindo apenas prefixos mascarados no terminal.

3. **Rodar os dois serviços em terminais separados:**
   ```bash
   # Terminal 1 — Control Plane (Laravel Go + Vite + Queue/Workflow Worker em :8000)
   make dev-go

   # Terminal 2 — Evaluation Engine (Laravel Rust + Telemetry Worker em :8001)
   make dev-rust
   ```

4. **Acessar o painel:** abra `http://127.0.0.1:8000`, faça login (ou crie uma nova conta em `/register` para provisionar um workspace completo na hora) e teste as flags na aba **Motor Rust ao Vivo** (**Live Rust Engine** em inglês).

## Deploy em Produção (Fly.io + Neon + Upstash)

O repositório já inclui `Dockerfile` multi-stage e `fly.toml` para ambos os serviços na região `gru` (São Paulo), com o Control Plane chamando o motor via HTTPS (`https://flagforge-eval-engine.fly.dev`), o que acorda a máquina quando o auto-stop a desligou.

Siga o passo a passo completo em [docs/DEPLOY_FLY.pt-BR.md](docs/DEPLOY_FLY.pt-BR.md).

## Testes Automatizados

```bash
make test
```

Executa em sequência:
- **Control Plane (Go):** `go vet`, feature tests HTTP (auth, throttling de login, CRUD/toggle/rollback de flags, isolamento cross-tenant 404, rotação de API key com invalidação de snapshot) e testes de **Durable Workflows** com time-travel (`workflowtest.Start` + `client.Travel`, cobrindo avanço completo e auto-abort por taxa de erro), além de `tsc --noEmit` e `vp build`.
- **Evaluation Engine (Rust):** `cargo clippy --all-targets -- -D warnings` e integration tests HTTP cobrindo autenticação por API Key, regras de segmentação, kill switch, bucketing A/B determinístico, enforcement de rate limit/quota (`429`), avaliação em lote e persistência do job `RecordTelemetry`.

## Benchmarks e Prova de Concorrência

Com o `eval-engine` rodando em `:8001` e a API Key do ambiente `prod`:

```bash
# Runner em Node.js (throughput + prova de atomicidade de 35 requisições paralelas contra limite 20 RPM)
make bench API_KEY=ff_prod_sua_chave_aqui

# Ou com k6
API_KEY=ff_prod_sua_chave_aqui k6 run benchmarks/evaluate.js
```

### Resultados Medidos Localmente

Medições obtidas em Ubuntu 26.04 x86_64 com Docker local (PostgreSQL 17 + Redis 7), rodando o binário release do **Laravel Rust** (`eval-engine`) sob 32 workers concorrentes em Node.js (`benchmarks/run.mjs`), incluindo leitura do snapshot no Redis, execução do script Lua atômico de RPM/quota mensal e enfileiramento assíncrono do job `RecordTelemetry`:

| Métrica | Valor medido |
| --- | --- |
| Throughput (`POST /api/v1/evaluate`, 1.000 reqs, 32 concorrentes) | **2.581 req/s** (`0.39s` total, 100% HTTP `200`) |
| Latência p50 / p95 / p99 | **11,08 ms** / **22,00 ms** / **44,68 ms** |
| Rajada paralela de atomicidade (35 reqs simultâneas, limite 20 RPM) | **20 `200 OK` / 15 `429`** (zero race condition) |
| Upsert de telemetria no worker Rust (`RecordTelemetry`) | **~1,3 ms / job** |
| Binário compilado (Go Control Plane vs Rust Eval Engine release) | **37 MB** (build `1,7s`) vs **74 MB** (incremental `~1,5s`) |
| Memória RSS observada em execução | **30,8 MB** (Go) / **69,9 MB** (Rust sob carga) |

## Decisões de Segurança

- API Keys geradas com CSPRNG (`crypto/rand`, 256 bits) e persistidas exclusivamente como hash SHA-256; credenciais de seed local gravadas em arquivo `0600` fora do git.
- Isolamento multi-tenant no Control Plane, inclusive no proxy `/playground/evaluate` (valida que o hash SHA-256 da API key pertence a um ambiente do operador autenticado, retornando `404` caso contrário e sem vazar URLs internas em erros `502`).
- Superfície mínima nos dois planos: sem endpoint `GET /api/version`, sem canais de broadcast starter abertos, e `eval-engine` estritamente headless (sem rotas web, sessão ou Inertia).
- Proteção contra brute force em endpoints de credencial com rate limiting multi-chave (login, cadastro e API key inválida), senha com no mínimo 8 caracteres, maiúscula, minúscula, número e símbolo (checklist ao vivo no cadastro), triagem de senhas comuns/derivadas do e-mail e fronteira explícita de `TRUSTED_PROXIES` em Go e Rust (sem aceitar `*`).
- Headers de segurança (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` e `HSTS` em HTTPS), templates `.env.example` com `APP_DEBUG=false` e `SESSION_ENCRYPT=true`, `statement_timeout=5000ms` e script de provisionamento de role PostgreSQL `flagforge_app` com menor privilégio.
- CORS explícito por allowlist via `CORS_ALLOWED_ORIGINS` no Evaluation Engine; playground proxy usa apenas `EVAL_ENGINE_URL` configurada no servidor (sem SSRF e sem seguir redirects).
- Containers Docker pinados por digest SHA-256, executando sem root (`70:70` e `999:999`), `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true`, bind restrito a `127.0.0.1` e GitHub Actions pinadas por SHA completo de 40 caracteres.

## Contribuindo

Contribuições são bem-vindas. Antes de abrir um pull request, leia:

- [Guia de Contribuição](CONTRIBUTING.pt-BR.md)
- [Código de Conduta](CODE_OF_CONDUCT.pt-BR.md)
- [Política de Segurança](SECURITY.pt-BR.md)

## Licença

Distribuído sob a licença **MIT**. Veja [LICENSE](LICENSE) para mais detalhes.

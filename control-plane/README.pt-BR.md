# FlagForge — Control Plane

[English](README.md) · **Português**

Painel de operação do FlagForge, feito em **Laravel for Go** + Inertia v3 + React 19 + TypeScript + Tailwind v4. Ele cuida de tudo que é escrita: contas, projetos, ambientes, flags, API keys, rollouts, webhooks e auditoria. Também publica o snapshot de cada ambiente no Redis para o [Evaluation Engine](../eval-engine/README.pt-BR.md).

Visão geral da arquitetura, decisões de segurança e benchmarks: [README principal](../README.pt-BR.md).

## Responsabilidades

- Autenticação por sessão, 2FA TOTP com códigos de recuperação e rate limiting de login e cadastro.
- CRUD de projetos, ambientes (`prod`, `staging`, `dev`) e feature flags, com isolamento por dono (`404` para acesso de outro tenant).
- Promoção de flags entre ambientes, audit log com diff `before`/`after` e rollback.
- Rollout progressivo com Durable Workflows (`workflows/progressive_rollout.go`) e auto-abort por taxa de erro.
- API keys geradas com `crypto/rand` e armazenadas só como hash SHA-256.
- Webhooks assinados com HMAC-SHA256, entregues pela fila e protegidos contra SSRF.
- Playground que faz proxy autenticado para o Evaluation Engine.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `routes/` | Rotas web |
| `handlers/` | Controllers HTTP |
| `actions/` | Regras de negócio (snapshot, webhooks, seed do workspace) |
| `models/` | Models do ORM |
| `jobs/`, `workflows/` | Fila e Durable Workflows |
| `database/` | Migrations e seeders |
| `resources/js/` | Frontend Inertia + React (páginas, componentes, i18n PT-BR/EN) |
| `tests/feature/` | Testes HTTP e de workflow |

## Desenvolvimento

Pré-requisitos e infraestrutura local (PostgreSQL + Redis) estão no [README principal](../README.pt-BR.md#como-rodar-localmente).

```bash
cp .env.example .env   # ajuste DATABASE_URL, REDIS_URL e EVAL_ENGINE_URL
npm ci
laravel migrate        # o schema é compartilhado com o Evaluation Engine
npm run dev            # servidor Go + worker da fila + Vite em http://127.0.0.1:8000
```

## Verificações

```bash
go vet ./...
go test ./...
npm run types:check
npm run build
```

## Configuração

As variáveis estão documentadas em `.env.example`. As principais:

| Variável | Uso |
| --- | --- |
| `APP_URL` | URL pública do painel (também define o host aceito) |
| `DATABASE_URL` | PostgreSQL |
| `REDIS_URL` | Snapshots, Pub/Sub de invalidação e cache |
| `EVAL_ENGINE_URL` | URL do Evaluation Engine usada pelo playground |
| `TRUSTED_PROXIES` | CIDRs de proxies confiáveis (necessário atrás do Fly Proxy) |

## Deploy

`Dockerfile` e `fly.toml` prontos para Fly.io. Passo a passo em [docs/DEPLOY_FLY.pt-BR.md](../docs/DEPLOY_FLY.pt-BR.md).

## Segurança

Não abra issue pública para vulnerabilidades. Siga a [política de segurança](../SECURITY.pt-BR.md).

## Licença

MIT. Veja [LICENSE](../LICENSE). O esqueleto da aplicação vem do Laravel for Go, também MIT ([LICENSE.md](LICENSE.md)).

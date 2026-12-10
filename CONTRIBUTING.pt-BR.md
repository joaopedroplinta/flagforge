# Contribuindo com o FlagForge

[English](CONTRIBUTING.md) · **Português**

Obrigado pelo interesse em contribuir com o FlagForge. Este documento explica como o monorepo está organizado, como rodar as verificações localmente e como enviar pull requests.

Ao participar deste projeto, você concorda em seguir o nosso [Código de Conduta](CODE_OF_CONDUCT.pt-BR.md).

## Estrutura do Monorepo

- `control-plane/` — Laravel for Go + Inertia v3 + React 19 + TypeScript + Tailwind v4 (`:8000`)
- `eval-engine/` — Laravel for Rust (Tokio + Axum) + Redis Lua + worker assíncrono de telemetria (`:8001`)
- `sdks/js/` — SDK oficial JavaScript/TypeScript sem dependências (`@flagforge/sdk`)
- `benchmarks/` — Scripts de carga e de verificação de atomicidade (`k6` e Node.js)

## Pré-requisitos

- Go `1.27+`
- Rust `1.99+` (com `rustfmt` e `clippy`)
- Node.js `22+`
- Docker e Docker Compose
- Laravel CLI unificada (`curl -fsSL https://laravel.com/install.sh | sh`)

## Ambiente de Desenvolvimento

1. Faça um fork do repositório e clone o seu fork:
   ```bash
   git clone https://github.com/<seu-usuario>/flagforge.git
   cd flagforge
   ```
2. Suba o PostgreSQL 17 e o Redis 7 locais:
   ```bash
   cp .env.example .env
   # Defina POSTGRES_PASSWORD e REDIS_PASSWORD no .env
   make up
   ```
3. Configure `control-plane/.env` e `eval-engine/.env` a partir dos templates `.env.example`, depois rode as migrations e o seed:
   ```bash
   make migrate
   make seed
   ```
4. Rode os dois serviços em terminais separados:
   ```bash
   make dev-go
   make dev-rust
   ```

## Branches e Commits

- Crie uma branch focada a partir da `main` (por exemplo: `feat/flag-tags`, `fix/l1-cache-invalidation`, `docs/sdk-examples`).
- Use mensagens de commit claras, no padrão Conventional Commits:
  - `feat: ...` para funcionalidades novas
  - `fix: ...` para correções de bugs
  - `refactor: ...` para reestruturação sem mudança de comportamento
  - `test: ...` para adicionar ou atualizar testes
  - `docs: ...` para documentação
  - `chore: ...` para build, CI ou manutenção de dependências

## Qualidade de Código e Testes

Antes de abrir um pull request, confirme que todas as suítes passam:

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

# SDK oficial JS/TS
cd ../sdks/js
npm test
```

Também é possível rodar a suíte completa a partir da raiz do repositório com `make test`.

## Orientações por Área

- **Interface bilíngue (PT-BR e EN):** todo texto novo visível ao usuário em `control-plane/resources/js/` deve ser adicionado em `pt-BR` e `en` em `control-plane/resources/js/i18n/translations.ts`. Mensagens novas vindas do servidor precisam de tradução em `control-plane/resources/js/i18n/serverText.ts`.
- **Documentação bilíngue:** ao alterar um documento, atualize também a versão no outro idioma (`*.md` e `*.pt-BR.md`).
- **Fronteiras de segurança:**
  - Nunca faça commit de arquivos `.env`, credenciais ou segredos.
  - Mantenha o isolamento multi-tenant estrito (`404` para recursos de outro tenant).
  - Requisições HTTP de saída (como webhooks) devem manter as proteções de HTTPS obrigatório e contra SSRF.
- **Latência do data plane:** mudanças no `eval-engine` devem manter o caminho de avaliação livre de escritas síncronas no banco e preservar a aplicação atômica de quota/RPM via Redis Lua.

## Enviando um Pull Request

1. Mantenha o pull request pequeno e focado em um único assunto.
2. Preencha o template de pull request com contexto, passos de teste e capturas de tela para mudanças de interface.
3. Garanta que os checks de CI passem antes de pedir revisão.

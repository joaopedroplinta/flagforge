# Política de Segurança

[English](SECURITY.md) · **Português**

## Versões Suportadas

Correções de segurança são aplicadas na branch `main`.

| Versão | Suportada |
| --- | --- |
| `main` | Sim |

## Escopo

Esta política cobre todos os componentes do monorepo FlagForge:

- `control-plane/` (servidor HTTP em Go, autenticação, MFA, webhooks, isolamento multi-tenant, frontend Inertia)
- `eval-engine/` (API de avaliação em Rust, autenticação por API key, cache L1/Redis, rate limit e quota em Lua)
- `sdks/js/` (cliente `@flagforge/sdk`)
- `docker-compose.yml` e workflows de CI/CD

## Como Reportar uma Vulnerabilidade

**Não** abra uma issue pública no GitHub para vulnerabilidades de segurança.

Reporte de forma privada por um destes canais:

1. **Private Vulnerability Reporting do GitHub:** use o botão "Report a vulnerability" na aba Security deste repositório.
2. **E-mail:** envie os detalhes para `joaopedrohenriqueplinta@gmail.com` com o assunto `[FlagForge Security] <resumo>`.

Inclua:

- Uma descrição clara da vulnerabilidade e do impacto possível.
- Passos para reproduzir ou uma prova de conceito mínima.
- Arquivos, endpoints ou versões afetados.
- Uma sugestão de correção, se tiver.

## Prazos de Resposta

- **Confirmação de recebimento:** em até 72 horas.
- **Triagem e avaliação:** em até 7 dias, com a severidade confirmada e o plano de correção.
- **Correção e divulgação:** divulgação coordenada depois que a correção for verificada e publicada na `main`.

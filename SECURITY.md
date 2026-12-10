# Security Policy

**English** · [Português](SECURITY.pt-BR.md)

## Supported Versions

Security fixes are applied to the `main` branch.

| Version | Supported |
| --- | --- |
| `main` | Yes |

## Scope

This policy covers all components in the FlagForge monorepo:

- `control-plane/` (Go HTTP server, authentication, MFA, webhooks, multi-tenant isolation, Inertia frontend)
- `eval-engine/` (Rust evaluation API, API key authentication, L1/Redis cache, Lua rate-limit/quota enforcement)
- `sdks/js/` (`@flagforge/sdk` client)
- `docker-compose.yml` and CI/CD workflows

## Reporting a Vulnerability

Do **not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately through one of the following channels:

1. **GitHub Private Vulnerability Reporting:** Use the "Report a vulnerability" button in the Security tab of this repository.
2. **Direct Email:** Send details to `joaopedrohenriqueplinta@gmail.com` with the subject `[FlagForge Security] <brief summary>`.

Please include:

- A clear description of the vulnerability and its potential impact.
- Step-by-step instructions or a minimal proof of concept to reproduce the issue.
- Affected files, endpoints, or versions.
- Any suggested remediation if you have one.

## Response Timeline

- **Acknowledgment:** Within 72 hours of receiving the report.
- **Triage and Assessment:** Within 7 days, including severity confirmation and remediation plan.
- **Fix and Disclosure:** Coordinated disclosure once a patch is verified and released on `main`.

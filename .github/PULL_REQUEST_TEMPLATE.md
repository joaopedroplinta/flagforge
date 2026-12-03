## Summary

Describe the change and why it is needed.

## Related Issue

Closes #

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Refactoring or performance improvement
- [ ] Documentation or CI update

## Affected Components

- [ ] `control-plane/` (Go / React / TypeScript)
- [ ] `eval-engine/` (Rust / Redis Lua)
- [ ] `sdks/js/` (`@flagforge/sdk`)
- [ ] Infrastructure / Docs

## Verification

List the commands you ran to verify the change:

- [ ] `cd control-plane && go vet ./... && go test ./tests/feature`
- [ ] `cd control-plane && npm run types:check && npm run build`
- [ ] `cd eval-engine && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test`
- [ ] `cd sdks/js && npm test`

## Checklist

- [ ] Code follows the repository conventions in `CONTRIBUTING.md`.
- [ ] Any new UI strings are added to both `pt-BR` and `en` in `translations.ts`.
- [ ] No secrets, `.env` files, or local credentials are included.
- [ ] Multi-tenant isolation (`404` on foreign resources) and SSRF/security boundaries are preserved.

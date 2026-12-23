---
name: git-workflow
description: Commits atômicos, PRs limpos, versionamento semântico
---

# Skill: Git Workflow & Versioning

Use em **toda mudança de código**.

## Commits
- **Atômicos** — uma mudança lógica por commit
- **Convencionais** — `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`
- **Mensagem** — assunto ≤50 chars, corpo explica *porquê* (não *o quê*)

```bash
git add -p  # stage por hunk
git commit -m "feat(auth): add JWT token generation

- New module auth/token.ts with generate/validate
- Uses HS256 with configurable secret
- Unit tests cover expiry, invalid sig, malformed"
```

## Branch/PR
- `feature/<slug>` ou `fix/<slug>`
- PR title = commit subject (ou squash merge)
- PR description: contexto, teste manual, screenshots se UI

## Versionamento (SemVer)
- `MAJOR` — breaking API
- `MINOR` — feature compatível
- `PATCH` — bugfix compatível

```bash
npm version patch|minor|major  # atualiza package.json + tag
git push --follow-tags
```

## Changelog
Entrada por commit `feat`/`fix` no `CHANGELOG.md` (Keep a Changelog format).
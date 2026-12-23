---
name: spec-driven
description: Cria spec antes de codar - PRD, capability map, tasks
---

# Skill: Spec-Driven Development

Use ao **iniciar** projeto/feature/significativa mudança sem spec existente.

## Fluxo
1. **PRD** — Objetivo, escopo, sucesso, não-objetivos
2. **Capability Map** — Módulos independentes, interfaces, contratos
3. **Tasks** — Vertical slices ordenadas (usa skill `planning`)

## Template PRD (curto)
```markdown
# PRD: [Nome]

## Objetivo
[1 frase: qual problema resolve para quem]

## Escopo (V1)
- [ ] Feature A
- [ ] Feature B
- [ ] ...

## Fora de Escopo (V2+)
- ...

## Critério de Sucesso
- [Métrica/observável]

## Riscos/Unknowns
- ...
```

## Capability Map
```markdown
# Capability Map

## Módulos
- `auth` — Interface: `generateToken`, `validateToken`, `hashPassword`
- `api` — Interface: `POST /auth/register`, `POST /auth/login`
- `middleware` — Interface: `authGuard(req, res, next)`
- `storage` — Interface: `saveUser`, `findUserByEmail`

## Contratos (tipos)
- `User { id, email, passwordHash, role }`
- `TokenPayload { sub, role, exp }`
```

## Output Final
Gera `SPEC.md` com PRD + Capability Map + Tasks. O `build` usa isso para orquestrar.
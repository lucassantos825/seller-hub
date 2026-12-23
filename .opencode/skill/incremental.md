---
name: incremental
description: Entrega em fatias finas, verificáveis, atrás de feature flag
---

# Skill: Incremental Implementation

Use quando feature toca >1 arquivo ou parece grande demais pra um passo.

## Princípio
**Thin vertical slices** — cada fatia:
- Corta client + server + data + UI (se aplicável)
- Entrega valor testável sozinha
- Pode ir pra prod atrás de flag
- Não quebra o que existe

## Checklist por Fatia
- [ ] Spec mínima da fatia (1-3 linhas)
- [ ] Testes escritos **antes** (TDD)
- [ ] Implementação mínima
- [ ] Lint + typecheck + testes passam
- [ ] Code review rápido
- [ ] Deploy/flag habilitado
- [ ] Verificado em staging/prod

## Exemplo: "Sistema de Posts"
| Fatia | Entrega | Flag |
|-------|---------|------|
| 1 | Schema DB + migration | `posts_v1` |
| 2 | Core: create/read posts (puro) | `posts_v1` |
| 3 | API: POST/GET /posts | `posts_v1` |
| 4 | UI: lista + formulário | `posts_v1` |
| 5 | Edição + deleção | `posts_v1` |
| 6 | Paginação, busca | `posts_v2` |

## Regra de Ouro
> Se não couber num PR revisável em 10 min, divida mais.
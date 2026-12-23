---
name: code-review
description: Revisa código multi-eixo antes de merge
---

# Skill: Code Review & Quality

Use **antes de mergear** qualquer mudança. Revisa código seu, de outro agente, ou humano.

## Eixos de Revisão
1. **Corretude** — faz o que propõe? Edge cases? Race conditions?
2. **Segurança** — input validation, authz, secrets, OWASP Top 10
3. **Arquitetura** — limites de módulo, acoplamento, responsabilidade única
4. **Performance** — N+1, queries, bundle size, memory leaks
5. **Acessibilidade** — WCAG 2.2 AA (se UI)
6. **Manutenibilidade** — naming, DRY, complexidade ciclomática, testes
7. **Observabilidade** — logs, metrics, tracing para debug produção

## Checklist Rápido (PR pequeno)
- [ ] Compila/tipa sem erro
- [ ] Testes passam (existentes + novos)
- [ ] Lint limpo
- [ ] Sem `any` desnecessário, `@ts-ignore`, `eslint-disable`
- [ ] Nomes claros, sem abreviações obscuras
- [ ] Mudança mínima para o objetivo

## Output
```
## Code Review

**Status:** [Aprovar|Pedir mudanças|Bloquear]

**Críticos (bloqueiam):**
- [ ] ...

**Importantes (pedem mudança):**
- [ ] ...

**Sugestões (opcional):**
- [ ] ...

**Resumo:** [1-2 linhas]
```
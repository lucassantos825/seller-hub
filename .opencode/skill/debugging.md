---
name: debugging
description: Debug sistemático - root cause antes de fix
---

# Skill: Debugging & Error Recovery

Use quando: testes falham, build quebra, regressão, comportamento inesperado.

## Método
1. **Reproduza** — passos mínimos, determinísticos
2. **Isole** — reduza surface area (binário, bisect, feature flag off)
3. **Hipotetize** — 3 causas prováveis, ordenadas por probabilidade
4. **Teste hipóteses** — uma por vez, evidência concreta
5. **Fix mínimo** — só o necessário, reverta se não resolver
6. **Previna** — teste de regressão + observabilidade

## Template de Debug
```markdown
## Debug Session

**Sintoma:** [erro exato, stack trace, comportamento]
**Repro:** [passos 1-2-3]
**Contexto:** [mudança recente, deploy, config]

**Hipóteses:**
1. [mais provável] - teste: [como provar]
2. [média] - teste: [como provar]
3. [menos provável] - teste: [como provar]

**Resultado:** [hipótese confirmada + fix]
**Teste regressão:** [adicionado onde]
```

## Dicas
- `git bisect` para regressões
- Logs → arquivo temp + `grep error` + `tail -50`
- Não chute — prove com dado
- Fix mínimo > refatoração no meio do debug
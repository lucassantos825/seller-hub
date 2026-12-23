---
name: planning
description: Quebra trabalho em tarefas ordenadas e verificáveis
---

# Skill: Planning & Task Breakdown

Use quando tiver spec/requisitos claros e precisar quebrar em tasks implementáveis.

## Princípios
- **Vertical slices** — cada task entrega valor testável (client + server + data + UI)
- **Independentes** — tasks não travam umas nas outras
- **Verificáveis** — cada uma tem critério de "pronto" objetivo
- **Ordenadas** — dependências explícitas, paralelas quando possível

## Template de Task
```markdown
### Task N: [Nome curto]
**Objetivo:** [o que entrega]
**Arquivos:** [lista esperada]
**Validação:** [como provar que funciona - teste, lint, manual]
**Depende de:** [Task X ou "nenhuma"]
**Paralela com:** [Task Y ou "nenhuma"]
```

## Exemplo de Plano (máx 10 tasks)
1. Setup projeto / config base
2. Core module A (puro, testável)
3. Core module B (puro, testável)
4. Integração A+B + testes
5. API/Remote layer
6. UI componente X
7. UI componente Y
8. E2E / playtest
9. Polish / edge cases
10. Docs / ADR
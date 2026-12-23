---
name: orchestrate
description: Inicia fluxo orquestrado: planeja → explore → general → valida
---

# Comando: /orchestrate

Inicia o fluxo completo do modo orquestrador.

## Uso
```
/orchestrate <objetivo>
```

## Exemplo
```
/orchestrate "Criar sistema de autenticação com JWT, login/register, middleware de proteção de rotas"
```

## O que acontece
1. **Build** recebe o objetivo e escreve plano (máx 10 tasks)
2. Para cada task que precisa entender código: delega para **explore**
3. Para cada task de edição: delega para **general** (um por task)
4. Após cada general: valida (lint/typecheck/test)
5. No final: **code-review** do conjunto

## Flags
- `--dry-run` — só mostra o plano, não executa
- `--skill <name>` — carrega skill extra (ex: `--skill roblox-code`)
- `--model <model>` — override do modelo (opus/sonnet)

## Exemplo de resposta do Build
```
## Plano de Orquestração

**Objetivo:** Criar sistema de auth JWT

**Tasks:**
1. Setup: config JWT, types, constants
2. Core: token generation/validation (puro, testável)
3. Core: password hashing (bcrypt/argon2)
4. API: register endpoint + validação
5. API: login endpoint + token issue
6. Middleware: auth guard + role check
7. Tests: unit core + integration API
8. Docs: ADR + README

**Ordem:** 1 → 2,3 (paralelo) → 4,5 (paralelo) → 6 → 7 → 8

**Validação final:** lint + typecheck + test + code-review
```
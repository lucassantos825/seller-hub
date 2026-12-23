# Seller Hub — Hub & Operação para Sellers (Web + PWA)

Plataforma completa de operação e logística para vendedores de **Mercado Livre** e **Shopee**. Inspirada no fluxo de hub/catálogo: conectar conta, puxar catálogo/fornecedor, calcular margem com presets e publicar/acompanhar sem depender de PC local pesado.

## 🚀 Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Recharts
- **Backend/Data**: Supabase (Auth, Postgres + RLS, Edge Functions, Storage)
- **Queue/Webhooks**: Supabase Edge Functions + pg_cron (idempotentes)
- **Segurança**: Tokens OAuth criptografados em repouso (libsodium); nunca expostos no client
- **PWA**: next-pwa + Workbox (offline-first, installável)
- **Testes**: Vitest (unit), Playwright (e2e), Testing Library
- **Monorepo**: Turborepo + pnpm workspaces

## 📦 Estrutura do Monorepo

```
seller-hub/
├── apps/
│   ├── web/                    # Next.js App Router (PWA)
│   └── edge-functions/         # Supabase Edge Functions
│       ├── ml-webhook/
│       ├── shopee-webhook/
│       ├── telegram-webhook/
│       ├── ml-refresh/
│       ├── sync-worker/
│       └── margin-worker/
├── packages/
│   ├── shared/                 # Types, constants, utils, crypto
│   ├── margin-engine/          # Pure margin calculation library
│   ├── ml-client/              # Mercado Livre API client
│   └── shopee-client/          # Shopee API client
├── supabase/
│   ├── migrations/             # SQL migrations (001-009)
│   └── config.toml
├── tasks/
│   ├── plan.md                 # Implementation plan
│   └── todo.md                 # Task checklist
├── SPEC.md                     # Specification
├── DEPLOY.md                   # Deploy guide
├── .env.example                # Environment variables template
└── turbo.json                  # Turborepo pipeline
```

## ✨ Módulos (V1)

| Módulo | Descrição |
|--------|-----------|
| **Dashboard** | KPIs tempo real: faturamento, lucro líquido, pedidos pendentes, SLA despacho, alertas reputação/estoque |
| **Catálogo** | Produtos base (SKU, CMV, variações, fotos) + mapeamento MLB/Shopee item_id |
| **Precificação** | 3 presets (Rápido 10%, Equilibrado 20%, Margem Alta 35%) + drawer de publicação em lote |
| **Pedidos** | Fila unificada ML + Shopee, status envio, rastreio, alertas SLA |
| **Previsão de Lucro** | Motor: `Preço - Comissão - Tarifa - Frete - Imposto - CMV - Ads = Lucro` + trava margem mínima |
| **Estúdio de IA** | Títulos SEO, fichas técnicas, descrições, respostas — **sempre com revisão humana** |
| **Ads & Cupons** | Painel ROAS/ACOS, campanhas, cupons (stub/manual mode) |
| **Notas Automáticas** | Arquitetura NF-e/NFC-e (V2, desacoplada) |
| **Telegram** | Webhooks para alertas: venda, ruptura, reclamação, SLA |
| **Integrações** | OAuth ML (callback, refresh auto, webhooks) + base Shopee, multi-loja, RBAC |
| **Perfil/Ajuda** | Dados conta, preferências, checklist anti-ban, FAQs |

## 🛠️ Desenvolvimento Local

### Pré-requisitos
- Node.js 20+
- pnpm 9+
- Supabase CLI (`pnpm add -g supabase`)

### Setup
```bash
# 1. Clone e instale
git clone <repo>
cd seller-hub
pnpm install

# 2. Configure variáveis
cp .env.example .env.local
# Edite .env.local com suas chaves

# 3. Inicie Supabase local
pnpm supabase start

# 4. Aplique migrações
pnpm db:push

# 5. Gere types
pnpm db:generate

# 6. Inicie dev
pnpm dev
```

Acesse: http://localhost:3000 | Supabase Studio: http://localhost:54323

### Comandos Úteis
```bash
# Testes
pnpm test           # Unit (Vitest)
pnpm test:e2e       # E2E (Playwright)
pnpm test:coverage  # Coverage report

# Qualidade
pnpm lint
pnpm typecheck
pnpm format

# Build
pnpm build

# Database
pnpm db:generate    # Types TypeScript
pnpm db:push        # Migrações local
pnpm db:migrate     # Migrações pendentes

# Supabase
pnpm supabase start
pnpm supabase stop
pnpm supabase functions deploy
```

## 🧪 Testes

- **Unit (80%)**: `packages/margin-engine`, `packages/*/src`, `apps/web/src/lib`
- **Integration (15%)**: Edge Functions webhook handlers
- **E2E (5%)**: Fluxos críticos (OAuth → catalog → margin → publish → order)

```bash
# Rodar tudo
pnpm test && pnpm test:e2e

# Coverage alvo
# margin-engine: ≥95%
# packages: ≥80%
# app: ≥60%
```

## 📊 Motor de Margem (packages/margin-engine)

```typescript
import { calculateMargin, calculateMarginWithPreset } from '@seller-hub/margin-engine';

// Cálculo direto
const result = calculateMargin({
  price: 100,
  commissionPct: 0.16,
  fixedFee: 5,
  shippingCost: 15,
  taxPct: 0.04,
  cogs: 40,
  adsCost: 5,
  minMarginPct: 0.20,
});

// Com preset (Rápido | Equilibrado | Margem Alta)
const result = calculateMarginWithPreset({
  price: 100,
  cogs: 40,
  preset: 'equilibrado',
  channel: 'mercadolivre',
});
```

**Resultado:**
```typescript
{
  grossProfit: 15,        // Lucro líquido
  netMargin: 0.15,        // 15%
  meetsMinMargin: false,  // Abaixo de 20%
  breakdown: { ... },     // Detalhamento de custos
  suggestedPrice: 108.33  // Preço para atingir margem mínima
}
```

## 🔐 Segurança

- **Tokens OAuth**: Criptografados com `libsodium` (XSalsa20-Poly1305) antes de salvar no Postgres
- **RLS**: Row Level Security em **todas** as tabelas (isolamento por loja/usuário)
- **Webhooks**: Validação HMAC + idempotência via unique constraint (`idempotency_key`)
- **Secrets**: Nunca no client; apenas em Edge Functions (Supabase Vault/ENV)
- **Headers**: CSP, HSTS, X-Frame-Options, X-Content-Type-Options

## 🚀 Deploy

Ver guia completo: **[DEPLOY.md](./DEPLOY.md)**

Resumo:
1. **Supabase**: Projeto + migrações + Edge Functions + Secrets + Cron
2. **ML/Shopee**: Apps criados, callbacks configurados, webhooks apontando para Supabase
3. **Vercel**: Conectar repo, variáveis de ambiente, deploy
4. **Domínio**: Custom domain + SSL automático
5. **PWA**: Service Worker automático via `next-pwa`

## 📋 Roadmap (V2+)

- [ ] NF-e/NFC-e gateway integration
- [ ] Shopee API parity completa
- [ ] Ads API integration (ML Product Ads, Shopee Ads)
- [ ] Telegram/Instagram workers completos
- [ ] RBAC avançado (roles granulares)
- [ ] Multi-currency
- [ ] App nativo (Capacitor/React Native)
- [ ] Multi-tenant SaaS billing

## 🤝 Contribuindo

1. Fork o repo
2. Crie branch: `git checkout -b feature/minha-feature`
3. Commit atomicamente: `git commit -m "feat: descrição clara"`
4. Push e abra PR
5. CI deve passar: `typecheck`, `lint`, `test`, `build`

## 📄 Licença

MIT License — veja [LICENSE](LICENSE)

---

**Desenvolvido com ❤️ para sellers brasileiros escalarem no Mercado Livre e Shopee.**
# Spec: Hub & Operação para Sellers (Web + PWA) — V1

## Objective
Build a complete cloud-first monorepo for marketplace sellers (Mercado Livre & Shopee) to connect accounts, pull catalogs, calculate margins with presets, publish listings, and track orders — all without heavy local PC dependency. PWA-ready, deployable on Vercel/Supabase.

**Target users:** Mercado Livre & Shopee sellers managing 100-5000 SKUs across multiple stores.
**Success criteria:** MVP functional with OAuth ML + Shopee, catalog sync, margin engine (3 presets), unified order queue, and PWA shell — all type-safe, tested, and deployable.

---

## Capability Map

| Module ID | Responsibility | Depends On |
|-----------|----------------|------------|
| `core-infra` | Monorepo setup, Supabase client, auth, RLS, env config | — |
| `ml-oauth` | Mercado Livre OAuth (callback, refresh, webhook receiver, idempotency) | `core-infra` |
| `shopee-oauth` | Shopee OAuth base + webhook receiver | `core-infra` |
| `stores-rbac` | Multi-store, permissions, roles | `core-infra` |
| `catalog` | Base products (SKU, CMV, variations, photos), channel mapping (MLB, Shopee item_id) | `core-infra`, `stores-rbac` |
| `margin-engine` | Profit calc per SKU/listing: Price - Commission - FixedFee/Shipping - Tax - COGS - Ads = Net Profit + min-margin guard | `core-infra`, `catalog` |
| `pricing-presets` | 3 presets (Rápido, Equilibrado, Margem alta) + batch publish flow | `catalog`, `margin-engine` |
| `orders-unified` | Unified ML + Shopee order queue, shipment status, tracking, SLA alerts | `core-infra`, `stores-rbac`, `ml-oauth`, `shopee-oauth` |
| `dashboard` | Real-time KPIs: revenue, net profit, pending orders, dispatch SLA, reputation/stock alerts | `core-infra`, `orders-unified`, `margin-engine` |
| `ai-studio` | SEO titles, specs, descriptions, replies — **human review gate before publish** | `core-infra`, `catalog` |
| `ads-coupons` | ROAS/ACOS panel, campaigns, coupons (stub/service layer ready for API + manual mode) | `core-infra`, `catalog` |
| `notas-auto` | NF-e/NFC-e architecture + UI (Phase 2, decoupled) | `core-infra` |
| `telegram-instagram` | Telegram webhooks/workers (sale, stockout, complaint) + Instagram creative queue | `core-infra`, `orders-unified` |
| `profile-help` | Account data, preferences, anti-ban checklist, FAQs | `core-infra` |
| `pwa-shell` | Next.js PWA config, service worker, offline-first patterns | `core-infra` |

**Build order:**
`core-infra` → `ml-oauth`, `shopee-oauth`, `stores-rbac` → `catalog` → `margin-engine` → `pricing-presets` → `orders-unified` → `dashboard` → `ai-studio`, `ads-coupons`, `telegram-instagram`, `notas-auto`, `profile-help` → `pwa-shell`

---

## Tech Stack
- **Frontend:** Next.js 14 (App Router), TypeScript 5+, Tailwind CSS 3.4, Recharts 2.12
- **Backend/Data:** Supabase (Auth, Postgres + RLS, Edge Functions, Storage)
- **Queue/Webhooks:** Supabase Edge Functions + pg_cron or external queue (idempotent)
- **Security:** `libsodium`/`tweetnacl` for token encryption at rest; never expose secrets client-side
- **Testing:** Vitest (unit), Playwright (e2e), Testing Library (components)
- **Lint/Format:** ESLint + Prettier + TypeScript strict
- **Deploy:** Vercel (frontend + Edge Functions), Supabase (DB + Auth + Storage)

---

## Commands
```bash
# Install
pnpm install

# Dev
pnpm dev                    # Next.js dev server
pnpm supabase start         # Local Supabase stack

# Test
pnpm test                   # Vitest unit tests
pnpm test:e2e               # Playwright e2e
pnpm test:coverage          # Coverage report

# Lint/Typecheck
pnpm lint                   # ESLint
pnpm typecheck              # tsc --noEmit
pnpm format                 # Prettier --write

# Build
pnpm build                  # Next.js production build

# Database
pnpm db:generate            # Supabase types generation
pnpm db:push                # Push migrations to local
pnpm db:migrate             # Run migrations
```

---

## Project Structure
```
seller-hub/
├── apps/
│   ├── web/                    # Next.js App Router (PWA)
│   │   ├── src/
│   │   │   ├── app/            # Routes (dashboard, catalog, orders, etc.)
│   │   │   ├── components/     # Shared UI components
│   │   │   ├── lib/            # Utilities, hooks, Supabase client
│   │   │   ├── hooks/          # React hooks
│   │   │   ├── types/          # Shared TypeScript types
│   │   │   └── styles/         # Global styles, Tailwind config
│   │   ├── public/             # Static assets, manifest, SW
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   └── edge-functions/         # Supabase Edge Functions (webhooks, workers)
│       ├── ml-webhook/
│       ├── shopee-webhook/
│       ├── telegram-webhook/
│       ├── margin-worker/
│       └── sync-worker/
├── packages/
│   ├── shared/                 # Shared types, constants, utilities
│   │   ├── types/
│   │   ├── constants/
│   │   └── utils/
│   ├── margin-engine/          # Pure margin calculation library (testable)
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── presets.ts
│   │   │   └── types.ts
│   │   └── tests/
│   ├── ml-client/              # Mercado Livre API client
│   │   ├── src/
│   │   └── tests/
│   └── shopee-client/          # Shopee API client
│       ├── src/
│       └── tests/
├── supabase/
│   ├── migrations/             # SQL migrations
│   ├── seed/                   # Seed data
│   └── config.toml
├── .env.example
├── pnpm-workspace.yaml
├── package.json
├── turbo.json                  # Turborepo config
├── tsconfig.base.json
└── README.md
```

---

## Code Style
```typescript
// Example: Margin engine - pure, testable, no side effects
export type PricingPreset = 'rapido' | 'equilibrado' | 'margem-alta';

export interface MarginInput {
  price: number;           // Preço de venda
  commissionPct: number;   // Comissão % (ex: 0.16 = 16%)
  fixedFee: number;        // Tarifa fixa
  shippingCost: number;    // Custo de frete
  taxPct: number;          // Imposto % (ex: 0.04 = 4%)
  cogs: number;            // CMV
  adsCost?: number;        // Custo de ads (opcional)
  minMarginPct: number;    // Margem mínima exigida (ex: 0.15 = 15%)
}

export interface MarginResult {
  grossProfit: number;     // Preço - Comissão - Tarifa fixa - Frete - Imposto - CMV - Ads
  netMargin: number;       // grossProfit / price
  meetsMinMargin: boolean; // netMargin >= minMarginPct
  breakdown: {
    commission: number;
    fixedFee: number;
    shipping: number;
    tax: number;
    cogs: number;
    ads: number;
  };
}

export function calculateMargin(input: MarginInput): MarginResult {
  const { price, commissionPct, fixedFee, shippingCost, taxPct, cogs, adsCost = 0, minMarginPct } = input;
  const commission = price * commissionPct;
  const tax = price * taxPct;
  const grossProfit = price - commission - fixedFee - shippingCost - tax - cogs - adsCost;
  const netMargin = price > 0 ? grossProfit / price : 0;
  return {
    grossProfit,
    netMargin,
    meetsMinMargin: netMargin >= minMarginPct,
    breakdown: { commission, fixedFee, shipping: shippingCost, tax, cogs, ads: adsCost },
  };
}
```

---

## Testing Strategy
- **Unit (80%):** `packages/margin-engine`, `packages/ml-client`, `packages/shopee-client`, `packages/shared/utils` — Vitest, fast, no I/O
- **Integration (15%):** Edge Functions webhook handlers, Supabase RPC calls — Vitest with test DB
- **E2E (5%):** Critical user flows: OAuth connect → catalog sync → margin calc → publish → order appears — Playwright
- **Coverage target:** ≥80% on `margin-engine`, ≥60% on packages, ≥40% on app

---

## Boundaries

### Always Do
- Run `pnpm typecheck && pnpm lint && pnpm test` before every commit
- Validate all external input at API boundaries (Zod schemas)
- Encrypt OAuth tokens at rest (libsodium)
- Use RLS on all Supabase tables
- Parameterize all SQL queries
- Idempotent webhook processing with unique constraints

### Ask First
- Database schema changes (new tables, columns, RLS policies)
- Adding new external dependencies (npm packages)
- Changing CI/CD config or Vercel/Supabase project settings
- Modifying auth flows or token storage

### Never Do
- Commit secrets (`.env*`, keys, tokens) to git
- Log sensitive data (tokens, PII, full card numbers)
- Disable security headers (CSP, HSTS, X-Frame-Options)
- Use `eval()` or `dangerouslySetInnerHTML` with user data
- Store auth tokens in localStorage
- Expose stack traces to users
- Skip tests to "go faster"

---

## Success Criteria (V1)
- [ ] Monorepo builds and deploys to Vercel + Supabase local
- [ ] ML OAuth: connect store, auto-refresh tokens, receive webhook (order created)
- [ ] Shopee OAuth base: connect store, webhook receiver stub
- [ ] Catalog: CRUD base products, map to ML/Shopee listings
- [ ] Margin engine: 3 presets calculate correctly, unit tests pass
- [ ] Pricing drawer: apply preset, see preview, batch publish stub
- [ ] Orders: unified queue shows ML + Shopee orders, SLA countdown
- [ ] Dashboard: KPIs render from real data
- [ ] PWA: service worker registered, works offline for cached routes
- [ ] All `pnpm typecheck && lint && test` pass

---

## Out of Scope (Deferred to V2)
- NF-e/NFC-e emission gateway integration (stub only)
- Full Shopee API parity (only OAuth + webhook base in V1)
- Ads API integration (service layer stub only)
- Telegram/Instagram workers (webhook receivers only)
- Advanced RBAC (basic owner/member only)
- Multi-currency support
- Native mobile app (Capacitor/React Native)

---

## Open Questions
1. **Supabase project:** Use existing or create new? Need project ref for config.
2. **ML App credentials:** Client ID/Secret for OAuth — will be provided via env?
3. **Shopee partner ID/key:** Available for V1 or defer?
4. **Encryption key management:** `libsodium` key stored in Vault or env?
5. **PWA push notifications:** Required in V1 or V2?
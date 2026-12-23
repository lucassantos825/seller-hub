# Implementation Plan: Seller Hub V1

Source spec: SPEC.md + spec/capability-map.md

## Overview
Build a cloud-first monorepo for Mercado Livre & Shopee sellers with OAuth, catalog sync, margin engine, unified orders, dashboard, and PWA shell. 15 modules in dependency order, delivered in vertical slices.

## Architecture Decisions
- **Monorepo:** Turborepo + pnpm workspaces for shared packages (margin-engine, ml-client, shopee-client, shared)
- **Auth:** Supabase Auth (email/password + OAuth providers) + custom ML/Shopee OAuth flows
- **Database:** Postgres with RLS on all tables; encryption at rest for tokens via `pgcrypto` + app-layer libsodium
- **Webhooks:** Supabase Edge Functions with idempotency keys (unique constraint on `webhook_events.idempotency_key`)
- **PWA:** next-pwa with Workbox, cache-first for static, network-first for API
- **UI:** Tailwind + shadcn/ui-inspired components (built in-house, no external dep), Recharts for KPIs

## Task List

### Phase 1: Foundation (core-infra)

#### Task 1: Monorepo scaffold + tooling
**Description:** Create Turborepo monorepo with pnpm workspaces, TypeScript config, ESLint, Prettier, Vitest, Playwright configs.
**Acceptance criteria:**
- [ ] `pnpm install` works in root and all packages
- [ ] `pnpm build` succeeds (no-op initially)
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` commands exist
- [ ] Turborepo pipeline defined for build/test/lint
**Verification:**
- [ ] `pnpm typecheck && pnpm lint && pnpm test` all pass
**Dependencies:** None
**Files:** `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `.eslintrc.cjs`, `.prettierrc`, `vitest.config.ts`, `playwright.config.ts`
**Scope:** Medium

#### Task 2: Supabase local + types + client
**Description:** Configure Supabase local dev, generate TypeScript types, create typed Supabase client (server + browser).
**Acceptance criteria:**
- [ ] `pnpm supabase start` runs local stack
- [ ] `pnpm db:generate` produces `types/supabase.ts`
- [ ] `src/lib/supabase/client.ts` (browser) and `server.ts` (SSR) export typed clients
- [ ] Auth helpers for SSR (cookies)
**Verification:**
- [ ] `pnpm db:generate` succeeds, types import cleanly
- [ ] Client can query `auth.users` in dev
**Dependencies:** Task 1
**Files:** `supabase/config.toml`, `apps/web/src/lib/supabase/client.ts`, `apps/web/src/lib/supabase/server.ts`, `apps/web/src/lib/supabase/middleware.ts`
**Scope:** Medium

#### Task 3: Database schema (migrations) — core tables
**Description:** Create SQL migrations for: `stores`, `store_tokens` (encrypted), `profiles`, `roles`, `webhook_events`, `products`, `product_variants`, `product_images`, `listings`, `orders`, `order_items`, `margin_presets`.
**Acceptance criteria:**
- [ ] All tables have RLS policies (owner/member access)
- [ ] `store_tokens.access_token_enc`, `refresh_token_enc` use `pgcrypto` + app-layer encryption
- [ ] `webhook_events` has unique `idempotency_key` + `processed_at`
- [ ] Indexes on FKs and common query paths
- [ ] `pnpm db:push` applies cleanly
**Verification:**
- [ ] `pnpm db:push` succeeds, Supabase Studio shows tables
- [ ] RLS blocks cross-store access in SQL test
**Dependencies:** Task 2
**Files:** `supabase/migrations/001_core_schema.sql`, `supabase/migrations/002_rls_policies.sql`, `supabase/migrations/003_indexes.sql`
**Scope:** Large

#### Task 4: Encryption utility (libsodium)
**Description:** Implement `packages/shared/src/crypto.ts` with `encrypt()`, `decrypt()` using `libsodium-wrappers` (or `tweetnacl`), key from env.
**Acceptance criteria:**
- [ ] `encrypt(plaintext)` → base64 ciphertext + nonce
- [ ] `decrypt(ciphertext, nonce)` → plaintext
- [ ] Unit tests: round-trip, wrong key fails, tampered ciphertext fails
- [ ] Key rotation strategy documented (re-encrypt on key change)
**Verification:**
- [ ] `pnpm test packages/shared` passes
**Dependencies:** Task 1
**Files:** `packages/shared/src/crypto.ts`, `packages/shared/tests/crypto.test.ts`
**Scope:** Small

#### Task 5: Auth UI + SSR middleware
**Description:** Login/signup pages, protected route middleware, session handling, logout.
**Acceptance criteria:**
- [ ] `/login`, `/signup` pages with email/password + OAuth buttons (ML, Shopee placeholders)
- [ ] Middleware refreshes session, redirects unauthenticated to `/login`
- [ ] User profile in header with logout
- [ ] Works in dev + preview deploy
**Verification:**
- [ ] Manual: sign up → email confirm → login → access `/dashboard`
- [ ] `pnpm test:e2e` auth flow passes
**Dependencies:** Task 2
**Files:** `apps/web/src/app/login/page.tsx`, `apps/web/src/app/signup/page.tsx`, `apps/web/src/middleware.ts`, `apps/web/src/components/auth/`
**Scope:** Medium

---

### Checkpoint: Foundation
- [ ] `pnpm typecheck && pnpm lint && pnpm test` all pass
- [ ] Local Supabase runs, migrations apply, RLS works
- [ ] Auth flow works end-to-end

---

### Phase 2: Integrations (ml-oauth, shopee-oauth, stores-rbac)

#### Task 6: Mercado Livre OAuth — callback + token storage
**Description:** Implement `/api/auth/ml/callback` route: exchange code → tokens, encrypt + store in `store_tokens`, associate with `stores`.
**Acceptance criteria:**
- [ ] Callback validates `state` param (CSRF)
- [ ] Tokens encrypted via `packages/shared/crypto` before insert
- [ ] Upsert on `store_tokens` (unique on `store_id, provider`)
- [ ] Redirect to `/integrations` with success toast
**Verification:**
- [ ] Unit test: callback handler with mocked ML response
- [ ] Integration test: full flow with test ML app (or mocked)
**Dependencies:** Task 3, Task 4
**Files:** `apps/web/src/app/api/auth/ml/callback/route.ts`, `apps/web/src/lib/ml/oauth.ts`
**Scope:** Medium

#### Task 7: ML token auto-refresh + scheduler
**Description:** Edge Function / cron job that refreshes expired `access_token` using `refresh_token`, updates encrypted row.
**Acceptance criteria:**
- [ ] Runs every 30 min (pg_cron or Vercel Cron)
- [ ] Only refreshes tokens where `expires_at < now() + 5min`
- [ ] Logs success/failure to `webhook_events` for audit
- [ ] Handles revoked tokens (marks store as disconnected)
**Verification:**
- [ ] Unit test: refresh logic with mocked ML response
- [ ] Manual: expire token in DB → wait → verify refreshed
**Dependencies:** Task 6
**Files:** `apps/edge-functions/ml-refresh/index.ts`, `supabase/migrations/004_cron_jobs.sql`
**Scope:** Medium

#### Task 8: ML Webhook receiver + idempotency
**Description:** Edge Function `/functions/v1/ml-webhook` receiving `orders`, `items`, `questions` topics. Validates HMAC, checks idempotency key, stores event, queues processing.
**Acceptance criteria:**
- [ ] Validates `X-Signature` HMAC (ML secret from env)
- [ ] Extracts `resource_id` + `topic` as idempotency key
- [ ] `INSERT ... ON CONFLICT (idempotency_key) DO NOTHING` → skip duplicates
- [ ] Returns 200 immediately, processes async
- [ ] Handles `orders` topic: creates/updates `orders` + `order_items`
**Verification:**
- [ ] Unit test: HMAC validation, idempotency deduplication
- [ ] Integration: send test webhook → verify order created
**Dependencies:** Task 3, Task 6
**Files:** `apps/edge-functions/ml-webhook/index.ts`, `apps/web/src/lib/ml/webhook.ts`
**Scope:** Medium

#### Task 9: Shopee OAuth base + webhook receiver
**Description:** `/api/auth/shopee/callback` (partner auth), token storage, webhook receiver stub for `ORDER_CREATE`, `ITEM_UPDATE`.
**Acceptance criteria:**
- [ ] Callback exchanges code → tokens, encrypts, stores
- [ ] Webhook validates signature, idempotency key, stores event
- [ ] Stub handlers log payload, return 200
- [ ] Ready for full implementation in V2
**Verification:**
- [ ] Unit tests for callback + webhook validation
**Dependencies:** Task 3, Task 4
**Files:** `apps/web/src/app/api/auth/shopee/callback/route.ts`, `apps/edge-functions/shopee-webhook/index.ts`
**Scope:** Medium

#### Task 10: Stores CRUD + RBAC (owner/member)
**Description:** UI + API for managing stores: create, list, disconnect. Roles: `owner` (full), `member` (read orders/catalog, no settings).
**Acceptance criteria:**
- [ ] `/integrations` page: connect ML, connect Shopee, list connected stores
- [ ] RLS: members see only their stores' data
- [ ] API: `POST /api/stores`, `GET /api/stores`, `DELETE /api/stores/:id`
- [ ] Disconnect revokes tokens, marks store inactive
**Verification:**
- [ ] `pnpm test` store API + RLS tests
- [ ] Manual: create 2 stores, switch between them
**Dependencies:** Task 3, Task 5
**Files:** `apps/web/src/app/integrations/page.tsx`, `apps/web/src/app/api/stores/`, `supabase/migrations/005_stores_rbac.sql`
**Scope:** Medium

---

### Checkpoint: Integrations
- [ ] ML OAuth: connect → callback → tokens stored encrypted → auto-refresh works
- [ ] ML webhook: receives order → creates order in DB idempotently
- [ ] Shopee OAuth base + webhook stub working
- [ ] Stores UI functional with RBAC

---

### Phase 3: Catalog + Margin Engine

#### Task 11: Margin engine package (pure TS)
**Description:** Implement `packages/margin-engine/src/index.ts` with `calculateMargin()`, 3 presets, types, comprehensive unit tests.
**Acceptance criteria:**
- [ ] `calculateMargin(input)` returns correct `grossProfit`, `netMargin`, `meetsMinMargin`, `breakdown`
- [ ] Presets: `rapido` (minMargin 10%), `equilibrado` (20%), `margem-alta` (35%)
- [ ] Preset applies default commission/fixedFee/shipping/tax per channel
- [ ] Tests cover: normal, zero price, negative margin, preset overrides, edge cases
- [ ] 100% coverage on `margin-engine`
**Verification:**
- [ ] `pnpm test packages/margin-engine` → all pass, coverage ≥95%
**Dependencies:** Task 1
**Files:** `packages/margin-engine/src/index.ts`, `packages/margin-engine/src/presets.ts`, `packages/margin-engine/src/types.ts`, `packages/margin-engine/tests/index.test.ts`
**Scope:** Medium

#### Task 12: Catalog CRUD (base products + variants + images)
**Description:** UI + API for products: SKU, name, CMV, variations (size/color), photos (Supabase Storage), active/inactive.
**Acceptance criteria:**
- [ ] `/catalog` page: table with search, filter, pagination
- [ ] Create/edit drawer: SKU, name, CMV, variants grid, image upload (drag-drop)
- [ ] Images uploaded to Supabase Storage bucket `product-images`, public URLs stored
- [ ] API: `GET/POST/PATCH/DELETE /api/products`, `GET/POST /api/products/:id/variants`
- [ ] RLS: store-scoped
**Verification:**
- [ ] `pnpm test` product API tests
- [ ] Manual: create product with 3 variants + 5 images
**Dependencies:** Task 3, Task 10
**Files:** `apps/web/src/app/catalog/page.tsx`, `apps/web/src/app/api/products/`, `apps/web/src/components/catalog/`, `supabase/migrations/006_catalog.sql`
**Scope:** Large

#### Task 13: Channel mapping (MLB + Shopee item_id)
**Description:** Map base product/variant → `listings` table with `channel` ('mercadolivre'|'shopee'), `external_id`, `status`, `sync_status`.
**Acceptance criteria:**
- [ ] Catalog row shows "Mapear no ML" / "Mapear na Shopee" actions
- [ ] Mapping drawer: search ML/Shopee listings (API), link to variant
- [ ] `listings` table: unique on `(store_id, channel, external_id)`
- [ ] Sync status: `pending`, `synced`, `error`, `out_of_sync`
**Verification:**
- [ ] Manual: map 2 variants to ML, 1 to Shopee
- [ ] `pnpm test` listing API tests
**Dependencies:** Task 12
**Files:** `apps/web/src/components/catalog/MappingDrawer.tsx`, `apps/web/src/app/api/listings/`, `supabase/migrations/007_listings.sql`
**Scope:** Medium

#### Task 14: Pricing drawer + preset preview + batch publish stub
**Description:** Drawer opens from catalog: shows margin calc for each variant with 3 preset tabs, live preview, "Publicar lote" button (stubs API call).
**Acceptance criteria:**
- [ ] Drawer lists selected variants with current price, CMV
- [ ] 3 tabs: Rápido / Equilibrado / Margem alta → shows calculated price, margin, profit
- [ ] User can override price manually → recalculates instantly
- [ ] "Publicar lote" calls `/api/listings/batch-publish` (stub returns 202)
- [ ] Warning badge if `meetsMinMargin === false`
**Verification:**
- [ ] Unit test: margin engine integration with presets
- [ ] Manual: select 3 variants → switch presets → see numbers change
**Dependencies:** Task 11, Task 13
**Files:** `apps/web/src/components/catalog/PricingDrawer.tsx`, `apps/web/src/app/api/listings/batch-publish/route.ts`
**Scope:** Medium

---

### Checkpoint: Catalog + Margin
- [ ] Margin engine 100% tested, 3 presets mathematically correct
- [ ] Catalog CRUD + images working
- [ ] Channel mapping functional
- [ ] Pricing drawer shows live calculations, batch publish stubbed

---

### Phase 4: Orders + Dashboard

#### Task 15: Unified orders queue
**Description:** `/orders` page: merged ML + Shopee orders, filters (status, store, date, SLA risk), pagination, row actions (view, print label, mark shipped).
**Acceptance criteria:**
- [ ] Table columns: Order ID, Channel, Store, Buyer, Total, Status, SLA (countdown), Actions
- [ ] Status badges: `pending` (yellow), `paid` (blue), `shipped` (green), `delivered` (gray), `cancelled` (red)
- [ ] SLA column: shows hours left, red when < 4h, flashing when < 1h
- [ ] "Marcar como enviado" → opens modal with tracking input → calls stub API
- [ ] Real-time updates via Supabase Realtime on `orders` table
**Verification:**
- [ ] `pnpm test` orders API + Realtime subscription test
- [ ] Manual: webhook creates order → appears in queue → mark shipped
**Dependencies:** Task 8, Task 9, Task 10
**Files:** `apps/web/src/app/orders/page.tsx`, `apps/web/src/components/orders/`, `apps/web/src/app/api/orders/`
**Scope:** Large

#### Task 16: Dashboard KPIs
**Description:** `/dashboard` page: 5 KPI cards (Receita 30d, Lucro líquido 30d, Pedidos pendentes, SLA risco, Alertas reputação/estoque) + Recharts mini-charts (daily revenue, margin trend).
**Acceptance criteria:**
- [ ] KPI cards fetch from Supabase RPCs (server-side aggregation)
- [ ] Recharts: line chart (daily revenue 30d), bar chart (margin by preset)
- [ ] "Pedidos pendentes" links to `/orders?status=paid`
- [ ] "SLA risco" counts orders with < 4h dispatch left
- [ ] Alerts: stock < 5 (from variants), reputation < 90% (placeholder)
- [ ] Date range picker (7d, 30d, 90d, custom)
**Verification:**
- [ ] Manual: verify numbers match orders + margin engine
- [ ] `pnpm test:e2e` dashboard loads
**Dependencies:** Task 11, Task 15
**Files:** `apps/web/src/app/dashboard/page.tsx`, `apps/web/src/components/dashboard/`, `supabase/migrations/008_dashboard_rpcs.sql`
**Scope:** Medium

---

### Checkpoint: Orders + Dashboard
- [ ] Unified orders queue real-time, SLA countdown works
- [ ] Dashboard KPIs accurate, charts render
- [ ] All tests pass

---

### Phase 5: AI Studio + Ads + Telegram + Profile (Parallelizable)

#### Task 17: AI Studio — generate + human review gate
**Description:** `/ai-studio` page: select product/variant → generate title, specs, description, reply templates → **review step** → approve → save to product.
**Acceptance criteria:**
- [ ] Input: product data + keywords + tone
- [ ] Output: 3 title options, specs table, HTML description, 3 reply templates
- [ ] Review step: side-by-side diff (current vs generated), approve/reject per field
- [ ] Approved content saved to `products.ai_generated_content` JSONB
- [ ] Stub: calls `/api/ai/generate` (returns mock data for V1)
**Verification:**
- [ ] Manual: generate → review → approve → verify saved
**Dependencies:** Task 12
**Files:** `apps/web/src/app/ai-studio/page.tsx`, `apps/web/src/components/ai-studio/`, `apps/web/src/app/api/ai/generate/route.ts`
**Scope:** Medium

#### Task 18: Ads & Coupons — service layer stub + UI
**Description:** `/ads` page: ROAS/ACOS cards (mock data), campaigns table (stub), coupons CRUD (manual mode only).
**Acceptance criteria:**
- [ ] Service interface `AdsService` with `getMetrics()`, `createCampaign()`, `createCoupon()`
- [ ] Mock implementation returns realistic fake data
- [ ] UI: metric cards, campaign list, coupon form (code, discount, valid dates)
- [ ] Ready for ML/Shopee Ads API integration in V2
**Verification:**
- [ ] Manual: create coupon → appears in list
**Dependencies:** Task 12
**Files:** `packages/shared/src/ads/types.ts`, `packages/shared/src/ads/service.ts`, `apps/web/src/app/ads/page.tsx`
**Scope:** Small

#### Task 19: Telegram webhook receiver + worker stub
**Description:** Edge Function `/functions/v1/telegram-webhook` receives updates, verifies secret, stores in `telegram_events`. Worker stub processes `message` (alerts) and `callback_query` (actions).
**Acceptance criteria:**
- [ ] Validates `X-Telegram-Bot-Api-Secret-Token`
- [ ] Idempotent on `update_id`
- [ ] Stores raw payload for debugging
- [ ] Worker stub: logs message, no-op
**Verification:**
- [ ] Unit test: signature validation, idempotency
**Dependencies:** Task 3
**Files:** `apps/edge-functions/telegram-webhook/index.ts`, `supabase/migrations/009_telegram.sql`
**Scope:** Small

#### Task 20: Profile + Help Center
**Description:** `/profile` page: account info, preferences (notifications, theme), connected stores. `/help` page: FAQ accordion, anti-ban checklist (ML/Shopee), contact form.
**Acceptance criteria:**
- [ ] Profile: edit name, email, password, 2FA placeholder
- [ ] Preferences: email/Telegram toggles per event type
- [ ] Help: searchable FAQ, checklist with checkmarks persisted
- [ ] Anti-ban: ML (respeitar SLA, não duplicar anúncios, responder perguntas), Shopee equivalents
**Verification:**
- [ ] Manual: edit profile → save → verify
- [ ] `pnpm test` preferences API
**Dependencies:** Task 5
**Files:** `apps/web/src/app/profile/page.tsx`, `apps/web/src/app/help/page.tsx`, `apps/web/src/components/profile/`, `apps/web/src/components/help/`
**Scope:** Medium

---

### Checkpoint: AI/Ads/Telegram/Profile
- [ ] AI Studio generates + review gate works
- [ ] Ads/Coupons UI functional (mock)
- [ ] Telegram webhook receives + stores
- [ ] Profile + Help complete

---

### Phase 6: PWA + Polish + Deploy

#### Task 21: PWA configuration
**Description:** Add `next-pwa` with Workbox: service worker, manifest, offline fallback, cache strategies.
**Acceptance criteria:**
- [ ] `manifest.json`: name, icons, theme_color, display: standalone
- [ ] SW: cache-first for static, network-first for API, stale-while-revalidate for pages
- [ ] Offline page: shows cached dashboard + "Você está offline" banner
- [ ] Install prompt works on mobile/desktop
- [ ] `pnpm build` generates SW, no console errors
**Verification:**
- [ ] Lighthouse PWA score ≥ 90
- [ ] Manual: install → open offline → dashboard loads (cached)
**Dependencies:** Task 1
**Files:** `apps/web/next.config.ts`, `apps/web/public/manifest.json`, `apps/web/public/offline.html`, `apps/web/src/app/layout.tsx` (PWA meta)
**Scope:** Medium

#### Task 22: .env.example + deploy docs
**Description:** Complete `.env.example` with all required vars, `DEPLOY.md` with Vercel + Supabase steps.
**Acceptance criteria:**
- [ ] `.env.example` has: Supabase URL/keys, ML client ID/secret, Shopee partner ID/key, encryption key, Telegram bot token, AI API key
- [ ] `DEPLOY.md`: create Supabase project, run migrations, configure Vercel, add env vars, enable cron, test webhooks
- [ ] GitHub Actions CI: typecheck + lint + test + build
**Verification:**
- [ ] Fresh clone → `pnpm install` → fill `.env` → `pnpm dev` works
- [ ] CI passes on push
**Dependencies:** Task 1
**Files:** `.env.example`, `DEPLOY.md`, `.github/workflows/ci.yml`
**Scope:** Small

#### Task 23: Final integration test + cleanup
**Description:** Full E2E flow: signup → connect ML store → webhook creates order → catalog product → margin calc → pricing drawer → publish stub → order appears → dashboard updates.
**Acceptance criteria:**
- [ ] `pnpm test:e2e` critical path passes
- [ ] No console errors in dev
- [ ] `pnpm build` succeeds
- [ ] All TODO comments resolved or tracked
**Verification:**
- [ ] Run full test suite, verify green
**Dependencies:** All previous
**Files:** `apps/web/tests/e2e/critical-path.spec.ts`
**Scope:** Medium

---

### Checkpoint: Complete
- [ ] All acceptance criteria met
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` all pass
- [ ] Deploy docs verified on fresh environment
- [ ] Ready for V2 planning

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| ML OAuth approval delay | High | Start ML app registration early; use test credentials for dev |
| Shopee API access limited | Medium | Build stub-first; full integration in V2 |
| Token encryption key rotation | High | Document re-encryption script; test before production |
| Webhook idempotency bugs | High | Comprehensive unit tests; unique constraint as guard |
| RLS policy gaps | High | SQL test suite for cross-store access; audit before deploy |
| PWA caching stale data | Medium | Cache versioning; network-first for API; manual cache clear button |
| Supabase Edge Function cold starts | Low | Keep functions small; use Vercel Edge for latency-sensitive |

## Open Questions (from SPEC)
1. Supabase project: existing or new?
2. ML App credentials available?
3. Shopee partner credentials for V1?
4. Encryption key: Vault or env?
5. Push notifications in V1?
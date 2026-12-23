# Task List: Seller Hub V1

Source: tasks/plan.md

## Phase 1: Foundation (core-infra)

- [ ] **Task 1:** Monorepo scaffold + tooling
- [ ] **Task 2:** Supabase local + types + client
- [ ] **Task 3:** Database schema (migrations) — core tables
- [ ] **Task 4:** Encryption utility (libsodium)
- [ ] **Task 5:** Auth UI + SSR middleware

### Checkpoint: Foundation
- [ ] `pnpm typecheck && pnpm lint && pnpm test` all pass
- [ ] Local Supabase runs, migrations apply, RLS works
- [ ] Auth flow works end-to-end

## Phase 2: Integrations (ml-oauth, shopee-oauth, stores-rbac)

- [ ] **Task 6:** Mercado Livre OAuth — callback + token storage
- [ ] **Task 7:** ML token auto-refresh + scheduler
- [ ] **Task 8:** ML Webhook receiver + idempotency
- [ ] **Task 9:** Shopee OAuth base + webhook receiver
- [ ] **Task 10:** Stores CRUD + RBAC (owner/member)

### Checkpoint: Integrations
- [ ] ML OAuth: connect → callback → tokens stored encrypted → auto-refresh works
- [ ] ML webhook: receives order → creates order in DB idempotently
- [ ] Shopee OAuth base + webhook stub working
- [ ] Stores UI functional with RBAC

## Phase 3: Catalog + Margin Engine

- [ ] **Task 11:** Margin engine package (pure TS)
- [ ] **Task 12:** Catalog CRUD (base products + variants + images)
- [ ] **Task 13:** Channel mapping (MLB + Shopee item_id)
- [ ] **Task 14:** Pricing drawer + preset preview + batch publish stub

### Checkpoint: Catalog + Margin
- [ ] Margin engine 100% tested, 3 presets mathematically correct
- [ ] Catalog CRUD + images working
- [ ] Channel mapping functional
- [ ] Pricing drawer shows live calculations, batch publish stubbed

## Phase 4: Orders + Dashboard

- [ ] **Task 15:** Unified orders queue
- [ ] **Task 16:** Dashboard KPIs

### Checkpoint: Orders + Dashboard
- [ ] Unified orders queue real-time, SLA countdown works
- [ ] Dashboard KPIs accurate, charts render
- [ ] All tests pass

## Phase 5: AI Studio + Ads + Telegram + Profile (Parallelizable)

- [ ] **Task 17:** AI Studio — generate + human review gate
- [ ] **Task 18:** Ads & Coupons — service layer stub + UI
- [ ] **Task 19:** Telegram webhook receiver + worker stub
- [ ] **Task 20:** Profile + Help Center

### Checkpoint: AI/Ads/Telegram/Profile
- [ ] AI Studio generates + review gate works
- [ ] Ads/Coupons UI functional (mock)
- [ ] Telegram webhook receives + stores
- [ ] Profile + Help complete

## Phase 6: PWA + Polish + Deploy

- [ ] **Task 21:** PWA configuration
- [ ] **Task 22:** .env.example + deploy docs
- [ ] **Task 23:** Final integration test + cleanup

### Checkpoint: Complete
- [ ] All acceptance criteria met
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` all pass
- [ ] Deploy docs verified on fresh environment
- [ ] Ready for V2 planning
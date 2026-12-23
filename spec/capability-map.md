# Capability Map: Seller Hub V1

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
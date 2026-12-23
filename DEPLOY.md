# Deploy Guide — Seller Hub V1

Este guia cobre o deploy completo na **Vercel (Frontend + Edge Functions)** + **Supabase (Database + Auth + Storage + Edge Functions)**.

---

## 1. Pré-requisitos

- Conta no **Supabase** (projeto criado)
- Conta na **Vercel** (conectada ao GitHub/GitLab)
- Node.js 20+ e pnpm 9+
- Apps criados no **Mercado Livre Developers** e **Shopee Open Platform**

---

## 2. Supabase Setup

### 2.1 Criar Projeto
1. Acesse https://supabase.com/dashboard
2. New Project → escolha organização, nome, senha do DB, região
3. Anote: **Project URL**, **anon key**, **service_role key**

### 2.2 Configurar Auth
Em **Authentication > Settings**:
- Site URL: `https://seu-dominio.vercel.app`
- Redirect URLs: adicione `https://seu-dominio.vercel.app/auth/callback` e `https://seu-dominio.vercel.app/**`
- Disable email confirmations (para dev) ou configure SMTP
- Enable Google OAuth (opcional)

### 2.3 Storage Bucket
Em **Storage > Buckets**:
- Create bucket: `product-images`
- Public: ✅
- File size limit: 10MB
- Allowed MIME types: `image/jpeg,image/png,image/webp,image/avif`

### 2.4 Aplicar Migrações
```bash
# Local
pnpm supabase start
pnpm db:push

# Ou via CLI apontando para remoto
pnpm supabase db push --project-ref SEU_PROJECT_REF
```

### 2.5 Configurar Secrets no Supabase (para Edge Functions)
Em **Project Settings > Edge Functions > Secrets**:
```
MERCADOLIVRE_CLIENT_ID=...
MERCADOLIVRE_CLIENT_SECRET=...
MERCADOLIVRE_WEBHOOK_SECRET=...
SHOPEE_PARTNER_ID=...
SHOPEE_PARTNER_KEY=...
TELEGRAM_BOT_TOKEN=...
TELEGRAM_WEBHOOK_SECRET=...
ENCRYPTION_KEY=...
```

### 2.6 Deploy Edge Functions
```bash
# No diretório do projeto
supabase functions deploy ml-webhook
supabase functions deploy shopee-webhook
supabase functions deploy telegram-webhook
supabase functions deploy ml-refresh
supabase functions deploy sync-worker
supabase functions deploy margin-worker
```

### 2.7 Configurar Cron Jobs (pg_cron)
No SQL Editor do Supabase, execute:
```sql
-- Já incluído nas migrações (004_cron_jobs.sql)
-- Verifique se as funções existem:
SELECT * FROM cron.job;
```

---

## 3. Mercado Livre App Setup

1. Acesse https://applications.mercadolibre.com.br/
2. Create Application:
   - Name: `Seller Hub - Seu Nome`
   - Callback URL: `https://seu-dominio.vercel.app/api/auth/ml/callback`
   - Scopes: `read`, `write`, `offline_access`
3. Copie **Client ID** e **Client Secret**
4. Em **Webhooks**, adicione:
   - URL: `https://SEU_PROJECT_REF.supabase.co/functions/v1/ml-webhook`
   - Topics: `orders_v2`, `items`, `questions`, `shipments`, `payments`
   - Secret: gere um aleatório (use o mesmo em `MERCADOLIVRE_WEBHOOK_SECRET`)

---

## 4. Shopee Partner Setup

1. Acesse https://open.shopee.com.br/
2. Registre-se como Partner
3. Crie App:
   - Callback URL: `https://seu-dominio.vercel.app/api/auth/shopee/callback`
4. Obtenha **Partner ID** e **Partner Key**
5. Webhook URL: `https://SEU_PROJECT_REF.supabase.co/functions/v1/shopee-webhook`
   - Topics: `ORDER_CREATE`, `ORDER_UPDATE`, `ITEM_UPDATE`

---

## 5. Vercel Deploy

### 5.1 Conectar Repositório
1. Push para GitHub/GitLab
2. Vercel > Add New > Project > Import
3. Framework Preset: **Next.js**
4. Root Directory: `apps/web` (se monorepo) ou raiz

### 5.2 Variáveis de Ambiente (Vercel Dashboard > Settings > Environment Variables)
Adicione todas do `.env.example`:

**Obrigatórias:**
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
ENCRYPTION_KEY
MERCADOLIVRE_CLIENT_ID
MERCADOLIVRE_CLIENT_SECRET
MERCADOLIVRE_WEBHOOK_SECRET
MERCADOLIVRE_REDIRECT_URI=https://seu-dominio.vercel.app/api/auth/ml/callback
SHOPEE_PARTNER_ID
SHOPEE_PARTNER_KEY
SHOPEE_REDIRECT_URI=https://seu-dominio.vercel.app/api/auth/shopee/callback
```

**Opcionais:**
```
TELEGRAM_BOT_TOKEN
TELEGRAM_WEBHOOK_SECRET
AI_API_KEY
AI_MODEL
AI_BASE_URL
EMAIL_API_KEY
EMAIL_FROM
SENTRY_DSN
FEATURE_SHOPEE_FULL_SYNC=false
FEATURE_ADS_API=false
FEATURE_NOTAS_AUTO=false
```

### 5.3 Deploy
- Clique **Deploy**
- Aguarde build (deve passar `typecheck`, `lint`, `test`)
- Vercel atribui domínio `*.vercel.app` ou configure domínio customizado

### 5.4 Configurar Domínio Customizado (opcional)
Em **Settings > Domains**: adicione `seu-dominio.com`, configure DNS (CNAME para `cname.vercel-dns.com`)

---

## 6. PWA & Service Worker

O `next-pwa` já está configurado. Verifique:
- `public/manifest.json` existe
- Icons em `public/icons/` (192x192, 512x512)
- `next.config.ts` tem `withPWA`
- Service Worker registra automaticamente em produção

Teste: `chrome://serviceworker-internals/` ou DevTools > Application > Service Workers

---

## 7. Testes Pós-Deploy

### 7.1 Smoke Tests
```bash
# Health check
curl https://seu-dominio.vercel.app/api/health

# Auth flow
# 1. Acesse /login
# 2. Cadastre usuário
# 3. Login
# 4. Acesse /dashboard
```

### 7.2 ML OAuth
1. Vá em `/integrations`
2. Clique "Conectar Mercado Livre"
3. Autorize no ML
4. Volte → loja aparece como "active"

### 7.3 Webhook ML
No painel ML Developers > Webhooks > "Enviar teste"
- Verifique em Supabase: `webhook_events` tem registro processado

### 7.4 Pedido Teste
Crie pedido de teste no ML/Shopee → apareça em `/orders`

### 7.5 PWA Install
- Mobile Chrome: menu > "Instalar app"
- Desktop: ícone na barra de endereço

---

## 8. Monitoramento

### Logs
- **Vercel**: Functions > Logs
- **Supabase**: Edge Functions > Logs + Database > Logs
- **Sentry** (se configurado): erros em tempo real

### Métricas Chave
- Build time < 3 min
- Edge Function cold start < 500ms
- DB query p95 < 100ms
- Auth success rate > 99%

---

## 9. Rollback

```bash
# Vercel: Dashboard > Deployments > "..." > Promote to Production (versão anterior)
# Supabase: não tem rollback fácil de migrações
#   - Para reverter: nova migração com DROP/ALTER inverso
#   - Ou: restore do backup diário (Settings > Database > Backups)
```

---

## 10. Checklist de Produção

- [ ] Variáveis de ambiente todas preenchidas (Vercel + Supabase)
- [ ] Migrações aplicadas no Supabase remoto
- [ ] Edge Functions deployadas e logs limpos
- [ ] ML App configurado com callback correto
- [ ] Shopee App configurado (se usando)
- [ ] Telegram Bot token válido e webhook registrado
- [ ] Storage bucket `product-images` público
- [ ] RLS policies testadas (tentar acessar dados de outra loja → 403)
- [ ] Cron jobs rodando (verificar `cron.job_run_details`)
- [ ] PWA installável e offline funcional
- [ ] Testes E2E passando (`pnpm test:e2e`)
- [ ] Domínio customizado com SSL ativo
- [ ] Sentry/Monitoramento recebendo eventos
- [ ] Backup automático do Supabase confirmado

---

## 11. Comandos Úteis

```bash
# Desenvolvimento local
pnpm dev                    # Next.js + Supabase local
pnpm supabase start         # Inicia Supabase local
pnpm supabase stop          # Para Supabase local

# Banco de dados
pnpm db:generate            # Gera types TypeScript
pnpm db:push                # Aplica migrações local
pnpm db:migrate             # Roda migrações pendentes

# Testes
pnpm test                   # Unitários (Vitest)
pnpm test:e2e               # E2E (Playwright)
pnpm test:coverage          # Coverage report

# Qualidade
pnpm lint                   # ESLint
pnpm typecheck              # TypeScript
pnpm format                 # Prettier

# Build
pnpm build                  # Build de produção

# Supabase CLI
supabase functions deploy   # Deploy Edge Functions
supabase functions logs     # Ver logs
supabase db reset           # Reset local DB
```

---

## 12. Suporte

- **Issues**: GitHub Issues do repositório
- **Docs**: `SPEC.md`, `tasks/plan.md`
- **Supabase Discord**: https://discord.supabase.com
- **Vercel Docs**: https://vercel.com/docs
- **Next.js Docs**: https://nextjs.org/docs
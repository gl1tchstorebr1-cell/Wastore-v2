# Loja Digital White-Label — Documentação Central do Projeto (`about.md`)

> **Última atualização:** 2026-12-10  
> **Arquitetura:** **Loja Única White-Label** (1 repositório = 1 estabelecimento, 1 projeto Supabase dedicado e 1 deploy próprio).  
> **Histórico completo de alterações:** consulte [`CHANGELOG.md`](./CHANGELOG.md).

---

## 1. Visão geral

Este projeto é uma aplicação full-stack **white-label de loja única** para vendas online via catálogo digital e WhatsApp, composta por:

- **Vitrine pública** direto na raiz (`/`) com suporte ao **Visual Store Builder** (14 templates multi-nicho, efeitos de entrada/scroll, vitrines de upsell, página de produto completa com zoom e variações/cores, sacola lateral e checkout em 3 etapas com ViaCEP, cupons, localização GPS opcional, cálculo real de frete, frete grátis, pedido mínimo e agendamento quando a loja estiver fechada);
- **Rastreio público de pedidos** (`/pedido/:id`) conectado ao banco de dados para acompanhamento cross-device, herdando a paleta, superfícies e tipografia do template ativo, com atualização periódica de status e opt-in de Web Push para o cliente;
- **Painel administrativo Mobile-First** (`/admin/*`) com Dashboard Executivo (Recharts), Kanban de pedidos com sincronização **em tempo real** (SSE + Supabase Realtime), alertas sonoros/toasts e bloco de localização/despacho para entregador (`OrderDeliveryBlock` — Google Maps, Waze, mapa embutido e WhatsApp do entregador sem chaves de API), produtos com variações, categorias, cupons, banners, **Upsell & CRM de Clientes**, fidelidade, avaliações, financeiro, identidade visual, equipe com RBAC de 5 papéis, **Editor Visual Drag & Drop**, **Estúdio de QR Codes da Loja** e **Regras reais de Entrega e Funcionamento**;
- **PWA profissional instalável** (Android, iOS, Windows, macOS) com Service Worker customizado (`src/sw.ts`) e **notificações Web Push VAPID**;
- **Persistência e segurança:** catálogo, pedidos, cupons, avaliações, fidelidade, CRM e configurações operacionais persistem no **PostgreSQL/Supabase** (migration `0015`) com `store_id` + **PostgreSQL Row Level Security (RLS)** e **uma única loja fixa** resolvida via `.env` (`STORE_ID` / `STORE_SLUG`), com fallback local resiliente em desenvolvimento offline.

---

## 2. Stack e tecnologias

- **Frontend:** React 19, TypeScript, Vite 8, `react-router-dom` (`BrowserRouter` + `React.lazy`), Tailwind CSS, `lucide-react`, `motion/react`, `recharts`, `@dnd-kit/*`, `qrcode` + `qrcode.react` + `jspdf`.
- **PWA & Push:** `vite-plugin-pwa` (`strategies: 'injectManifest'`), `workbox-*`, `web-push`.
- **Backend & Banco:** Express (`server.ts` / `api/index.ts` na Vercel), PostgreSQL (`pg`) com transações sob `SET LOCAL ROLE authenticated` (RLS), Supabase Auth + Supabase Storage (`store-assets`).
- **Execução & Qualidade:** `tsx`, `tsc --noEmit` (`npm run lint`), `vite build` (`npm run build`) e suítes automatizadas `npm run test:*`.

### Hierarquia de Contextos React (`App.tsx`)
1. `AppProvider` (`store.tsx`) — catálogo, pedidos, cupons, avaliações, fidelidade, configurações locais e fila de toasts cross-tab;
2. `AuthProvider` (`src/contexts/AuthContext.tsx`) — sessão oficial Supabase Auth, `accessToken`, `/api/auth/me` e papéis RBAC;
3. `StoreProvider` (`src/contexts/StoreContext.tsx`) — contexto da loja única validado no backend (`GET /api/stores/context`);
4. `ThemeProvider` (`src/contexts/ThemeContext.tsx`) — tema claro/escuro do painel admin;
5. `PWAProvider` (`src/contexts/PWAContext.tsx`) — instalação PWA, status online/offline, atualizações do Service Worker e Web Push.

---

## 3. Estrutura ativa do projeto

> Toda a árvore legada inativa (`src/pages/*`, `src/store.tsx`, `src/App.tsx`, `src/components/{admin,store}/*`) foi removida. Todos os arquivos abaixo fazem parte da árvore ativa.

```text
/
├── .env.example                 # Variáveis de ambiente da loja única (sem segredos)
├── about.md                     # Documentação central do projeto
├── CHANGELOG.md                 # Histórico completo de alterações
├── api/index.ts                 # Serverless Function da API Express na Vercel
├── App.tsx                      # Providers, BrowserRouter, code splitting e rotas
├── index.html                   # Meta tags PWA/iOS, fontes Google, Design System Mobile-First
├── index.tsx                    # Entrypoint ReactDOM (#root)
├── package.json                 # Dependências e scripts (dev, build, setup:store, db:*, test:*)
├── server.ts                    # Servidor Express full-stack (porta 3000)
├── store.tsx                    # Estado comercial local + sanitizador de settings/pedidos
├── vercel.json / netlify.toml   # Rewrites SPA + API + headers PWA
├── vite.config.ts               # Vite + vite-plugin-pwa + manualChunks + aliases
├── public/                      # Ícones PWA (192, 512, maskable, apple-touch, favicon, svg) + offline.html
├── components/
│   ├── Receipt.tsx              # Comprovante térmico com QR Code
│   ├── StoreHeader.tsx / StoreFooter.tsx
│   ├── admin/                   # AdminUI, AdminSidebar, AdminOrderToast, OrderDeliveryBlock, ProductVariationsEditor
│   ├── builder/                 # BuilderRenderer, BuilderElementRenderer, TopBar, LeftPanel, Inspector, TemplatesStoreModal, VersionHistory
│   ├── pwa/                     # InstallApp{Button,Banner,Modal}, OfflineIndicator, ConnectionStatus, UpdateAvailable, PushNotificationPermission
│   ├── qrcodes/                 # QrEditorStudio, QrSvgPreview, QrTestModal
│   └── ui/ResponsiveModal.tsx   # Modal responsivo (bottom-sheet mobile / centralizado desktop)
├── views/
│   ├── TenantStorefront.tsx     # Vitrine pública principal em / (Builder + fallback local)
│   ├── Storefront.tsx           # Motor clássico de vitrine (fallback e deep-links)
│   ├── OrderTracking.tsx        # Rastreio público em /pedido/:id (temático)
│   ├── DynamicQrRedirect.tsx    # Redirecionamento seguro de QR dinâmico (/q/:shortCode)
│   ├── LegalTerms.tsx / LegalPrivacy.tsx
│   ├── Login.tsx / ResetPassword.tsx
│   ├── VisualEditor.tsx         # Editor Visual Drag & Drop (/admin/editor)
│   └── Admin{Dashboard,Orders,Products,Categories,Coupons,Gallery,Loyalty,Reviews,Finance,Tracking,Settings,Branding,Team,QRCodes}.tsx
├── packages/
│   ├── shared-types/            # domain.ts, saas.ts, env.ts, builder.ts, qrcode.ts
│   ├── validation/              # Validadores puros (slug, CPF/CNPJ, branding, pedidos, deliveryLocation, builder anti-XSS)
│   └── business-rules/          # pricing.ts, loyalty.ts, orders.ts, rbac.ts, deliveryLocation.ts, deliveryOperations.ts, upsell.ts, crm.ts, whatsappOrder.ts
├── src/
│   ├── sw.ts                    # Service Worker customizado (Workbox + segurança de cache + Web Push)
│   ├── assets/images/           # Imagens de estúdio dos 14 templates
│   ├── builder/                 # elementCatalog.ts (38 elementos), templates.ts (14 templates), templateCatalogs.ts (imports relativos ESM)
│   ├── components/ui/           # theme-toggle.tsx, reveal-text.tsx
│   ├── config/                  # env.ts (storeName/appBrandName), api.ts
│   ├── contexts/                # AuthContext, StoreContext, ThemeContext, PWAContext
│   ├── lib/                     # supabase.ts, applyStoreBranding.ts, tilt3d.ts, useViewportDevice.ts, utils.ts, pwa/*, qrcodes/*
│   └── services/                # api, auth, branding, builder, commerce (API + SSE + Supabase Realtime), health, pwa, qrcodes, repositories, storage, tenant
├── server/
│   ├── app.ts                   # createApiApp(): segurança, CORS, módulos REST e errorHandler
│   ├── config/env.ts            # Validação de ambiente (STORE_ID, STORE_SLUG, STORE_NAME, STORE_WHATSAPP, OWNER_EMAIL, VAPID, DB, Supabase)
│   ├── db/                      # postgres.ts, rlsContext.ts, migrator.ts
│   ├── integrations/supabaseAdmin.ts
│   ├── middleware/              # cors, requestContext, authMiddleware, storeContextMiddleware, authorizationMiddleware, errorHandler
│   ├── modules/                 # health, auth, stores, publicStores, push, qrcodes
│   ├── policies/accessPolicies.ts
│   ├── services/                # auth, authorization, storeResolver, storeBranding, storeBuilder, storeCommerce, orderRealtimeHub, pushNotification, qrCode
│   └── scripts/                 # setupStore.ts, migrate.ts, checkDbConnection.ts e suítes test*.ts
├── supabase/
│   ├── config.toml / seed.sql
│   ├── migrations/              # 0001 a 0015 (imutáveis — nunca reescrever ou apagar)
│   └── rollbacks/               # Scripts .down.sql reversíveis (incluindo 0015)
└── docs/                        # ARCHITECTURE, LOCAL_SETUP, SUPABASE_SETUP, DATABASE_SCHEMA, AUTH_AND_PERMISSIONS, BRANDING_AND_DOMAINS
```

---

## 4. Rotas da aplicação

### Rotas públicas
| Rota | Tela | Função |
|---|---|---|
| `/` | `TenantStorefront` | Vitrine pública da loja única (resolve via `GET /api/public/stores/current` com fallback local seguro) |
| `/pedido/:id` | `OrderTracking` | Acompanhamento público de pedido herdando cores/tipografia do template |
| `/q/:shortCode` | `DynamicQrRedirect` | Redirecionamento seguro de QR Code dinâmico com contagem de leituras |
| `/termos` / `/privacidade` | `LegalTerms` / `LegalPrivacy` | Termos de Uso e Política de Privacidade (LGPD) da loja |
| `/loja/:slug` | Redirect → `/` | Alias retrocompatível para links antigos |
| `/loja/:slug/pedido/:id` | `OrderTracking` | Alias retrocompatível para links antigos de rastreio |

### Rotas administrativas (`/admin/*`)
| Rota | Tela | Permissão |
|---|---|---|
| `/admin/login` (alias `/login`) | `Login` | Pública (exibe logo e nome comercial da loja) |
| `/admin/reset-password` | `ResetPassword` | Recuperação de senha via Supabase Auth |
| `/admin` | `AdminDashboard` | `store:read` |
| `/admin/orders` | `AdminOrders` | `orders:read` (inclui `OrderDeliveryBlock` + `AdminOrderToast`) |
| `/admin/products` | `AdminProducts` | `catalog:read` |
| `/admin/categories` | `AdminCategories` | `catalog:read` |
| `/admin/coupons` | `AdminCoupons` | `catalog:read` |
| `/admin/gallery` | `AdminGallery` | `catalog:read` |
| `/admin/loyalty` | `AdminLoyalty` | `orders:read` |
| `/admin/reviews` | `AdminReviews` | `orders:read` |
| `/admin/finance` | `AdminFinance` | `finance:read` |
| `/admin/tracking` | `AdminTracking` | `orders:read` |
| `/admin/editor` | `VisualEditor` | `settings:write` |
| `/admin/branding` | `AdminBranding` | `settings:read` |
| `/admin/qrcodes` | `AdminQRCodes` | `store:read` |
| `/admin/team` | `AdminTeam` | `team:read` |
| `/admin/settings` | `AdminSettings` | `settings:read` (inclui aba **App & Push**) |

---

## 5. Modelo de segurança, RBAC e banco de dados

- **Migrations intocadas (`0001`–`0015`):** o schema mantém `store_id` em todas as tabelas e **Row Level Security (`ENABLE` + `FORCE ROW LEVEL SECURITY`)** no PostgreSQL. A migration `0015_store_commerce_and_delivery.sql` adiciona as tabelas comerciais (`store_categories`, `store_products`, `store_coupons`, `store_orders`, `store_reviews`, `store_customer_points`, `store_crm_profiles`, `store_commerce_config`) com publicação em `supabase_realtime` e rollback em `supabase/rollbacks/0015_store_commerce_and_delivery.down.sql`. Novas alterações devem sempre criar uma migration numerada (`0016_+`).
- **Resolução da loja fixa no backend (`storeResolverService.ts` + `storeBrandingService.ts`):**
  - Prioriza `STORE_ID` ou `STORE_SLUG` do `.env` (fallback para o único registro em `public.stores`).
  - Se uma requisição autenticada enviar um `:storeId` / header / body diferente da loja configurada, o backend rejeita com `403 CROSS_TENANT_FORBIDDEN`.
  - Todas as operações autenticadas continuam executando em `withAuthenticatedRlsScope` (`SET LOCAL ROLE authenticated` + claims JWT verificadas no Supabase Auth).
- **RBAC da loja (5 papéis):** `store_owner`, `store_admin`, `manager`, `attendant` e `cashier` (matriz canônica em `packages/business-rules/rbac.ts`).
- **Segredos:** `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `VAPID_PRIVATE_KEY` são estritamente server-side e nunca são expostos no frontend ou logs.
- **Service Worker (`src/sw.ts`):** nunca faz cache de `/api/auth/*`, `/api/stores/*`, mutações HTTP ou cabeçalhos `Authorization`.

---

## 6. Templates do Visual Store Builder (14 modelos)

Todos os 14 templates multi-nicho permanecem disponíveis em `src/builder/templates.ts` com catálogos demonstrativos dedicados em `src/builder/templateCatalogs.ts` e tematização unificada (vitrine, PDP, sacola, checkout 3 etapas, páginas secundárias e rastreio):

1. `default-zapstore` — Template Padrão — Atual (Comercial)
2. `modern-studio` — Grão Studio — Cafeteria & Empório
3. `minimal-atelier` — Atelier Casa — Decoração & Interiores
4. `editorial-luxe` — Maison Lumière — Beleza & Perfumaria
5. `noir-premium` — Noir Signature — Relógios & Joias
6. `vital-promo` — Express Ofertas — Eletro & Utilidades
7. `tech-grid` — TechGrid — Eletrônicos & Hardware
8. `shopify-commerce-pro` — NutriForce — Suplementos (Estilo Shopify)
9. `fashion-lookbook-d2c` — Atelier Urbano — Roupas & Moda D2C
10. `sneaker-drop-pro` — DropKicks — Tênis & Sneakers (Estilo Shopify)
11. `autoparts-pro` — TurboPeças — Autopeças & Acessórios (Estilo Shopify)
12. `petshop-care` — Patas & Cia — Pet Shop & Care (Estilo Shopify)
13. `pizzaria-forno` — Forno Vivo — Pizzaria Artesanal
14. `kim-sushi-izakaya` — Kim Sushi — Izakaya Noir

> **Atenção Serverless ESM:** `src/builder/templates.ts` e `src/builder/elementCatalog.ts` são importados pelo backend Node/Vercel e devem manter **imports relativos** (nunca aliases `@shared`/`@validation`).

---

## 7. Como subir uma loja nova do zero

1. **Clonar e instalar:**
   ```bash
   git clone <URL_DO_REPOSITORIO> minha-loja
   cd minha-loja
   npm install
   cp .env.example .env
   ```
2. **Criar um projeto Supabase dedicado** e preencher no `.env`:
   - Identidade da loja: `STORE_NAME`, `STORE_SLUG`, `STORE_WHATSAPP`, `OWNER_EMAIL`, `APP_URL`, `CORS_ALLOWED_ORIGINS`.
   - Supabase & Banco: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. **Executar o provisionamento idempotente:**
   ```bash
   npm run setup:store
   ```
   O script aplica as migrations `0001`–`0014`, cria/localiza o usuário proprietário no Supabase Auth, cria/atualiza a loja única + `store_settings`, garante o vínculo `store_owner` e gera chaves VAPID caso ainda não estejam preenchidas.
4. **Salvar `STORE_ID` e chaves VAPID** impressos pelo script no `.env` e nas variáveis de produção (Vercel/Netlify/Cloud Run), e configurar no painel do Supabase Auth → **URL Configuration**:
   - **Site URL:** `https://seudominio.com.br`
   - **Redirect URL:** `https://seudominio.com.br/admin/reset-password`
5. **Deploy & acesso:** publique o projeto (o domínio próprio é apontado direto na Vercel/provedor), acesse `/admin/login` (usando "Esqueci minha senha" no primeiro acesso se o usuário foi criado automaticamente) e personalize catálogo, identidade visual e template.

---

## 8. Comandos disponíveis (`package.json`)

| Comando | Função |
|---|---|
| `npm run dev` | Sobe Express + Vite na porta `3000` |
| `npm run build` | Compila produção + Service Worker PWA em `dist/` |
| `npm run start` | Sobe Express servindo `dist/` + API |
| `npm run lint` / `typecheck` | Verifica tipos TypeScript (`tsc --noEmit`) |
| `npm run setup:store` | Provisiona/atualiza a loja única de forma idempotente (migrations + owner + loja + VAPID) |
| `npm run db:status` / `db:migrate` / `db:check` | Status/aplicação de migrations e teste de conexão PostgreSQL/Auth/Storage |
| `npm run test:health` | API `/health`, CORS, 404, payload limit e env |
| `npm run test:schema` | Migrations `0001`–`0014`, rollbacks, RLS e validadores |
| `npm run test:builder` | 38 elementos, 14 templates, sanitização anti-XSS, rascunho/publicação e versões |
| `npm run test:qrcodes` | 10 tipos de QR Code (PIX CRC16, vCard, cupons), 13 modelos, sanitização SVG e RLS |
| `npm run test:pwa` | Ícones PNG, `offline.html`, manifest, anti-SSRF Web Push e rotas protegidas |
| `npm run test:db` / `test:auth` / `test:tenant` / `test:branding` | Suítes de integração contra PostgreSQL real (requerem `DATABASE_URL`) |

---

## 9. Diretrizes para IAs e contribuidores

1. Leia este `about.md` e os guias em `docs/` antes de alterar o código.
2. Nunca reescreva ou apague migrations aplicadas (`0001`–`0014`); crie novas migrations com rollback em `supabase/rollbacks/`.
3. Preserve: `store_id` + RLS, RBAC de 5 papéis, imports relativos em `src/builder/*`, segurança de cache em `src/sw.ts`, tematização por `builderDoc.tokens` e fluxos de WhatsApp / `OrderDeliveryBlock` / `AdminOrderToast`.
4. Atualize este `about.md` e adicione uma entrada em [`CHANGELOG.md`](./CHANGELOG.md) a cada mudança relevante.

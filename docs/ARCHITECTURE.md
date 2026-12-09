# Arquitetura — Loja Digital White-Label (Loja Única)

Este documento complementa [`/about.md`](../about.md) e detalha a organização em camadas da aplicação no modelo **1 repositório = 1 estabelecimento**.

---

## 1. Visão de camadas e responsabilidades

| Pasta / Arquivo | Camada | Responsabilidade |
|---|---|---|
| `server.ts` / `api/index.ts` | Backend Entry | Ponto de entrada Express na porta `3000` (local/Cloud Run) e Serverless Function na Vercel (`/api/*`, `/health*`). |
| `packages/shared-types/` | Compartilhado | Contratos TypeScript de domínio (`domain.ts`), segurança/loja (`saas.ts`), ambiente (`env.ts`), Visual Builder (`builder.ts`) e QR Codes (`qrcode.ts`). |
| `packages/validation/` | Compartilhado | Validadores puros (slug, CPF/CNPJ, branding, pedidos, `deliveryLocation`, sanitização anti-XSS do Builder). |
| `packages/business-rules/` | Compartilhado | Regras comerciais puras: preços, fidelidade, códigos de pedido, matriz RBAC de 5 papéis, localização/rotas (`deliveryLocation.ts`) e formatação WhatsApp cliente/entregador (`whatsappOrder.ts`). |
| `views/` | Frontend (Telas) | Telas públicas (`TenantStorefront`, `Storefront`, `OrderTracking`, `DynamicQrRedirect`, `LegalTerms`, `LegalPrivacy`), Auth (`Login`, `ResetPassword`), `VisualEditor` e painel `Admin*`. |
| `components/` | Frontend (UI) | Primitivos Mobile-First (`AdminUI`, `ResponsiveModal`), `AdminSidebar`, `AdminOrderToast`, `OrderDeliveryBlock`, `ProductVariationsEditor`, motor do Builder (`components/builder/*`), PWA (`components/pwa/*`) e estúdio de QR Codes (`components/qrcodes/*`). |
| `src/config/` | Frontend (Config) | Variáveis públicas `VITE_*` (`env.ts` com `storeName`/`appBrandName` e `api.ts`). |
| `src/contexts/` | Frontend (Estado) | `AuthContext`, `StoreContext`, `ThemeContext` e `PWAContext`. |
| `src/builder/` | Compartilhado (ESM) | Catálogo de 38 elementos, 14 templates multi-nicho e catálogos de demonstração (imports relativos para compatibilidade serverless). |
| `src/lib/` | Frontend (Infra) | Cliente Supabase público (`supabase.ts`, bloqueando `service_role`), aplicador de branding/fontes/manifesto (`applyStoreBranding.ts`), PWA (`pwa/*`) e QR Codes (`qrcodes/*`). |
| `src/services/` | Frontend (Serviços) | Clientes REST (`api`, `auth`, `branding`, `builder`, `health`, `pwa`, `qrcodes`, `tenant`) e persistência local (`storage`, `repositories`). |
| `src/sw.ts` | PWA | Service Worker Workbox com precache versionado, bloqueio de cache em rotas autenticadas e Web Push. |
| `server/config/` | Backend Express | Carregamento e validação estrita de `.env` (`STORE_ID`, `STORE_SLUG`, `STORE_NAME`, `STORE_WHATSAPP`, `OWNER_EMAIL`, Supabase, PostgreSQL, VAPID). |
| `server/db/` | Backend DB | Pool PostgreSQL (`postgres.ts`), escopo transacional RLS (`rlsContext.ts`) e migrator não destrutivo (`migrator.ts`). |
| `server/middleware/` | Backend Express | CORS restritivo, request ID, autenticação JWT Supabase, resolução da loja fixa (`storeContextMiddleware`) e autorização RBAC. |
| `server/modules/` | Backend REST | `health`, `auth`, `stores`, `publicStores`, `push` e `qrcodes`. |
| `server/scripts/` | CLI & Testes | `setupStore.ts` (`npm run setup:store`), `migrate.ts`, `checkDbConnection.ts` e suítes `test*.ts`. |
| `supabase/` | Banco de Dados | Migrations versionadas `0001`–`0014` com `FORCE ROW LEVEL SECURITY` e rollbacks em `supabase/rollbacks/`. |

---

## 2. Fluxo de execução (Loja Única com RLS preservada)

1. **Vitrine pública (`/`):** `TenantStorefront` consulta `GET /api/public/stores/current` (resolvido no servidor por `STORE_ID` → `STORE_SLUG` → registro único em `public.stores`), aplica tokens/fontes/manifesto e renderiza o documento publicado no Visual Store Builder (com fallback limpo para o catálogo local quando sem banco configurado).
2. **Painel administrativo (`/admin/*`):** `AuthProvider` autentica via Supabase Auth e consulta `GET /api/auth/me`; `StoreProvider` carrega `GET /api/stores/context` para a loja única configurada; todas as rotas `/api/stores/:storeId/*` validam JWT, vínculo na loja, permissão RBAC e executam consultas SQL dentro de `withAuthenticatedRlsScope` (`SET LOCAL ROLE authenticated`).

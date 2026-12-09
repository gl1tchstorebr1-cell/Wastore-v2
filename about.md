# ZapStore SaaS — Documentação Central do Projeto (`about.md`)

> **Última atualização:** 2026-12-09  
> **Escopo:** Documentação técnica e funcional completa do repositório, refletindo o estado real de todos os módulos ativos do projeto. Serve como fonte única de verdade e contexto para pessoas e IAs que atuarem neste código.

---

## 1. Visão geral

### Nome do app
- **ZapStore SaaS** (definido em `metadata.json`, `index.html`, `README.md`, `public/manifest` via `vite-plugin-pwa` e telas públicas/administrativas).
- Em `package.json`, o campo `"name"` permanece `"react-example"` (padrão do ambiente de hospedagem).
- Os padrões legados de `Burger Lab` foram completamente removidos de todo o projeto (vitrines, templates, editor visual, painel admin e caches `localStorage`, com sanitizador automático em `store.tsx`). A loja inicial opera em identidade neutra multi-nicho (**Minha Loja**) até que o lojista configure sua marca ou aplique um dos **14 templates multi-nicho** do Visual Store Builder.

### Descrição em linguagem simples
O **ZapStore SaaS** é uma plataforma Multi-Tenant de criação de lojas virtuais e catálogos digitais com checkout estruturado via WhatsApp, **Editor Visual Drag & Drop** com 14 templates multi-nicho, **Gerador Visual de QR Codes da Loja**, **Progressive Web App (PWA) instalável com notificações Web Push**, **Painel Administrativo Mobile-First** e **Painel Super Admin** exclusivo para gestão global da plataforma.

### Problema que resolve
Pequenos e médios estabelecimentos de qualquer segmento (alimentação, moda, tênis/sneakers, suplementos, autopeças, pet shop, eletrônicos, beleza, joias, decoração, cafeterias, culinária japonesa e serviços) frequentemente vendem de forma desorganizada pelo WhatsApp. O sistema resolve esse problema oferecendo:
1. Vitrine digital profissional, multi-nicho e 100% personalizável (por subdomínio, `/loja/:slug` ou domínio próprio verificado via DNS TXT);
2. Página de produto completa com zoom, variações/cores, sacola lateral e checkout guiado em 3 etapas estilo Shopify com cupons, ViaCEP, máscaras brasileiras e envio formatado para WhatsApp;
3. Painel administrativo completo (Mobile-First) com Dashboard Executivo, Kanban de pedidos com alertas sonoros e toasts em tempo real, produtos com variações, categorias, cupons, banners, fidelidade, avaliações, financeiro, rastreio público, identidade visual, equipe/RBAC e estúdio de QR Codes;
4. Experiência instalável como aplicativo (PWA) para lojistas e clientes, além de um painel Super Admin isolado para governança da plataforma.

### Público-alvo
- **Lojistas / administradores (`store_owner`, `store_admin`, `manager`, `attendant`, `cashier`):** estabelecimentos de qualquer segmento que vendem múltiplos produtos via vitrine online e WhatsApp.
- **Proprietário / suporte da plataforma (`platform_owner`, `platform_support`):** gestão global de lojas, planos, usuários, configurações da plataforma e auditoria no Super Admin.
- **Clientes finais:** consumidores que acessam a vitrine pelo celular, tablet ou computador, compram pelo WhatsApp, acompanham o pedido por link público (`/loja/:slug/pedido/:id`) e recebem atualizações por Push.

### Objetivos principais e secundários
- **Objetivos principais (ativos no código):**
  - Permitir autocadastro comercial (`/cadastrar-loja`) e cadastro assistido por convite (`/ativar-loja`) com isolamento Multi-Tenant;
  - Oferecer **Visual Store Builder** completo com **14 templates multi-nicho** (e identidade visual unificada em 100% das rotas: vitrine, PDP, sacola, checkout, páginas secundárias e rastreio);
  - Centralizar pedidos (Kanban + toast cross-tab + Web Push), catálogo com variações/cores, cupons, fidelidade, avaliações, financeiro, identidade visual/domínios, QR Codes dinâmicos/estáticos e equipe RBAC;
  - Operar como **PWA profissional** instalável em Android, iOS, Windows e macOS com isolamento de cache por tenant;
  - Expor site comercial completo (`/`, `/termos`, `/privacidade`, `/suporte`) e painel **Super Admin** (`/super-admin/*`).
- **Objetivos em evolução:**
  - Concluir a migração das tabelas comerciais (`categories`, `products`, `orders`, `coupons`, `reviews`, `loyalty`) de `localStorage` para PostgreSQL + Supabase Realtime;
  - Integrar gateway de pagamento online / cobrança recorrente e futuros recursos de IA com Gemini API.

### Estado atual
- **Classificação oficial:** **Beta avançado (Full-Stack Multi-Tenant + PWA)**.
- **Situação técnica atual:**
  - **Camadas em produção no PostgreSQL/Supabase + Express (`14 migrations: 0001`–`0014` com RLS):** autenticação real (Supabase Auth), RBAC de 7 papéis, isolamento Multi-Tenant, onboarding/convites SHA-256, identidade visual + domínios + Storage RLS, Visual Store Builder (rascunho/publicado/versões), Super Admin + auditoria imutável, Web Push VAPID e QR Codes da Loja.
  - **Camadas comerciais com persistência local (`localStorage` + sincronização cross-tab):** catálogo de produtos, categorias, pedidos, cupons, avaliações e pontos de fidelidade operam em `store.tsx` via `localStorageAdapter` (com suporte a fallback local em desenvolvimento para builder e QR Codes).

---

## 2. Stack e tecnologias

### Core e build
| Tecnologia | Versão (`package.json`) | Papel no projeto |
|---|---|---|
| **React** | `^19.0.1` | Interface baseada em componentes funcionais, hooks, `React.lazy` e `Suspense` |
| **React DOM** | `^19.0.1` | Renderização da árvore React em `#root` (`index.tsx`) |
| **TypeScript** | `^7.0.2` (dev) | Tipagem estática ponta a ponta (frontend, pacotes compartilhados e backend) |
| **Vite** | `^8.3.0` | Bundler com `manualChunks` (code splitting), servidor dev (`port: 3000`, `host: 0.0.0.0`) e build (`dist/`) |
| **@vitejs/plugin-react** | `^6.1.1` | Integração React/JSX com Vite |
| **vite-plugin-pwa** + **workbox-*** | `^2.0.0` / `^7.4.1` | Compilação do Service Worker customizado (`src/sw.ts` via `injectManifest`), manifest PWA e cache controlado |
| **tsx** | `^4.21.0` (dev) | Executor TypeScript para `npm run dev`, `dev:api`, migrations (`db:*`) e 11 suítes de testes (`test:*`) |
| **esbuild** | `^0.25.0` (dev) | Transpilador auxiliar do ambiente |

### Bibliotecas principais em uso no código ativo
| Biblioteca | Versão | Onde e para que é usada |
|---|---|---|
| **react-router-dom** | `^7.18.7` | Roteamento SPA com **`BrowserRouter`** (URLs limpas) em `App.tsx` |
| **lucide-react** | `^0.546.0` | Ícones vetoriais em todas as telas administrativas, vitrines, builder, QR Codes e Super Admin |
| **motion** (`motion/react`) | `^12.23.24` | Animações (`AnimatePresence`, `motion.div`) em `components/admin/AdminOrderToast.tsx` e microinterações |
| **recharts** | `^3.11.3` | Gráficos interativos (`AreaChart`, `BarChart`, `PieChart`) do Dashboard Executivo (`views/AdminDashboard.tsx`) |
| **@dnd-kit/core**, **@dnd-kit/sortable**, **@dnd-kit/utilities** | `^6.3.1` / `^10.0.0` / `^3.2.2` | Drag and Drop acessível (mouse, teclado e touch) no **Editor Visual da Loja** (`views/VisualEditor.tsx`) |
| **qrcode** + **@types/qrcode** + **jspdf** | `^1.5.4` / `^1.5.6` / `^4.2.1` | Geração vetorial/canvas de QR Codes personalizados (10 tipos, 13 modelos) e exportação PNG/SVG/WebP/PDF A4 (`src/lib/qrcodes/*`) |
| **qrcode.react** | `^4.2.0` | QR Code SVG no comprovante térmico (`components/Receipt.tsx`) |
| **web-push** + **@types/web-push** | `^4.0.0` / `^3.6.4` | Envio autenticado de notificações Web Push VAPID no backend (`server/services/pushNotificationService.ts`) |
| **express** + **@types/express** | `^4.21.2` / `^4.17.21` | Servidor full-stack (`server.ts`, `api/index.ts` na Vercel e `server/*`) com segurança, CORS, RLS e módulos REST |
| **dotenv** | `^17.2.3` | Carregamento de variáveis `.env` em `server/config/env.ts` |
| **@supabase/supabase-js** | `^2.120.0` | Auth/Storage públicos no frontend (`src/lib/supabase.ts` bloqueando `service_role`) e clientes server-side (`server/integrations/supabaseAdmin.ts`) |
| **pg** + **@types/pg** | `^8.x` / `^8.23.1` | Pool PostgreSQL (`server/db/postgres.ts`), escopo RLS (`server/db/rlsContext.ts`) e runner de migrations (`server/db/migrator.ts`) |

### Bibliotecas instaladas em `package.json`, mas ainda sem uso ativo na árvore principal
| Biblioteca | Versão | Situação real no código |
|---|---|---|
| **@tanstack/react-query** | `^5.108.4` | Importado apenas na árvore paralela inativa `src/App.tsx` |
| **@google/genai** | `^2.4.0` | Instalado pelo ambiente base; **ainda sem chamadas ativas no código** (uso futuro confirmado pelo proprietário) |
| **@tailwindcss/vite** / **tailwindcss** / **autoprefixer** | `^4.3.3` / `^4.3.3` / `^10.4.21` | Configurados no ambiente, porém o runtime atual ainda carrega o Tailwind Play CDN + tokens globais em `index.html` |

### Estilização, fontes, responsividade e animações
- **Design System Responsivo Global Mobile-First (`index.html` + `components/admin/AdminUI.tsx`):**
  - Breakpoints padronizados: `xs: 375px`, `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`;
  - Tokens CSS fluidos (`--zs-page-px`, `--zs-page-py`, `--zs-gap`, `--zs-touch-min: 44px`), tipografia fluida com `clamp()` (`.zs-title-page`, `.zs-title-section`, `.zs-kpi-value`), suporte a `env(safe-area-inset-*)` (`.pb-safe`), `@media (display-mode: standalone)` para PWA, scrollbar dinâmica por CSS variables (`--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track`), `overflow-x: clip`, `:focus-visible` e `prefers-reduced-motion`.
- **Tipografia dinâmica por loja (allowlist segura):** `DM Sans`, `Inter`, `Poppins`, `Roboto`, `Montserrat`, `Open Sans`, `Plus Jakarta Sans`, `Playfair Display`, `Cormorant Garamond`, `Space Grotesk`, `Manrope`, `Outfit`, `Sora` e **`Jost`** (carregadas sob demanda via `ensureAllowedStoreFontLoaded` em `src/lib/applyStoreBranding.ts`).
- **Efeitos e animações:** `motion/react` nos toasts de pedidos, utilitário GPU-composited `attachTilt3D` (`src/lib/tilt3d.ts`) nos cards KPI do Dashboard Executivo e transições Tailwind.

### Gerenciamento de estado (hierarquia de Contextos)
1. `AppProvider` (`store.tsx`) — catálogo, pedidos, cupons, avaliações, fidelidade, configurações locais e fila de toasts cross-tab;
2. `AuthProvider` (`src/contexts/AuthContext.tsx`) — sessão Supabase Auth, `accessToken`, `accessContext`, papéis RBAC e seleção de loja ativa;
3. `StoreProvider` (`src/contexts/StoreContext.tsx`) — resolução do contexto Multi-Tenant validado no backend (`GET /api/stores/context`);
4. `ThemeProvider` (`src/contexts/ThemeContext.tsx`) — tema claro/escuro do painel admin (`admin-theme`);
5. `PWAProvider` (`src/contexts/PWAContext.tsx`) — detecção de instalação/dispositivo/standalone, `beforeinstallprompt`, status online/offline, atualizações do Service Worker e Web Push.

### Uso do modelo Gemini / API de IA
- **Status atual:** ainda não implementado no código (`@google/genai` em `package.json`, `GEMINI_API_KEY` em `.env.example`, `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` em `metadata.json`).
- **Plano confirmado:** **Sim**, haverá uso futuro da API Gemini (funcionalidades exatas e prompts: **A confirmar**).

---

## 3. Estrutura de pastas e arquivos

> **ATENÇÃO CRÍTICA PARA QUALQUER IA:** O repositório combina:
> 1. **Árvore ATIVA (produção):** `index.html` → `index.tsx` → `App.tsx`, utilizando `store.tsx`, `types.ts`, `views/*` (incluindo `views/super-admin/*`), `components/*`, `packages/*`, `server/*`, `api/index.ts`, `supabase/*`, `public/*` e as camadas ativas em `src/` (`src/sw.ts`, `src/builder/*`, `src/config/*`, `src/contexts/*`, `src/services/*`, `src/lib/*`, `src/assets/*`, `src/types/*`, `src/components/ui/theme-toggle.tsx`).
> 2. **Árvore PARALELA / INATIVA legada dentro de `src/`:** `src/App.tsx`, `src/store.tsx`, `src/types.ts`, `src/pages/*`, `src/components/store/*`, `src/components/admin/*`, `src/hooks/*`, `src/lib/schedule.ts` — **não montada no `index.html`**. Nunca edite arquivos de `src/pages/` ou `src/store.tsx` esperando efeito no app em execução.

### Árvore principal do projeto

```text
/
├── .env.example                           # Modelo completo de variáveis (Express, Supabase, PostgreSQL, VAPID Web Push, VITE_*)
├── about.md                               # Esta documentação central do projeto
├── api/
│   └── index.ts                           # [ATIVO] Entrypoint Serverless Function na Vercel para /api/* e /health*
├── App.tsx                                # [ATIVO] Providers, BrowserRouter, code splitting (React.lazy), ProtectedRoute, SuperAdminRoute, AdminLayout
├── index.html                             # [ATIVO] Meta tags PWA/iOS, Tailwind CDN, fontes Google, Design System Mobile-First, dark mode e scrollbar dinâmica
├── index.tsx                              # [ATIVO] Entry point ReactDOM (#root)
├── metadata.json                          # Metadados do applet
├── netlify.toml                           # Build e redirect SPA Netlify
├── package.json                           # Dependências e scripts (dev, build, start, lint, 11 test:*, db:*)
├── server.ts                              # [ATIVO] Servidor Express na porta 3000 (API + Vite middleware em dev / dist em prod)
├── store.tsx                              # [ATIVO] Estado global comercial (localStorageAdapter, sanitizador anti-Burger-Lab, replaceCatalogFromTemplate)
├── supabase.ts                            # Barrel retrocompatível para src/lib/supabase.ts
├── tailwind.config.ts / tsconfig.json     # Configurações Tailwind e TypeScript (@/*, @shared/*, @validation/*, @rules/*, @server/*)
├── types.ts                               # Barrel retrocompatível para packages/shared-types
├── vercel.json                            # Rewrites Full-Stack (/api/* -> /api/index, SPA fallback) + Cache-Control PWA
├── vite.config.ts                         # Vite + vite-plugin-pwa (injectManifest) + manualChunks + aliases + copy assets
│
├── public/                                # [ATIVO] Assets públicos PWA
│   ├── pwa-192x192.png / pwa-512x512.png  # Ícones PWA padrão
│   ├── pwa-maskable-512x512.png           # Ícone maskable Android com safe-zone
│   ├── apple-touch-icon.png / favicon-32x32.png / icon.svg
│   └── offline.html                       # Página offline branded exibida pelo Service Worker
│
├── components/                            # [ATIVO] Componentes reutilizáveis da árvore principal
│   ├── Receipt.tsx                        # Comprovante térmico com QR Code e hash FNV-1a
│   ├── StoreFooter.tsx / StoreHeader.tsx  # Cabeçalho e rodapé da vitrine clássica (com fallback monograma)
│   ├── admin/
│   │   ├── AdminOrderToast.tsx            # Toast animado + som Web Audio API para novos pedidos
│   │   ├── AdminSidebar.tsx               # Sidebar desktop recolhível, MobileSidebar e AdminMobileBottomNav
│   │   ├── AdminUI.tsx                    # Primitivos Mobile-First (Card, PageHeader, Button, Input, Select, Badge, etc.)
│   │   ├── OrderDeliveryBlock.tsx         # Bloco de entrega do pedido (endereço, copiar, Maps, Waze, WhatsApp entregador, ligar e mapa embutido)
│   │   └── ProductVariationsEditor.tsx    # Editor visual de variações/cores com presets, swatches, SKU e estoque
│   ├── builder/
│   │   ├── BuilderElementRenderer.tsx     # Renderizador de todos os blocos do Visual Store Builder (Shopify, Izakaya, Standard, Editorial)
│   │   ├── BuilderInspectorPanel.tsx      # Inspetor de propriedades do elemento/seção selecionado
│   │   ├── BuilderLeftPanel.tsx           # Painel lateral (Páginas, Elementos, Cores/Fontes/Scrollbar, Layout)
│   │   ├── BuilderRenderer.tsx            # Renderizador completo da loja (páginas, PDP, sacola, checkout 3 etapas — 100% temático)
│   │   ├── BuilderTopBar.tsx              # Barra superior do Editor Visual (dispositivos, undo/redo, rascunho/publicar, templates, versões)
│   │   ├── BuilderVersionHistoryModal.tsx # Histórico de versões publicadas com restauração segura
│   │   └── TemplatesStoreModal.tsx        # Loja de Templates com filtros por nicho, prévia ao vivo e importação de catálogo
│   ├── onboarding/
│   │   └── StoreOnboardingForm.tsx        # Formulário reutilizável de criação de loja com validação de slug em tempo real
│   ├── public/
│   │   └── PublicSiteLayout.tsx           # Layout institucional compartilhado (Landing, Termos, Privacidade, Suporte)
│   ├── pwa/
│   │   ├── ConnectionStatus.tsx / OfflineIndicator.tsx / UpdateAvailable.tsx
│   │   ├── InstallAppBanner.tsx / InstallAppButton.tsx / InstallAppModal.tsx
│   │   └── PushNotificationPermission.tsx # Opt-in de notificações Web Push (admin e clientes)
│   ├── qrcodes/
│   │   ├── QrEditorStudio.tsx             # Estúdio visual estilo QR customizer (10 tipos, cores/gradientes, logo, bordas, exportação)
│   │   ├── QrSvgPreview.tsx               # Prévia vetorial em tempo real com diagnóstico de leitura/contraste
│   │   └── QrTestModal.tsx                # Modal de teste interativo do QR Code antes da impressão
│   ├── super-admin/
│   │   ├── SuperAdminLayout.tsx           # Layout mobile-first exclusivo do platform_owner
│   │   └── superAdminHelpers.ts           # Formatadores e helpers de status/planos do Super Admin
│   └── ui/
│       ├── ResponsiveModal.tsx            # Bottom-sheet no mobile / modal centralizado no desktop (Escape + scroll lock)
│       └── theme-toggle.tsx               # Cópia legada não importada (ativo está em src/components/ui/theme-toggle.tsx)
│
├── views/                                 # [ATIVO] Todas as 36 telas montadas em App.tsx
│   ├── LandingPage.tsx                    # Site comercial principal em / (hosts da plataforma) com prévia dos 14 templates e planos
│   ├── LegalTerms.tsx / LegalPrivacy.tsx / SupportCenter.tsx # Páginas institucionais e LGPD
│   ├── StoreSignup.tsx / ActivateStoreInvite.tsx             # Autocadastro (/cadastrar-loja) e ativação por convite (/ativar-loja)
│   ├── Login.tsx / ResetPassword.tsx                         # Autenticação Supabase Auth e recuperação de senha
│   ├── TenantStorefront.tsx / Storefront.tsx                 # Vitrine pública Multi-Tenant (Builder + clássica) e deep-links de QR
│   ├── OrderTracking.tsx                                     # Rastreio público (/loja/:slug/pedido/:id) herdando tema do template
│   ├── DynamicQrRedirect.tsx                                 # Redirecionamento seguro de QR Code dinâmico (/q/:shortCode)
│   ├── VisualEditor.tsx                                      # Estúdio completo do Editor Visual Drag & Drop (/admin/editor)
│   ├── Admin{Dashboard,Orders,Products,Categories,Coupons,Gallery,Loyalty,Reviews,Finance,Tracking,Settings,Branding,Team,QRCodes,Plan,PlatformStores}.tsx
│   └── super-admin/
│       └── SuperAdmin{Dashboard,Stores,StoreDetail,Users,Plans,Settings,AuditLogs}.tsx
│
├── packages/                              # [ATIVO / COMPARTILHADO] Contratos, validações e regras puras
│   ├── shared-types/                      # domain.ts, saas.ts, env.ts, builder.ts, qrcode.ts, index.ts
│   ├── validation/                        # index.ts (slug, CPF/CNPJ, fontes, branding, pedidos, deliveryLocation) e builder.ts (anti-XSS/HTML/JS)
│   └── business-rules/                    # pricing.ts, loyalty.ts, orders.ts, rbac.ts, deliveryLocation.ts (Maps/Waze/endereço/tel), whatsappOrder.ts (cliente + entregador)
│
├── server/                                # [ATIVO] API Express + PostgreSQL RLS + Serviços
│   ├── app.ts                             # createApiApp(): segurança, CORS, requestContext, rotas e errorHandler
│   ├── config/env.ts                      # Validação de ambiente (development/test/production, Supabase, PostgreSQL, VAPID)
│   ├── db/                                # postgres.ts (pool SSL/PgBouncer), rlsContext.ts (SET LOCAL ROLE authenticated), migrator.ts
│   ├── integrations/supabaseAdmin.ts      # Clientes Supabase server-side (admin + public) e probes Auth/Storage
│   ├── lib/logger.ts                      # Logger JSON estruturado com redação de segredos
│   ├── middleware/                        # cors.ts, requestContext.ts, authMiddleware.ts, storeContextMiddleware.ts, authorizationMiddleware.ts, errorHandler.ts
│   ├── modules/                           # health, auth, stores, onboarding, publicStores, push, qrcodes, superAdmin
│   ├── policies/accessPolicies.ts         # RBAC e verificação de cotas
│   ├── services/                          # auth, authorization, storeResolver, storeOnboarding, storeBranding, storeBuilder, pushNotification, qrCode, superAdmin
│   └── scripts/                           # migrate.ts, checkDbConnection.ts + 11 suítes test*.ts
│
├── supabase/                              # [ATIVO / BANCO DE DADOS]
│   ├── config.toml / seed.sql
│   ├── migrations/                        # 0001 a 0014 (core, storage, tenants, triggers/RLS, RBAC, multi-tenant, onboarding, branding, grants, super-admin, visual builder, PWA push, QR codes, Jost font)
│   └── rollbacks/                         # Scripts .down.sql reversíveis para as migrations
│
├── docs/                                  # Guias de engenharia (ARCHITECTURE, LOCAL_SETUP, SUPABASE_SETUP, DATABASE_SCHEMA, AUTH_AND_PERMISSIONS, MULTI_TENANT_ARCHITECTURE, STORE_ONBOARDING, BRANDING_AND_DOMAINS, SUPER_ADMIN)
│
└── src/                                   # [MISTO: CAMADAS ATIVAS + ÁRVORE LEGADA INATIVA]
    ├── sw.ts                              # [ATIVO] Service Worker customizado (Workbox + cache isolation Multi-Tenant + Web Push)
    ├── assets/images/                     # [ATIVO] Imagens de estúdio dos 14 templates (hero_*.jpg, *sushi*.jpg, etc.)
    ├── builder/                           # [ATIVO] elementCatalog.ts (38 elementos), templates.ts (14 templates), templateCatalogs.ts (catálogos por nicho)
    ├── config/                            # [ATIVO] env.ts, api.ts
    ├── contexts/                          # [ATIVO] AuthContext, StoreContext, ThemeContext, PWAContext, TenantContext
    ├── lib/                               # [ATIVO] supabase.ts, applyStoreBranding.ts, tilt3d.ts, useViewportDevice.ts, utils.ts, pwa/*, qrcodes/*
    ├── services/                          # [ATIVO] api/, auth/, branding/, builder/, health/, onboarding/, pwa/, qrcodes/, repositories/, storage/, superAdmin/, tenant/
    ├── components/ui/theme-toggle.tsx     # [ATIVO] Toggle Claro/Escuro do painel admin
    └── (App.tsx, store.tsx, types.ts, pages/*, components/{admin,store,ui}/*, hooks/*) # [INATIVO / LEGADO]
```

### Quando mexer em cada arquivo principal
- **Rotas, proteção RBAC/Super Admin, lazy loading e cabeçalho do admin:** `App.tsx`.
- **Tipos compartilhados, validações e regras puras:** `packages/shared-types/*`, `packages/validation/*` e `packages/business-rules/*`.
- **Templates, elementos, PDP, sacola, checkout e unificação de tema das lojas:** `src/builder/{templates,templateCatalogs,elementCatalog}.ts` e `components/builder/{BuilderRenderer,BuilderElementRenderer,TemplatesStoreModal}.tsx`.
- **Rastreio público com tema da loja:** `views/OrderTracking.tsx`.
- **QR Codes da loja (editor, renderização, templates, redirecionamento):** `src/lib/qrcodes/*`, `components/qrcodes/*`, `views/{AdminQRCodes,DynamicQrRedirect}.tsx`, `server/services/qrCodeService.ts`.
- **PWA, offline e Web Push:** `src/sw.ts`, `src/contexts/PWAContext.tsx`, `src/lib/pwa/*`, `components/pwa/*`, `server/services/pushNotificationService.ts`.
- **Identidade visual, fontes e domínios:** `views/AdminBranding.tsx`, `src/lib/applyStoreBranding.ts`, `server/services/storeBrandingService.ts`.
- **Painel Super Admin:** `views/super-admin/*`, `components/super-admin/*`, `server/services/superAdminService.ts`.
- **Estado comercial local e sincronização entre abas:** `store.tsx` e `src/services/storage/localStorageAdapter.ts`.

---

## 4. Como o app funciona (arquitetura)

### Fluxo geral de inicialização (Boot)
1. `index.html` carrega fontes iniciais, meta tags PWA/iOS (`viewport-fit=cover`, safe-areas), Design System Mobile-First, dark mode do admin, variáveis da scrollbar dinâmica e monta `/index.tsx`.
2. `index.tsx` renderiza `<App />` com a seguinte árvore de providers:
   ```text
   AppProvider (store.tsx — catálogo, pedidos, cupons, fidelidade e toasts)
     └── AuthProvider (Supabase Auth + /api/auth/me + RBAC)
           └── StoreProvider (contexto Multi-Tenant validado via /api/stores/context)
                 └── ThemeProvider (claro/escuro do painel admin)
                       └── PWAProvider (instalação, SW update, online/offline, Push)
                             └── BrowserRouter (URLs limpas)
                                   ├── OfflineIndicator
                                   ├── Suspense + Routes (React.lazy por módulo)
                                   ├── AdminToastBridge (AdminOrderToast em /admin/*)
                                   ├── UpdateAvailable (banner de atualização do SW)
                                   └── InstallAppModal (instruções inteligentes iOS/Android/Desktop)
   ```
3. Na rota raiz `/`, `RootEntry` verifica `isPlatformInfrastructureHost(hostname)`:
   - Em hosts da plataforma (`localhost`, `.vercel.app`, `.run.app`, etc.), renderiza a **`LandingPage`** comercial;
   - Em domínios próprios ou subdomínios de lojistas, renderiza diretamente `<TenantStorefront mode="host" />`.

### Autenticação, RBAC e Isolamento Multi-Tenant
- **Autenticação oficial:** Supabase Auth (`email/senha`, cadastro, recuperação de senha em `/admin/reset-password`, sessão restaurada automaticamente via `AuthContext`). O fallback local legado é permitido apenas em `development` e desativado completamente em `production` (`webEnv.allowLegacyLocalAuth`).
- **7 Papéis Oficiais (RBAC):**
  - Plataforma: `platform_owner` (acesso exclusivo ao `/super-admin/*`), `platform_support`;
  - Estabelecimento: `store_owner`, `store_admin`, `manager`, `attendant`, `cashier`.
- **Pipeline de segurança no backend:** `authMiddleware` (valida JWT Supabase) → `storeContextMiddleware` (resolve `storeId` autorizado e verifica status operacional) → `authorizationMiddleware` (checa permissão granular) → `withAuthenticatedRlsScope` (executa SQL dentro de transação com `SET LOCAL ROLE authenticated` e claims do JWT, garantindo isolamento duplo API + PostgreSQL RLS).

### Motor de Vitrine, Visual Store Builder e Unificação Global de Tema
- Cada loja pode operar com o **Visual Store Builder** publicado (`publishedBuilderConfig` salvo em `public.store_builder_configs`, com fallback para o template selecionado) ou com a vitrine clássica (`views/Storefront.tsx`).
- São **14 templates multi-nicho completos**, cada um com `tokens` próprios (`colors`, `typography`, `buttons`, `layout`) e páginas estruturadas (`home`, `produtos`/`Cardápio`, `categorias`, `sobre`, `contato`, `politicas`).
- **Unificação total de identidade visual:** `BuilderRenderer.tsx`, `BuilderElementRenderer.tsx`, `templates.ts` (`buildStandardSystemPages`) e `OrderTracking.tsx` derivam todas as cores de fundo, superfícies elevadas, bordas, inputs, pílulas, contraste claro/escuro (`isHexDark`), raios de botão/card e famílias tipográficas (`headingFont`, `bodyFont`, `buttonFont`) diretamente de `builderDoc.tokens` — garantindo que templates escuros (como `kim-sushi-izakaya` e `noir-premium`) e claros mantenham 100% da identidade em todas as rotas (Home, Cardápio/Produtos, Página de Produto, Sacola, Checkout 3 etapas, páginas secundárias e Rastreio de Pedido).

### PWA, Service Worker e Isolamento de Cache
- `vite-plugin-pwa` compila `src/sw.ts` (`injectManifest`, `registerType: 'prompt'`).
- **Segurança de cache Multi-Tenant:** APIs privadas, rotas autenticadas (`/api/auth`, `/api/stores`, `/api/super-admin`) e mutações (`POST/PATCH/DELETE`) nunca são cacheadas (`NetworkOnly`). Apenas assets estáticos e leitura pública da vitrine usam estratégias controladas com TTL curto; no logout (`CLEAR_PRIVATE_CACHES`) e na troca de loja (`CLEAR_TENANT_CACHE`), os caches correspondentes são limpos automaticamente.
- **Manifest dinâmico por tenant:** `GET /api/public/stores/manifest` serve manifest personalizado com nome, cores e ícone da loja ativa, permitindo instalar tanto o SaaS quanto a loja pública individual.

### Persistência local (`localStorage`) e sincronização entre abas
Para o domínio comercial atual (`store.tsx`), cada fatia é salva via `localStorageAdapter` (`zap_*`) com listener `window.addEventListener('storage')`, sincronizando pedidos e pontos entre abas e disparando o `AdminOrderToast` com som Web Audio API:

| Chave `localStorage` | Conteúdo persistido | Escopo |
|---|---|---|
| `zap_admin_auth` | Flag de sessão local legado (somente `development`) | Sessão legada |
| `zap_admin_sidebar_collapsed` | `'true'` ou `'false'` | Estado recolhido da sidebar |
| `zap_settings` | `StoreSettings` (sanitizado contra assets legados do Burger Lab) | Loja local |
| `zap_products` / `zap_categories` / `zap_orders` / `zap_coupons` / `zap_reviews` / `zap_points` | Arrays comerciais da loja | Operação comercial |
| `zap_admin_order_sound` | `'true'` ou `'false'` | Preferência de alerta sonoro |
| `admin-theme` | `'light'` ou `'dark'` | Tema do painel admin |

### Fluxos principais ponta a ponta
1. **Aquisição e onboarding do lojista:** `LandingPage` (`/`) → escolhe plano e clica em criar loja → `/cadastrar-loja?plano=...` → cria conta Supabase Auth + loja atômica no PostgreSQL → acessa `/admin` e personaliza no `/admin/editor`.
2. **Compra do cliente na vitrine:** `/loja/:slug` (ou domínio próprio / `/q/:shortCode`) → navega por categorias/filtros → abre Página Completa de Produto com zoom e seleção de variações/cores → adiciona à sacola → Checkout em 3 etapas (`1. Dados` → `2. Entrega/Retirada + ViaCEP` → `3. Pagamento + Cupom`) → finaliza pedido → abre WhatsApp (`wa.me`) com mensagem padronizada + link de acompanhamento `/loja/:slug/pedido/:id`.
3. **Atendimento, rastreio e avaliação:** Novo pedido dispara `AdminOrderToast` (e Web Push quando ativo) → operador gerencia status no Kanban (`/admin/orders`) → cliente acompanha timeline de 4 etapas em `/loja/:slug/pedido/:id` (no mesmo tema visual do template da loja) e avalia os produtos após conclusão.
4. **Divulgação via QR Codes:** Lojista cria QR Code personalizado em `/admin/qrcodes` (Site, Produto, Categoria, PIX BR Code, WhatsApp, Instagram, Cupom, Rastreio, Avaliação ou vCard), testa, exporta em PNG/SVG/WebP/PDF A4 ou usa link dinâmico `/q/:shortCode` com contagem de leituras.

---

## 5. Telas do app

Abaixo estão documentadas **todas as 36 telas ativas** montadas em `App.tsx` (carregadas com `React.lazy` + `Suspense`), agrupadas por área funcional, seguidas de um resumo da árvore paralela inativa (`src/pages/*`).

### 5.1 Site Comercial, Institucional e Onboarding Público
- **`LandingPage` (`views/LandingPage.tsx`, rota `/` em hosts da plataforma):** página comercial do ZapStore SaaS dentro de `PublicSiteLayout`, com hero interativo de 6 segmentos, faixa de métricas, bento de recursos (`01.`–`04.`), galeria filtrável dos **14 templates multi-nicho** (incluindo `Kim Sushi — Izakaya Noir`) com prévia ao vivo em modal (`<BuilderRenderer mode="preview" />` em Desktop/Tablet/Mobile), tabela de planos (`free`, `starter`, `pro`, `enterprise`) com alternador Mensal/Anual (20% OFF) e redirecionamento `/cadastrar-loja?plano=<codigo>`, FAQ expansível e formulário comercial validado para WhatsApp.
- **`LegalTerms` (`/termos`), `LegalPrivacy` (`/privacidade`, LGPD Lei nº 13.709/2018) e `SupportCenter` (`/suporte`, busca de guias + formulário de chamado/DPO):** páginas institucionais públicas compartilhando `PublicSiteLayout`.
- **`StoreSignup` (`views/StoreSignup.tsx`, rota `/cadastrar-loja`):** autocadastro comercial com criação de conta Supabase Auth + onboarding atômico da loja (`StoreOnboardingForm`), pré-seleção de plano via `?plano=` e verificação de slug em tempo real.
- **`ActivateStoreInvite` (`views/ActivateStoreInvite.tsx`, rota `/ativar-loja?token=`):** ativação segura de proprietário convidado por cadastro manual via token SHA-256 de uso único.
- **`DynamicQrRedirect` (`views/DynamicQrRedirect.tsx`, rota `/q/:shortCode`):** resolve QR Codes dinâmicos da loja via `GET /api/public/qrcodes/:shortCode`, contabiliza leitura e redireciona com proteção contra URLs inseguras.

### 5.2 Vitrine Pública, PDP, Checkout e Rastreio
- **`TenantStorefront` (`views/TenantStorefront.tsx`, rotas `/loja/:slug` e `/` em domínios próprios):** resolve a loja no backend (`GET /api/public/stores/by-slug/:slug` ou `/resolve`), aplica identidade visual/fonte/favicon/scrollbar/manifest PWA dinâmico via `applyStoreBranding`, e renderiza o documento publicado do Visual Store Builder (`<BuilderRenderer />`) ou a vitrine clássica (`<Storefront />`), com tratamento gracioso de `503 SERVICE_UNAVAILABLE`, loja suspensa e `404`.
- **`Storefront` (`views/Storefront.tsx`):** vitrine clássica e fallback de preview com banners, filtros de categoria/preço, seleção de variações/cores, página completa do produto com zoom lupa/lightbox, deep-links de QR Code (`?produto=`, `?acao=add-to-cart`, `?categoria=`, `?cupom=`, `?secao=`), checkout WhatsApp com máscaras brasileiras, ViaCEP, geolocalização GPS opcional (LGPD) e comprovante `<Receipt />`.
- **`BuilderRenderer` (`components/builder/BuilderRenderer.tsx`):** motor principal da vitrine para os **14 templates multi-nicho**, incluindo navegação entre páginas (`home`, `produtos`/`Cardápio`, `categorias`, `sobre`, `contato`, `politicas`), Página Completa de Produto (galeria + zoom + lightbox + variações/cores + barra fixa mobile + similares), Drawer lateral da sacola e Checkout guiado em 3 etapas estilo Shopify (`1. Seus dados` → `2. Entrega/Retirada + ViaCEP + GPS opcional` → `3. Pagamento + Cupom + Comprovante`), **100% temático pelos tokens do template ativo** (incluindo temas escuros e tipografia).
- **`OrderTracking` (`views/OrderTracking.tsx`, rotas `/loja/:slug/pedido/:id` e `/pedido/:id`):** página pública de acompanhamento do pedido com herança integral da identidade visual do template publicado (cores, superfícies, bordas, raios e Google Fonts), linha do tempo em 4 etapas, itens com variações/cores, resumo de entrega/pagamento, botão WhatsApp, opt-in de Web Push para atualizações do pedido e avaliação pós-entrega (1–5 estrelas + comentário).

### 5.3 Autenticação
- **`Login` (`views/Login.tsx`, rota `/admin/login`, aliases `/login` e `/super-admin/login`):** login oficial via Supabase Auth (e-mail/senha, criar conta, esqueci minha senha), preservação da rota de destino (`location.state.from`), identidade ZapStore e acesso local legado apenas em `development`.
- **`ResetPassword` (`views/ResetPassword.tsx`, rota `/admin/reset-password`):** redefinição de senha via link oficial de recuperação do Supabase Auth.

### 5.4 Painel Administrativo do Lojista (`/admin/*`, Mobile-First)
- **`AdminDashboard` (`/admin`):** Dashboard Executivo com banner da loja, filtro individual por cliente, 4 cards `SpotlightCard` 3D com `AnimatedCounter` (Faturamento Real, Pedidos em Andamento, Recebimentos Confirmados, Taxa de Conclusão Real), faixa operacional de KPIs + atalhos rápidos, gráficos interativos `recharts` (`AreaChart` 7d/30d/3m com filtro de categoria, `BarChart` últimos 7 dias, `PieChart` por forma de pagamento), top 6 produtos por receita e tabela de consumo real por cliente (sem o antigo bloco de cards por categoria).
- **`AdminOrders` (`/admin/orders`):** Quadro Kanban em 5 colunas (`Novo`, `Em Preparação`, `Saiu para Entrega`, `Concluído`, `Cancelados`) com avanço, cancelamento, reativação, botão **Simular pedido** (com dados estruturados de entrega e troco), limpeza de histórico e modal responsivo de detalhes com o bloco **`OrderDeliveryBlock`** exclusivo para pedidos de entrega (endereço completo, cópia rápida, Google Maps, Waze, WhatsApp para o entregador, ligação `tel:` e mapa embutido recolhível no mobile).
- **`AdminProducts` (`/admin/products`, `?action=new`):** CRUD completo de produtos com capa/galeria, marca, fabricante, SKU, selo destaque (`badgeText`), controle de estoque, oferta promocional e editor visual **`ProductVariationsEditor`** (presets Cor/Tamanho/Sabor/Peso, swatches de cor, preço extra, SKU e estoque por opção).
- **`AdminCategories` (`/admin/categories`, `?action=new`):** CRUD de categorias com ordenação (`order_index`) e visibilidade pública/privada.
- **`AdminCoupons` (`/admin/coupons`):** CRUD de cupons percentuais ou fixos com validade, limite de uso e `ResponsiveModal`.
- **`AdminGallery` (`/admin/gallery`):** Gestão de banners promocionais da vitrine.
- **`AdminLoyalty` (`/admin/loyalty`):** Regras de pontuação por R$ 1,00, valor de resgate e ajuste manual de saldo por cliente.
- **`AdminReviews` (`/admin/reviews`):** Moderação, resumo de médias por produto e cadastro manual de avaliações.
- **`AdminFinance` (`/admin/finance`):** Controle de valores recebidos vs a receber, agrupamento por forma de pagamento e baixa de pagamento por pedido.
- **`AdminTracking` (`/admin/tracking`):** Lista de pedidos com filtro (`Em andamento` / `Todos`), prévia do endereço de entrega com botão **Localização** (modal com `OrderDeliveryBlock` para pedidos de entrega), cópia de link `/loja/:slug/pedido/:id` e envio direto de status no WhatsApp do cliente.
- **`AdminQRCodes` (`/admin/qrcodes`):** Módulo **"QR Codes da Loja"** com busca, filtros por tipo, prévia, ações (editar, duplicar, testar, baixar, excluir), 13 modelos prontos hidratados com os dados reais da loja e o estúdio visual completo `QrEditorStudio` (10 tipos: Site, Produto, Categoria, PIX EMVCo BR Code com CRC16-CCITT, Instagram, WhatsApp, Cupom, Rastreio, Avaliação e Contato vCard 3.0; 11 estilos de corpo, cantos, gradientes, logo central, 8 bordas e exportação PNG/SVG/WebP/PDF A4).
- **`AdminBranding` (`/admin/branding`):** Identidade visual da loja no Supabase (cores, allowlist de fontes seguras, upload de logo/favicon no bucket `store-assets` com RLS e gestão de domínios próprios com verificação real de DNS TXT).
- **`AdminTeam` (`/admin/team`):** Gestão de membros da loja (`store_members`), papéis RBAC e criação de novos estabelecimentos.
- **`AdminSettings` (`/admin/settings`):** Configurações da loja em **7 abas**: `Geral`, `Aparência`, `Pagamento`, `Entrega`, `Contato`, `Responsável` e **`App & Push`** (instalação PWA e gerenciamento de notificações Web Push).
- **`AdminPlan` (`/admin/plan`):** Informações do plano contratado (acessível por URL direta).
- **`VisualEditor` (`/admin/editor`, tela cheia):** Estúdio Drag & Drop completo com 3 painéis + barra superior (e gavetas adaptativas em mobile/tablet), 38 elementos em 5 categorias, **Loja de Templates com 14 modelos multi-nicho** (e importação de catálogo de exemplo em 1 clique), edição de páginas/cores/tipografia/scrollbar, rascunho vs publicação isolada e histórico de versões com restauração.

### 5.5 Painel Super Admin Exclusivo (`/super-admin/*`, somente `platform_owner`)
- **`SuperAdminDashboard` (`/super-admin`):** Métricas globais em tempo real (lojas totais, ativas, trial/pendentes, suspensas/canceladas, usuários, domínios, planos e logs recentes).
- **`SuperAdminStores` (`/super-admin/stores`):** Listagem, busca, filtros por status/plano, cadastro manual com convite e ações de ciclo de vida.
- **`SuperAdminStoreDetail` (`/super-admin/stores/:storeId`):** Gestão detalhada de loja (cadastro, plano, status, branding, domínios, equipe e convites).
- **`SuperAdminUsers` (`/super-admin/users`):** Gestão de usuários reais, papéis globais e vínculos em estabelecimentos.
- **`SuperAdminPlans` (`/super-admin/plans`):** Visão consolidada dos planos e ativação comercial por loja.
- **`SuperAdminSettings` (`/super-admin/settings`):** Configurações globais da plataforma (`public.platform_settings`).
- **`SuperAdminAuditLogs` (`/super-admin/audit-logs`):** Histórico imutável append-only de auditoria (`public.platform_audit_logs`).

### 5.6 Árvore paralela INATIVA (`src/pages/*`)
Preservada apenas como legado histórico não montado no `index.html` (`src/pages/{Storefront,Login,OrderTracking,NotFound}.tsx` e `src/pages/admin/*`). Não afeta a aplicação em execução.

---

## 6. Rotas e navegação

A aplicação ativa utiliza **`BrowserRouter`** (`react-router-dom`) em `App.tsx` (URLs limpas `/caminho`, suportadas por `server.ts`, `vercel.json` e `netlify.toml`), com divisão de bundles via `React.lazy` + `Suspense`.

| Caminho | Tela / Componente | Wrapper / Layout | Acesso | Parâmetros / Query | Observações |
|---|---|---|---|---|---|
| `/` | `RootEntry` (`LandingPage` ou `TenantStorefront mode="host"`) | `PublicSiteLayout` (Landing) | Pública | — | Landing Page nos hosts da plataforma; vitrine da loja em domínios próprios |
| `/q/:shortCode` | `DynamicQrRedirect` | Nenhum | Pública | `:shortCode` | Redirecionamento seguro de QR Code dinâmico com contagem de scans |
| `/loja/:slug` | `TenantStorefront` (`mode="slug"`) | Nenhum | Pública | `:slug`, `?produto=`, `?acao=`, `?categoria=`, `?cupom=`, `?secao=` | Vitrine Multi-Tenant (Visual Store Builder ou clássica) + deep-links de QR |
| `/loja/:slug/pedido/:id` | `OrderTracking` | Nenhum | Pública | `:slug`, `:id` | Acompanhamento público do pedido herdando 100% do tema/fonte do template publicado |
| `/pedido/:id` | `OrderTracking` | Nenhum | Pública | `:id` | Rota legada de rastreio de pedido |
| `/cadastrar-loja` | `StoreSignup` | Nenhum | Pública | `?plano=` | Autocadastro comercial + onboarding atômico da loja |
| `/ativar-loja` | `ActivateStoreInvite` | Nenhum | Pública (token) | `?token=` | Ativação segura via convite SHA-256 |
| `/termos` / `/privacidade` / `/suporte` | `LegalTerms` / `LegalPrivacy` / `SupportCenter` | `PublicSiteLayout` | Pública | `#contato`, `#lgpd` | Páginas legais, LGPD e central de suporte |
| `/admin/login` (aliases `/login`, `/super-admin/login`) | `Login` | Nenhum | Pública | — | Login Supabase Auth + redirecionamento pós-login |
| `/admin/reset-password` | `ResetPassword` | Nenhum | Pública | — | Redefinição de senha Supabase Auth |
| `/admin` | `AdminDashboard` | `ProtectedRoute(store:read)` + `AdminLayout` | Protegida (RBAC) | — | Dashboard Executivo |
| `/admin/orders` | `AdminOrders` | `ProtectedRoute(orders:read)` + `AdminLayout` | Protegida (RBAC) | — | Quadro Kanban de pedidos |
| `/admin/tracking` | `AdminTracking` | `ProtectedRoute(orders:read)` + `AdminLayout` | Protegida (RBAC) | — | Links `/loja/:slug/pedido/:id` + envio WhatsApp |
| `/admin/products` | `AdminProducts` | `ProtectedRoute(catalog:read)` + `AdminLayout` | Protegida (RBAC) | `?action=new` | CRUD de produtos + `ProductVariationsEditor` |
| `/admin/categories` | `AdminCategories` | `ProtectedRoute(catalog:read)` + `AdminLayout` | Protegida (RBAC) | `?action=new` | CRUD de categorias |
| `/admin/coupons` | `AdminCoupons` | `ProtectedRoute(catalog:write)` + `AdminLayout` | Protegida (RBAC) | — | CRUD de cupons |
| `/admin/gallery` | `AdminGallery` | `ProtectedRoute(catalog:write)` + `AdminLayout` | Protegida (RBAC) | — | Gestão de banners |
| `/admin/loyalty` | `AdminLoyalty` | `ProtectedRoute(settings:write)` + `AdminLayout` | Protegida (RBAC) | — | Programa de fidelidade |
| `/admin/reviews` | `AdminReviews` | `ProtectedRoute(store:read)` + `AdminLayout` | Protegida (RBAC) | — | Avaliações de produtos |
| `/admin/finance` | `AdminFinance` | `ProtectedRoute(finance:read)` + `AdminLayout` | Protegida (RBAC) | — | Controle financeiro |
| `/admin/qrcodes` | `AdminQRCodes` | `ProtectedRoute(store:read)` + `AdminLayout` | Protegida (RBAC) | — | Gerador e gestão de QR Codes da Loja (RLS 5 papéis) |
| `/admin/branding` | `AdminBranding` | `ProtectedRoute(settings:write)` + `AdminLayout` | Protegida (RBAC) | — | Identidade visual, Storage e verificação DNS TXT |
| `/admin/team` | `AdminTeam` | `ProtectedRoute(team:read)` + `AdminLayout` | Protegida (RBAC) | — | Equipe, papéis RBAC e novas lojas |
| `/admin/settings` | `AdminSettings` | `ProtectedRoute(settings:write)` + `AdminLayout` | Protegida (RBAC) | — | Configurações em 7 abas (inclui App & Push) |
| `/admin/plan` | `AdminPlan` | `ProtectedRoute(settings:read)` + `AdminLayout` | Protegida (RBAC) | — | Plano atual (acesso por URL direta) |
| `/admin/editor` | `VisualEditor` | `ProtectedRoute(settings:write)` | Protegida (RBAC) | — | Estúdio Visual Store Builder em tela cheia |
| `/admin/platform/stores` | `<Navigate to="/super-admin/stores" />` | Redirecionamento | — | — | Compatibilidade retroativa |
| `/super-admin` e `/super-admin/{stores,stores/:storeId,users,plans,settings,audit-logs}` | Telas `SuperAdmin*` | `SuperAdminRoute` + `SuperAdminLayout` | Exclusiva `platform_owner` | `:storeId` | Aliases `/superadmin/*` redirecionam para `/super-admin` |
| `*` | `<Navigate to="/" />` | Nenhum | Pública | — | Fallback para a raiz |

---

## 7. Componentes reutilizáveis

### 7.1 Componentes ativos principais

| Grupo / Componente | Arquivos | Onde é usado | Papel principal |
|---|---|---|---|
| **Visual Store Builder** | `components/builder/{BuilderRenderer,BuilderElementRenderer,BuilderTopBar,BuilderLeftPanel,BuilderInspectorPanel,TemplatesStoreModal,BuilderVersionHistoryModal}.tsx` | `VisualEditor`, `TenantStorefront`, `LandingPage` | Renderização temática completa dos 14 templates (Home, Páginas secundárias, PDP, Sacola, Checkout 3 etapas), Drag & Drop, inspetor, loja de templates e versionamento |
| **QR Codes da Loja** | `components/qrcodes/{QrEditorStudio,QrSvgPreview,QrTestModal}.tsx` | `AdminQRCodes` | Estúdio de personalização visual de QR Codes (10 tipos, 13 modelos, contraste WCAG, logo central, bordas, exportação PNG/SVG/WebP/PDF A4 e teste) |
| **PWA & Web Push** | `components/pwa/{InstallAppButton,InstallAppBanner,InstallAppModal,OfflineIndicator,ConnectionStatus,UpdateAvailable,PushNotificationPermission}.tsx` | `App.tsx`, `AdminSettings`, `SuperAdminLayout`, `PublicSiteLayout`, `TenantStorefront`, `OrderTracking` | Instalação inteligente (Android/iOS/Desktop), banner offline, atualização do SW e opt-in de Web Push |
| **Painel Admin UI & Navegação** | `components/admin/{AdminUI,AdminSidebar,AdminOrderToast,OrderDeliveryBlock,ProductVariationsEditor}.tsx` | `App.tsx` e todas as telas `Admin*.tsx` | Primitivos Mobile-First, sidebar recolhível + drawer + barra inferior fixa mobile (`AdminMobileBottomNav`), toast em tempo real com Web Audio API, bloco de entrega com navegação Maps/Waze/WhatsApp entregador/mapa embutido e editor de variações/cores |
| **ResponsiveModal** | `components/ui/ResponsiveModal.tsx` | Telas Admin, Super Admin, QR Codes e Vitrine | Bottom-sheet/fullscreen no mobile e modal centralizado no desktop com fechamento por `Escape` e trava de scroll |
| **Super Admin Layout** | `components/super-admin/{SuperAdminLayout,superAdminHelpers}.ts` | Todas as telas `SuperAdmin*.tsx` | Navegação mobile-first e helpers exclusivos do `platform_owner` |
| **Site Institucional & Onboarding** | `components/public/PublicSiteLayout.tsx`, `components/onboarding/StoreOnboardingForm.tsx` | `LandingPage`, `Legal*`, `SupportCenter`, `StoreSignup`, `NoStoreOnboarding` | Cabeçalho/rodapé comercial-legal e formulário de criação de loja com validação de slug |
| **Vitrine Clássica & Comprovante** | `components/{StoreHeader,StoreFooter,Receipt}.tsx` | `Storefront`, `BuilderRenderer` | Cabeçalho/rodapé com fallback monograma e comprovante térmico com QR Code e hash FNV-1a |
| **ThemeToggle** | `src/components/ui/theme-toggle.tsx` | `App.tsx` (`AdminLayout`) | Switch Claro/Escuro acessível do painel admin |

### 7.2 Componentes duplicados ou inativos
- `components/ui/theme-toggle.tsx`: cópia legada sem uso (o ativo é `src/components/ui/theme-toggle.tsx`).
- `src/components/{ui,admin,store}/*`: usados apenas pela árvore paralela inativa `src/App.tsx`.

---

## 8. Dados e modelos

Os contratos ativos ficam em `packages/shared-types/` (`domain.ts`, `saas.ts`, `env.ts`, `builder.ts`, `qrcode.ts`), re-exportados na raiz por `types.ts`.

### Enum `OrderStatus`
```ts
export enum OrderStatus {
  NOVO = 'Novo',
  EM_PREPARACAO = 'Em Preparação',
  SAIU_ENTREGA = 'Saiu para Entrega',
  CONCLUIDO = 'Concluído',
  CANCELADO = 'Cancelado'
}
```

### Entidades comerciais no estado local (`store.tsx` / `packages/shared-types/domain.ts`)
| Modelo | Campos principais | Chave `localStorage` | Operações |
|---|---|---|---|
| **`StoreSettings`** | `id`, `name`, `description`, `segment`, `subdomain`, `whatsapp`, `primaryColor`, `secondaryColor`, `backgroundColor`, `textColor`, `fontFamily`, `buttonRadius`, `cardRadius`, `logoUrl` (sanitizada contra legado Burger Lab), `coverImageUrl?`, `banners: Banner[]`, `minOrderValue`, `businessHours`, `layoutType`, endereço completo, redes/contato, pagamento (`acceptCash`, `acceptDebit`, `acceptCredit`, `acceptPix`, `pixKey`, `pixType`), entrega, analytics, responsável e fidelidade (`loyaltyEnabled`, `pointsPerReal`, `pointValue`) | `zap_settings` | `saveSettings` |
| **`Product`** | `id`, `store_id`, `name`, `description`, `price`, `promotionPrice?`, `imageUrl`, `active`, `category`, `brand?`, `manufacturer?`, `inStock?`, `badgeText?`, `modifiers: ModifierGroup[]` (`displayType?: 'buttons' \| 'color_swatch'`, opções com `colorHex?`, `sku?`, `inStock?`), `ref?`, `onOffer?`, `galleryUrls?` | `zap_products` | `saveProduct`, `deleteProduct`, `replaceCatalogFromTemplate` |
| **`Category`** | `id`, `store_id`, `name`, `order_index`, `active`, `icon?` | `zap_categories` | `saveCategory`, `deleteCategory` |
| **`Coupon`** | `id`, `name`, `description`, `code`, `discountType`, `discountValue`, `maxDiscountValue?`, `quantity`, `usedCount`, `validUntilDate`, `validUntilTime`, `active` | `zap_coupons` | `saveCoupon`, `deleteCoupon` |
| **`Order`** | `id`, `store_id`, `customerName`, `customerPhone?`, `items`, `totalValue`, `deliveryFee`, `discount`, `finalValue`, `method`, `address?`, `deliveryDetails?`, `deliveryLocation?` (`{ lat, lng, accuracy? }`), `paymentMethod`, `status`, `createdAt`, `paymentStatus?`, `pointsEarned?`, `pointsRedeemed?`, `pointsDiscount?`, `storeSlug?`, `storeName?`, `storeWhatsapp?`, `storeLogoUrl?`, `storePrimaryColor?`, `couponCode?`, `changeFor?` | `zap_orders` | `createOrder`, `updateOrderStatus`, `updateOrderPayment`, `clearOrders` |
| **`Review`** | `id`, `productId`, `productName?`, `orderId?`, `customerName`, `rating`, `comment?`, `createdAt` | `zap_reviews` | `addReview`, `deleteReview`, `getProductRating` |
| **`CustomerPoints`** | `phone`, `name?`, `points`, `totalSpent`, `ordersCount` | `zap_points` | Automático em `createOrder` + `adjustCustomerPoints` |

### Modelos SaaS persistidos no PostgreSQL / Supabase (`14 migrations: 0001`–`0014`)
- **Infraestrutura (`0001`–`0002`):** `pgcrypto`, `public.schema_migrations` (RLS), `public.set_updated_at()`, `public.system_metadata` (RLS) e bucket `store-assets` no Supabase Storage.
- **Núcleo Multi-Tenant, RBAC e Onboarding (`0003`–`0007`):**
  - `public.profiles` (FK `auth.users`), `public.platform_roles` (camada global protegida por trigger anti-escalação), `public.stores` (slug único case-insensitive, 5 status: `pending_setup`, `trial`, `active`, `suspended`, `canceled`, CPF/CNPJ único, trava SQL para recursos pagos), `public.store_members` (`UNIQUE(store_id, user_id)` + 7 papéis RBAC + proteção contra remoção do último `store_owner`), `public.store_settings` (`1:1`), `public.store_domains` (`hostname` único + token DNS TXT) e `public.store_owner_invitations` (token apenas em hash SHA-256).
- **Identidade Visual, Storage RLS e Endurecimento (`0008`–`0009`):**
  - Allowlist SQL de fontes seguras, políticas RLS do bucket `store-assets` isoladas por `store_id` (`2MB`, sem SVG), revogação de privilégios amplos de `anon`/`authenticated` e `ALTER DEFAULT PRIVILEGES`.
- **Super Admin e Auditoria (`0010`):**
  - `public.platform_settings` (singleton sob RLS exclusiva de `platform_owner`) e `public.platform_audit_logs` (append-only imutável com trigger bloqueando `UPDATE`/`DELETE`).
- **Visual Store Builder (`0011` + `0014`):**
  - `public.store_builder_configs` (rascunho vs documento publicado + tokens de design), `public.store_builder_versions` (histórico de versões e backups de template) e inclusão das fontes Google seguras (incluindo `Jost` na migration `0014_add_jost_font.sql`).
- **PWA e Web Push (`0012`):**
  - `public.push_subscriptions`, `public.push_notification_preferences` e `public.push_delivery_logs` com `FORCE ROW LEVEL SECURITY` e `REVOKE ALL FROM anon`.
- **QR Codes da Loja (`0013`):**
  - `public.store_qr_codes` (10 tipos, configuração visual JSON, shortCode dinâmico, contador de leituras, imutabilidade de `store_id` e RLS granular para os 5 papéis da loja).
- **Scripts reversíveis:** `supabase/rollbacks/0003_*.down.sql` até `0013_*.down.sql`.
- **Próxima etapa de banco:** migração das tabelas comerciais (`categories`, `banners`, `products`, `orders`, `coupons`, `reviews`, `customer_points`, `subscriptions`) para PostgreSQL com isolamento `store_id` e RLS.

---

## 9. Integrações e APIs

| Integração | Status | Como funciona no código | Observações |
|---|---|---|---|
| **API Express Full-Stack (`server.ts` + `api/index.ts` + `server/`)** | Ativa | Roda na porta `3000` (Vite middleware em dev / `dist/` em prod) e como Serverless Function na Vercel (`api/index.ts`). Módulos ativos: `/health`, `/api/health/db`, `/api/auth/*`, `/api/stores/*` (contexto, branding, upload, domínios/DNS TXT, equipe, builder rascunho/publicar/templates/versões, push, qrcodes), `/api/onboarding/*`, `/api/public/stores/*` (`resolve`, `by-slug/:slug`, `manifest`, push de cliente), `/api/public/qrcodes/:shortCode`, `/api/push/*` e `/api/super-admin/*`. | Pipeline `authMiddleware` → `storeContextMiddleware` → `authorizationMiddleware` → `withAuthenticatedRlsScope` + tratamento `503 SERVICE_UNAVAILABLE` para falhas PostgreSQL. |
| **Supabase (`@supabase/supabase-js`) + PostgreSQL (`pg`)** | Ativa | Frontend (`src/lib/supabase.ts`) usa apenas chaves públicas (`VITE_SUPABASE_*`, bloqueando `service_role`); backend usa `server/db/postgres.ts` (TLS + PgBouncer/Vercel), `server/db/rlsContext.ts` e `server/integrations/supabaseAdmin.ts`. | Validação em `GET /api/health/db` e `npm run db:check`. |
| **Web Push (`web-push` VAPID)** | Ativa | Envio autenticado de notificações push pelo backend (`server/services/pushNotificationService.ts`) com proteção anti-SSRF e limpeza automática de inscrições 404/410; recepção e deep-linking no Service Worker (`src/sw.ts`). | Requer `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` no servidor. |
| **WhatsApp (`https://wa.me/` e `api.whatsapp.com/send`)** | Ativa | Formatador compartilhado `packages/business-rules/whatsappOrder.ts` monta mensagem estruturada para o lojista (`buildWhatsAppOrderMessage`) e ficha de rota pronta para o entregador (`buildDeliveryDriverMessage` com nº do pedido, cliente, endereço, pagamento, troco, total em dinheiro e link Google Maps). | Envio confirmado no app WhatsApp. |
| **Google Maps & Waze (links públicos sem chave de API) + Geolocation API** | Ativa | Utilitários puros `packages/business-rules/deliveryLocation.ts` geram links codificados (`maps/search`, `maps?q=...&output=embed`, `waze.com/ul`) priorizando coordenadas `lat,lng` quando disponíveis; checkout captura GPS opcional com aviso LGPD e `OrderDeliveryBlock` exibe prévia de mapa embutido com fallback. | Zero dependências pagas e zero chaves de API. |
| **ViaCEP (`https://viacep.com.br/ws/`)** | Ativa | Preenchimento automático de endereço ao digitar CEP válido de 8 dígitos nos checkouts de `BuilderRenderer.tsx` e `Storefront.tsx`. | Falha silenciosa graciosa caso indisponível. |
| **Google Fonts (allowlist de 14 fontes)** | Ativa | Carregamento dinâmico sob demanda via `ensureAllowedStoreFontLoaded` (`src/lib/applyStoreBranding.ts`), incluindo `Jost`, `DM Sans`, `Playfair Display`, `Cormorant Garamond`, `Space Grotesk`, `Outfit`, `Sora`, etc. | Restrito à allowlist oficial (anti-XSS/injeção). |
| **Web Audio API & Clipboard API** | Ativa | Alerta sonoro de novo pedido (`AdminOrderToast.tsx`) e cópia rápida de links/PIX/QR Codes. | Exige interação inicial para áudio e HTTPS/localhost para clipboard. |
| **Tailwind CSS CDN** | Ativa | Carregado via `<script src="https://cdn.tailwindcss.com"></script>` em `index.html` com configuração inline e Design System Mobile-First. | Migração futura planejada para CSS compilado com `@tailwindcss/vite`. |
| **Google Analytics / Facebook Pixel** | Parcial | Campos persistidos em `AdminSettings.tsx`, sem injeção automática de scripts na vitrine. | — |
| **Gemini API (`@google/genai`)** | Planejada | Dependência instalada e `GEMINI_API_KEY` reservada server-side, sem chamadas ativas ainda. | Uso futuro confirmado pelo proprietário. |

### Variáveis de ambiente (`.env.example`)
*Apenas nomes e finalidades — zero segredos:*
- **Servidor & Segurança:** `NODE_ENV`, `PORT`, `APP_URL`, `APP_ROOT_DOMAIN`, `CORS_ALLOWED_ORIGINS`, `API_BODY_LIMIT`, `LOG_LEVEL`, `REQUIRE_SUPABASE`, `REQUIRE_DATABASE`.
- **Supabase & PostgreSQL (server-side):** `SUPABASE_URL`, `SUPABASE_ANON_KEY` (`SUPABASE_PUBLISHABLE_KEY`), `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (`POSTGRES_URL`), `DATABASE_SSL`, `DATABASE_SSL_REJECT_UNAUTHORIZED`, `DATABASE_POOL_MAX`, `DATABASE_STATEMENT_TIMEOUT_MS`.
- **Web Push VAPID (server-side):** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (nunca `VITE_`), `VAPID_SUBJECT`.
- **IA (server-side):** `GEMINI_API_KEY`.
- **Frontend (públicas, prefixo `VITE_`):** `VITE_APP_ENV`, `VITE_API_BASE_URL`, `VITE_API_TIMEOUT_MS`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (`VITE_SUPABASE_PUBLISHABLE_KEY`).

---

## 10. Design e identidade visual

### Design System Responsivo Mobile-First (Painel Admin, Super Admin e Site Comercial)
- **Paleta oficial do SaaS:** Azul Royal (`blue-700`/`blue-600`/`blue-500`) e Índigo sobre fundo `#F8FAFC` / cards `#FFFFFF` no modo claro; no modo escuro (`.dark`), superfícies `#0b1220` / `#111827` / `#1f2937` com contraste acessível.
- **Responsividade total (320px a Ultrawide):**
  - Breakpoints `xs: 375px`, `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`;
  - Alvos de toque mínimos `>= 44px` em mobile, inputs `text-base sm:text-sm` (evita auto-zoom no iOS), `env(safe-area-inset-*)` (`.pb-safe`), tipografia fluida `clamp()`, `ResponsiveModal` (bottom-sheet/fullscreen no mobile, modal centralizado no desktop) e `AdminMobileBottomNav` fixa na base no mobile;
  - Tabelas administrativas adaptam-se automaticamente para cards empilháveis no mobile; Editor Visual opera com gavetas/abas deslizantes touch-friendly sem depender de mouse.
- **Scrollbar dinâmica:** controlada por `--scrollbar-thumb`, `--scrollbar-thumb-hover` e `--scrollbar-track` (azul ZapStore no painel e sincronizada à cor primária/personalizada da loja nas vitrines públicas).

### Identidade Visual das Lojas (14 Templates Multi-Nicho + Unificação Global de Tema)
- O Visual Store Builder oferece **14 templates independentes** com catálogos demonstrativos próprios (`src/builder/templates.ts` e `templateCatalogs.ts`):
  1. `default-zapstore` (Multi-Nicho Padrão)
  2. `shopify-commerce-pro` (Suplementos — Estilo Shopify)
  3. `fashion-lookbook-d2c` (Roupas & Moda D2C)
  4. `sneaker-drop-pro` (Tênis & Sneakers)
  5. `autoparts-pro` (Autopeças)
  6. `petshop-care` (Pet Shop)
  7. `pizzaria-forno` (Pizzaria Artesanal)
  8. `tech-grid` (Eletrônicos & Hardware)
  9. `editorial-luxe` (Beleza & Perfumaria)
  10. `noir-premium` (Relógios & Joias — Dark)
  11. `minimal-atelier` (Casa & Decoração)
  12. `vital-promo` (Eletro & Utilidades)
  13. `modern-studio` (Cafeteria & Empório)
  14. `kim-sushi-izakaya` (Culinária Japonesa — Izakaya Noir Dark com fonte `Jost`, padrão Seigaiha, brilho `#B8461A` e checkout estilo Shopify)
- **Herança integral em todas as rotas:** cada template propaga automaticamente seus tokens (`colors`, `typography`, `buttons`, `layout`) e luminância (`isHexDark`) para Home, Páginas Secundárias (clonando cabeçalho/rodapé da Home), Página Completa de Produto (PDP), Sacola lateral, Checkout em 3 etapas estilo Shopify e Página Pública de Rastreio (`/loja/:slug/pedido/:id`).

---

## 11. Funcionalidades

### Prontas (em operação no código ativo)
- **Site Comercial e Institucional:** Landing Page em `/` com prévia ao vivo dos 14 templates, tabela de planos Mensal/Anual, FAQ, contato WhatsApp, Termos (`/termos`), Privacidade/LGPD (`/privacidade`) e Central de Suporte (`/suporte`);
- **Multi-Tenant, Auth e Onboarding:** Supabase Auth (login, cadastro, recuperação de senha), RBAC de 7 papéis, isolamento duplo API + PostgreSQL RLS, autocadastro atômico (`/cadastrar-loja`), cadastro manual + convite SHA-256 (`/ativar-loja`), gestão de equipe (`/admin/team`) e verificação real de domínio próprio via DNS TXT (`/admin/branding`);
- **Visual Store Builder & 14 Templates Multi-Nicho:** estúdio Drag & Drop (`/admin/editor`), 38 elementos em 5 categorias, 14 templates com catálogos demonstrativos importáveis em 1 clique, rascunho vs publicado, histórico/restauração de versões, controle de scrollbar e **unificação visual total** (claro/escuro, cores, raios e tipografia) em todas as rotas da loja;
- **Vitrine, PDP e Checkout Estilo Shopify:** Página Completa de Produto com zoom lupa + lightbox + galeria + variações/cores (`color_swatch` e botões) + produtos similares + barra fixa mobile; sacola lateral; checkout em 3 etapas com cupons reais, ViaCEP, máscaras brasileiras, captura opcional de localização GPS (com aviso LGPD), comprovante `<Receipt />` e envio estruturado para WhatsApp;
- **Módulo QR Codes da Loja (`/admin/qrcodes` e `/q/:shortCode`):** 10 tipos integrados aos dados reais (incluindo PIX EMVCo BR Code com CRC16-CCITT e vCard 3.0), 13 modelos prontos, personalização visual completa, validador WCAG, exportação PNG/SVG/WebP/PDF A4, QR dinâmico com contagem de leituras, deep-links na vitrine e RLS granular para 5 papéis;
- **PWA Profissional & Web Push VAPID:** instalável em Android, iOS, Windows e macOS, página offline branded (`/offline.html`), Service Worker customizado com isolamento de cache Multi-Tenant, manifest dinâmico por loja, atualização controlada (`UpdateAvailable`) e Web Push para lojistas e clientes (aba **App & Push** e opt-in no rastreio);
- **Painel Administrativo Mobile-First:** Dashboard Executivo com Recharts e cards 3D Spotlight, Kanban de pedidos com `AdminOrderToast` + som Web Audio API e bloco **`OrderDeliveryBlock`** (endereço estruturado, copiar com feedback, Google Maps, Waze, WhatsApp pronto para o entregador, ligação `tel:` e mapa embutido recolhível no mobile — também acessível em `/admin/tracking`), produtos com `ProductVariationsEditor`, categorias, cupons, banners, fidelidade, avaliações, financeiro, rastreio multi-tenant e modo Claro/Escuro;
- **Painel Super Admin (`/super-admin/*`):** dashboard global, gestão/ciclo de vida de lojas, usuários/papéis, planos, configurações globais e logs imutáveis de auditoria;
- **11 Suítes de Testes Automatizados:** `test:health`, `test:db`, `test:schema`, `test:auth`, `test:tenant`, `test:onboarding`, `test:branding`, `test:builder`, `test:super-admin`, `test:pwa` e `test:qrcodes`.

### Parciais
- **Persistência comercial em nuvem:** núcleo Multi-Tenant, Auth, Branding, Domínios, Builder, Super Admin, Web Push e QR Codes já persistem no PostgreSQL/Supabase com RLS, enquanto produtos, categorias, pedidos, cupons, avaliações e fidelidade ainda usam `localStorage` (`store.tsx`);
- **Resgate de pontos no checkout:** acúmulo de pontos e gestão manual funcionam, porém o resgate como desconto na tela de checkout ainda não está conectado à vitrine ativa;
- **Planos e cobrança (`AdminPlan`):** gestão de status de plano existe no Super Admin, mas `views/AdminPlan.tsx` ainda exibe dados informativos sem checkout de assinatura recorrente;
- **Analytics/Pixel (`AdminSettings`):** campos são salvos, mas ainda não injetam scripts na vitrine.

### Ainda não existem
- Migração das tabelas comerciais (`categories`, `products`, `orders`, `coupons`, `reviews`, `loyalty`) para PostgreSQL + Supabase Realtime entre dispositivos;
- Pagamento online integrado (gateway Pix dinâmico/cartão + cobrança recorrente de planos SaaS);
- Recursos de IA com Gemini API;
- Agendamento de pedidos e impressão dedicada de comanda na tela de Kanban.

---

## 12. Problemas conhecidos e limitações

1. **Persistência híbrida (`PostgreSQL` + `localStorage`):** pedidos, produtos, categorias, cupons, avaliações e fidelidade ainda operam em `localStorage`, limitando a sincronização de pedidos em tempo real a abas do mesmo navegador até a migração das tabelas comerciais para PostgreSQL/Realtime. Uploads de produto em `AdminProducts` ainda usam base64 no `localStorage` (enquanto logos, favicons e assets do Builder já usam Supabase Storage `store-assets`).
2. **Árvore paralela legada preservada (`src/pages/*`, `src/store.tsx`, `src/App.tsx`):** mantida no repositório por segurança histórica (inativa em runtime), gerando peso extra até autorização formal para remoção.
3. **Tailwind CSS via Play CDN (`index.html`):** a estilização principal ainda depende do script CDN e regras `.dark !important` em `index.html`, em vez de CSS estático compilado pelo `@tailwindcss/vite`.
4. **Vitrine clássica (`views/Storefront.tsx`):** mantém pequenos pontos pendentes em relação ao motor principal `BuilderRenderer.tsx` (ex.: `isHoursModalOpen` sem modal renderizado e links estáticos no `StoreFooter`).
5. **Dependências ainda sem uso ativo:** `@google/genai` (aguardando recursos de IA) e `@tanstack/react-query` (usado apenas na árvore inativa).

---

## 13. Roadmap e ideias futuras

### Prioridade Alta (P0 — Produção Comercial Completa)
1. **Migrar domínio comercial para PostgreSQL + Supabase Realtime:** criar migrations Multi-Tenant com RLS para `categories`, `products` (com upload de fotos no bucket `store-assets`), `orders`, `coupons`, `reviews` e `customer_points`, ativando notificações reais entre dispositivos (Realtime + Web Push).
2. **Integrar cobrança recorrente e pagamento online:** conectar gateway de pagamento (Stripe/Asaas/Mercado Pago) para ativação automática de planos SaaS (`AdminPlan`) e pagamento online nas lojas.
3. **Remover árvore legada inativa (`src/pages/*`, `src/store.tsx`, `src/App.tsx`)** após confirmação final do proprietário.

### Prioridade Média (P1 — Performance e UX)
4. **Migrar Tailwind Play CDN para build estático (`@tailwindcss/vite`)**, removendo regras `.dark !important` e reduzindo tempo de primeiro carregamento.
5. **Integrar resgate de pontos de fidelidade no checkout 3 etapas** e impressão direta de comanda (`Receipt.tsx`) no Kanban (`AdminOrders`).
6. **Injeção segura e opt-in de Google Analytics / Meta Pixel** (respeitando consentimento LGPD).

### Prioridade Baixa (P2 — Diferenciação)
7. **Recursos de IA com Gemini API (`@google/genai` server-side):** geração de descrições de produtos, sugestões de textos/banners no Visual Store Builder e assistente de catálogo para lojistas.
8. **Agendamento de entregas/retiradas** e relatórios avançados exportáveis em CSV/PDF.

---

## 14. Convenções de código

- **Linguagem:** TypeScript estrito (`.ts` / `.tsx`), componentes funcionais e hooks.
- **Roteamento e Performance:** `BrowserRouter` com URLs limpas e code splitting via `React.lazy` + `Suspense` em `App.tsx`, além de `manualChunks` em `vite.config.ts`.
- **Nomenclatura:** componentes/telas em `PascalCase` (`AdminQRCodes.tsx`, `SuperAdminStores.tsx`, `QrEditorStudio.tsx`); funções/hooks em `camelCase`; constantes/mapas em `UPPER_SNAKE_CASE`. Código em inglês; interface e documentação em português do Brasil.
- **Imports:** imports relativos na raiz (`./store`, `../components/...`) e em módulos importados pelo backend Node/Vercel (`src/builder/templates.ts` e `elementCatalog.ts` usam caminhos relativos para compatibilidade ESM serverless); aliases `@/*`, `@shared/*`, `@validation/*`, `@rules/*` e `@server/*` no restante.
- **UI Mobile-First:** reutilizar primitivos de `components/admin/AdminUI.tsx` e `components/ui/ResponsiveModal.tsx` (sem `window.alert`/`window.confirm`).
- **Tematização de vitrines:** em `BuilderRenderer.tsx`, `BuilderElementRenderer.tsx` e `OrderTracking.tsx`, **nunca** usar cores/fontes fixas claras (`bg-white`, `text-slate-*`) sem derivar de `builderDoc.tokens` e da detecção de luminância `isHexDark`.

---

## 15. Como rodar, testar e fazer deploy

### Pré-requisitos
- **Node.js 22+** e **npm**.

### Comandos disponíveis (`package.json`)
| Comando | Script executado | Descrição |
|---|---|---|
| `npm install` | — | Instala todas as dependências |
| `npm run dev` | `tsx server.ts` | Sobe servidor full-stack Express + Vite na porta `3000` |
| `npm run dev:web` / `dev:api` | Vite / Express isolados | Sobe apenas frontend ou apenas API |
| `npm run build` | `vite build` | Compila produção + Service Worker PWA em `dist/` |
| `npm run start` | `node server.ts` | Sobe servidor Express servindo `dist/` + API |
| `npm run lint` / `typecheck` | `tsc --noEmit` | Verifica tipos TypeScript em todo o repositório |
| `npm run test:health` | `server/scripts/testHealth.ts` | Valida `/health`, `/api/health`, CORS, 404, 413 e env |
| `npm run test:db` | `server/scripts/testDatabaseIntegration.ts` | Valida pool PostgreSQL, guarda `service_role`, migrations e `/api/health/db` |
| `npm run test:schema` | `server/scripts/testDatabaseSchema.ts` | Valida migrations SQL, rollbacks, RLS e validadores |
| `npm run test:auth` | `server/scripts/testAuthAndRbac.ts` | Valida 6 cenários de autenticação Supabase Auth e RBAC + RLS |
| `npm run test:tenant` | `server/scripts/testMultiTenantIsolation.ts` | Valida 6 cenários de isolamento Multi-Tenant (API + anti-spoofing + SQL RLS) |
| `npm run test:onboarding` | `server/scripts/testStoreOnboarding.ts` | Valida autocadastro atômico, cadastro manual + convite SHA-256 e anti-duplicidade |
| `npm run test:branding` | `server/scripts/testBrandingAndDomains.ts` | Valida identidade visual, Storage RLS (sem SVG), domínios e verificação DNS |
| `npm run test:builder` | `server/scripts/testVisualBuilder.ts` | Valida catálogo de 38 elementos, todos os **14 templates multi-nicho** (incluindo `kim-sushi-izakaya`), sanitização anti-XSS, rascunho/publicação, versões, RBAC e assets |
| `npm run test:super-admin` | `server/scripts/testSuperAdmin.ts` | Valida proteção exclusiva `platform_owner`, CRUD/ciclo de vida, usuários, configurações e auditoria imutável |
| `npm run test:pwa` | `server/scripts/testPwaAndPush.ts` | Valida manifest dinâmico, isolamento de cache PWA, RLS de Web Push, proteção anti-SSRF e rotas push |
| `npm run test:qrcodes` | `server/scripts/testQrCodes.ts` | Valida 10 tipos de QR Code (PIX BR Code CRC16, vCard, cupons, deep-links), 13 modelos, sanitização SVG, QR dinâmico `/q/:shortCode` e RLS 5 papéis |
| `npm run db:status` / `db:migrate` / `db:check` | `server/scripts/{migrate,checkDbConnection}.ts` | Inspeciona, aplica migrations transacionais (`0001`–`0014`) e testa PostgreSQL/Auth/Storage |
| `npm run clean` | `rm -rf dist server.js` | Remove artefatos de build |

*Guias complementares em `docs/{ARCHITECTURE,LOCAL_SETUP,SUPABASE_SETUP,DATABASE_SCHEMA,AUTH_AND_PERMISSIONS,MULTI_TENANT_ARCHITECTURE,STORE_ONBOARDING,BRANDING_AND_DOMAINS,SUPER_ADMIN}.md`.*

### Como testar os principais fluxos localmente
1. Execute `npm install`, configure `.env` (a partir de `.env.example`) e rode `npm run dev`; acesse `http://localhost:3000/`.
2. **Site comercial & templates:** explore `/` e clique em prévia ao vivo de qualquer um dos 14 templates (como `Kim Sushi — Izakaya Noir`) para testar PDP, sacola e checkout 3 etapas no mesmo tema.
3. **Painel admin & Super Admin:** acesse `/admin/login` (ou `/cadastrar-loja` para criar uma conta/loja). No admin, teste `/admin/editor`, `/admin/qrcodes`, `/admin/orders` (**Simular pedido**) e `/admin/settings` (aba **App & Push**).
4. **Validação completa:** execute `npm run lint`, `npm run build` e as suítes `npm run test:*`.

### Deploy
- **Vercel (Full-Stack pronto):** `vercel.json` + `api/index.ts` com `framework: "vite"`, rewrites `/api/*` e `/health*` → `/api/index`, SPA fallback para `BrowserRouter` e cabeçalhos `Cache-Control` para PWA (`sw.js`, `manifest.webmanifest`, `offline.html`).
- **Netlify:** `netlify.toml` (`npm run build` → `dist/`, redirect SPA `/* -> /index.html`).
- **AI Studio / Cloud Run:** `server.ts` na porta `3000` (`host: '0.0.0.0'`, `allowedHosts: true`).

---

## 16. Instruções para IAs que lerem este arquivo

Ao atuar neste repositório, siga rigorosamente estas diretrizes:

1. **Leia este `about.md` integralmente (e os guias em `docs/`) antes de propor ou executar alterações.**
2. **Árvore ativa vs. legada:** o app em execução começa em `index.html` → `index.tsx` → `App.tsx` (usando `store.tsx`, `types.ts`, `views/*`, `components/*`, `packages/*`, `server/*`, `api/index.ts` e as camadas ativas em `src/{sw.ts,builder,config,contexts,services,lib,assets,types}`). Nunca edite `src/pages/*` ou `src/store.tsx` esperando efeito no app ativo.
3. **Respeite a arquitetura atual:** React 19, TypeScript, Vite + `vite-plugin-pwa`, **`BrowserRouter`** (URLs limpas), `React.lazy`, `AppProvider`/`AuthProvider`/`StoreProvider`/`ThemeProvider`/`PWAProvider`, Express + PostgreSQL RLS, Mobile-First (`AdminUI` + `ResponsiveModal`) e tematização 100% guiada por `builderDoc.tokens` em todas as rotas das vitrines.
4. **Não quebre funcionalidades existentes:** preserve o isolamento Multi-Tenant (API + RLS), a segurança de cache do Service Worker (`src/sw.ts`), a compatibilidade ESM serverless na Vercel (`src/builder/*.ts` com imports relativos), o fluxo de pedidos WhatsApp, o `AdminOrderToast` e a remoção total dos ativos legados do Burger Lab.
5. **Peça confirmação antes de mudanças arquiteturais destrutivas**, como remover a árvore legada em `src/`, substituir o Tailwind CDN por build compilado ou alterar contratos de migrations já aplicadas.
6. **Segurança:** nunca exponha segredos (`SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `VAPID_PRIVATE_KEY`, `GEMINI_API_KEY`) no frontend ou em documentação; nunca importe `server/integrations/supabaseAdmin.ts` no cliente.
7. **Mantenha este arquivo sempre atualizado (regra permanente):** toda alteração em telas, rotas, componentes, integrações, banco de dados ou funcionalidades deve atualizar o `about.md` e registrar uma entrada na seção **17. Histórico de alterações (Changelog)** preservando o histórico anterior.

---

## 17. Histórico de alterações (Changelog)

- **2026-12-09** — **Localização de Entrega, Mapa Embutido, Rotas Google Maps/Waze, Despacho para Entregador via WhatsApp e GPS Opcional no Checkout (sem chaves de API):** adicionada interface `OrderDeliveryLocation` (`{ lat, lng, accuracy? }`) em `Order` e `CheckoutData` (`packages/shared-types/domain.ts`), validadores `isValidDeliveryLocation` / `sanitizeDeliveryLocation` em `packages/validation/index.ts` (com sanitização em `store.tsx` mantendo total retrocompatibilidade com pedidos antigos no `localStorage`) e utilitários puros em `packages/business-rules/deliveryLocation.ts` (`formatDeliveryAddress`, `formatDeliveryAddressParts`, `buildMapsSearchUrl`, `buildMapsEmbedUrl`, `buildWazeUrl`, `buildCustomerTelUrl`, sempre com `encodeURIComponent` e priorizando coordenadas GPS válidas). Adicionadas as funções puras `buildDeliveryDriverMessage` e `buildDeliveryDriverWhatsAppUrl` em `packages/business-rules/whatsappOrder.ts` reutilizando `normalizeWhatsAppPhone` para montar ficha pronta para o entregador (nº do pedido, cliente, telefone, endereço completo, pagamento, troco, total a cobrar em dinheiro e link Google Maps). Implementada captura opcional de localização atual (`navigator.geolocation.getCurrentPosition`, com tratamento gracioso de permissão negada/timeout/indisponibilidade e aviso curto LGPD) na etapa de entrega de `components/builder/BuilderRenderer.tsx` (100% temático para templates claros e escuros) e `views/Storefront.tsx`. Criado o componente reutilizável `components/admin/OrderDeliveryBlock.tsx` (exibido exclusivamente quando `order.method === 'delivery'`, com suporte a modo claro/escuro, alvos `>= 44px`, cópia de endereço com feedback inline, botões Google Maps, Waze, WhatsApp do entregador, ligação `tel:` e prévia de mapa embutido `output=embed` recolhida por padrão no mobile com fallback elegante), integrado ao modal de detalhes de `views/AdminOrders.tsx` (enriquecendo também `handleSimulateOrder`) e ao modal de localização por pedido em `views/AdminTracking.tsx` — Arquivos afetados: `packages/shared-types/domain.ts`, `packages/validation/index.ts`, `packages/business-rules/{deliveryLocation,whatsappOrder,index}.ts`, `store.tsx`, `components/builder/BuilderRenderer.tsx`, `views/Storefront.tsx`, `components/admin/OrderDeliveryBlock.tsx`, `views/{AdminOrders,AdminTracking}.tsx`, `about.md`.

- **2026-12-09** — **Atualização integral e consolidação das Seções 1 a 16 do `about.md`:** revisada e sincronizada toda a documentação central do repositório para refletir com fidelidade o estado atual do ZapStore SaaS (remoção definitiva das referências legadas ao Burger Lab e `HashRouter`, inclusão dos 14 templates multi-nicho e unificação global de tema, módulo **QR Codes da Loja**, camada **PWA + Web Push VAPID**, **Redesign Global Mobile-First**, todas as 36 telas ativas, rotas completas com `/q/:shortCode` e `/loja/:slug/pedido/:id`, componentes reutilizáveis, 14 migrations PostgreSQL `0001`–`0014`, variáveis `.env.example`, deploy full-stack Vercel e as 11 suítes `npm run test:*`), preservando integralmente todo o histórico de alterações — Arquivos afetados: `about.md`.

- **2026-12-09** — **Unificação Global de Identidade Visual (Cores, Superfícies, Tipografia e Raios) em Todas as Rotas de Todos os 14 Templates (PDP, Sacola, Checkout, Páginas Secundárias e Rastreio):** eliminadas todas as superfícies e fontes fixas em tema claro (`bg-white`, `bg-[#F8FAFC]`, `text-slate-*`, `border-slate-*`) que quebravam templates escuros (como `kim-sushi-izakaya` e `noir-premium`) e despadronizavam tipografia/cores nos demais modelos. Em `components/builder/BuilderRenderer.tsx` foi adicionada detecção automática de luminância (`isHexDark`) e propagação integral de `builderDoc.tokens.{colors,typography,buttons,layout}` para o Toast de sacola, Página Completa do Produto (galeria, variações, quantidade, botões, selo PIX, descrição, produtos similares e barra fixa mobile), Drawer lateral da sacola e Checkout completo em 3 etapas estilo Shopify (cabeçalho, etapas 1–3, inputs, métodos de entrega/pagamento, cupom, resumo e confirmação). Em `src/builder/templates.ts` (`buildStandardSystemPages`), todas as páginas secundárias (`produtos`/`Cardápio`, `categorias`, `sobre`, `contato`, `politicas`) passaram a clonar fielmente o cabeçalho e o rodapé da página inicial do template ativo e propagar `cardStyle` e variantes (`izakaya`) sem saltos visuais. Em `components/builder/BuilderElementRenderer.tsx` foram removidos fundos/textos fixos claros em `renderProductCard`, cabeçalho/rodapé Shopify, filtros facetados, busca do cardápio Izakaya, `featured_product`, `product_list`, `category_showcase`, `reviews_showcase`, `newsletter_form` e `store_benefits`. Em `views/OrderTracking.tsx` a página pública de acompanhamento de pedido (`/loja/:slug/pedido/:id`) passou a herdar os tokens publicados do Visual Store Builder (cores, superfícies, bordas, raios e fontes Google) com carregamento dinâmico de tipografia — Arquivos afetados: `components/builder/{BuilderRenderer,BuilderElementRenderer}.tsx`, `src/builder/templates.ts`, `views/OrderTracking.tsx`, `about.md`.

- **2026-12-09** — **Novo Template "Kim Sushi — Izakaya Noir" (Culinária Japonesa Dark Luxury + Checkout Estilo Shopify) e Suporte à Fonte `Jost`:** adicionado o 14º template oficial do Visual Store Builder (`kim-sushi-izakaya`) inspirado na estética de alta gastronomia japonesa dark com tipografia leve `Jost` (`300;400;500;600`), paleta fiel (`#0A0A0A` fundo obsidiana, `#121212` cards, `#F2F2F2` texto principal, `#9B9B9B` texto secundário, `#B8461A` brilho quente terracota e botões pílula contornados), padrão tradicional japonês de ondas Seigaiha e brasão SVG adaptável (preservando a logo real do lojista quando configurada). Adicionada a fonte segura `Jost` em `AllowedStoreFont` (`packages/shared-types/saas.ts`), `ALLOWED_STORE_FONTS` (`packages/validation/index.ts`), `GOOGLE_FONT_STYLESHEETS` (`src/lib/applyStoreBranding.ts`), `index.html`, `src/builder/elementCatalog.ts` (paleta **Izakaya Noir** + par tipográfico **Jost Editorial Light**) e migration SQL `supabase/migrations/0014_add_jost_font.sql`. Estendidos `BuilderLayoutTokens` (`packages/shared-types/builder.ts`) e `packages/validation/builder.ts` com `headerVariant/footerVariant: 'izakaya'` e pesos leves `300`/`400`. Implementados em `components/builder/BuilderElementRenderer.tsx` o cabeçalho Izakaya sticky com navegação limpa e botão de sacola/pedido, Hero cinematográfico com padrão Seigaiha + brilho terracota + 3 diferenciais, Cardápio centralizado com fios laterais (`NOSSO CARDÁPIO`), abas de categoria em pílula e grade 5 colunas de cards `#121212` com adição rápida, faixa de benefícios sobre ondas Seigaiha, banner editorial com macro de sushi e rodapé 4 colunas + faixa legal Seigaiha. Aprimorado o contraste da sacola lateral e mantida a Página de Produto (PDP) + Checkout completo em 3 etapas estilo Shopify (`components/builder/BuilderRenderer.tsx`). Geradas 6 fotografias de estúdio dark em `src/assets/images/{hero_sushi_platter,banner_sushi_roll,sushi_salmon_nigiri,sushi_hossomaki_set,sushi_hot_roll,sushi_temaki_cone}_*.jpg`, criado catálogo demonstrativo japonês completo (7 categorias e 15 pratos com adicionais) em `src/builder/templateCatalogs.ts`, registrado o template em `src/builder/templates.ts`, integrada miniatura fiel e filtro **Sushi & Japonesa** em `components/builder/TemplatesStoreModal.tsx` e `views/LandingPage.tsx`, e atualizada a suíte automatizada `server/scripts/testVisualBuilder.ts` — Arquivos afetados: `packages/shared-types/{saas,builder}.ts`, `packages/validation/{index,builder}.ts`, `src/lib/applyStoreBranding.ts`, `index.html`, `supabase/migrations/0014_add_jost_font.sql`, `src/builder/{elementCatalog,templateCatalogs,templates}.ts`, `src/assets/images/*sushi*.jpg`, `components/builder/{BuilderElementRenderer,BuilderRenderer,TemplatesStoreModal}.tsx`, `views/LandingPage.tsx`, `server/scripts/testVisualBuilder.ts`, `about.md`.

- **2026-12-07** — **Módulo "QR Codes da Loja" (`/admin/qrcodes`), Estúdio Visual Completo, 10 Tipos Integrados, 13 Modelos Prontos, QR Dinâmico (`/q/:shortCode`) e RLS 5 Papéis:** adicionadas dependências `qrcode`, `@types/qrcode` e `jspdf` em `package.json`; criados contratos tipados em `packages/shared-types/qrcode.ts` (exportados em `packages/shared-types/index.ts`), motor de construção/validação em `src/lib/qrcodes/qrContentBuilders.ts` (resolução automática de domínio próprio > subdomínio > `/loja/:slug`, 10 tipos reais integrados à loja: Site, Produto com ações abrir/carrinho/WhatsApp, Categoria, PIX padrão EMVCo BR Code com CRC16-CCITT e validação CPF/CNPJ/e-mail/telefone/EVP sem armazenar cartão, Instagram, WhatsApp com DDI 55, Cupom bloqueando expirados/inativos, Rastreio sem expor dados pessoais, Avaliação e Contato vCard 3.0; validador de contraste WCAG, densidade, margem segura e sanitizador anti-XSS de SVG), motor de renderização e exportação em `src/lib/qrcodes/qrRenderer.ts` (11 estilos de corpo, 6 molduras e 6 miolos de cantos, gradientes lineares/radiais, logo central com ECC `H` automático, 8 estilos de borda, legenda CTA e exportação em PNG, SVG, PDF A4 e WebP com cópia e compartilhamento) e 13 templates prontos hidratados com os dados reais da loja em `src/lib/qrcodes/qrTemplates.ts`. Implementados a migration SQL `supabase/migrations/0013_store_qr_codes.sql` (+ rollback `0013_*.down.sql`) com `FORCE ROW LEVEL SECURITY`, `REVOKE ALL FROM anon`, imutabilidade de `store_id` e políticas granulares para os 5 papéis (`store_owner`, `store_admin`, `manager` sem exclusão, `attendant` somente leitura/download e `cashier` restrito a `pix`, `product` e `tracking`), serviço backend `server/services/qrCodeService.ts`, rotas protegidas `/api/stores/:storeId/qrcodes/*` (`server/modules/stores/stores.routes.ts`), endpoint público `/api/public/qrcodes/:shortCode` (`server/modules/qrcodes/publicQr.routes.ts`, montado em `server/app.ts`) com contagem de leituras e proteção contra URLs inseguras, e serviço frontend `src/services/qrcodes/qrCodeService.ts` (API Supabase com fallback local multi-tenant). Criados a interface completa em `components/qrcodes/{QrSvgPreview,QrTestModal,QrEditorStudio}.tsx`, `views/AdminQRCodes.tsx` e `views/DynamicQrRedirect.tsx` (`/q/:shortCode`), integrados na `AdminSidebar.tsx`, em `App.tsx` e com suporte a deep-links de QR Code (`?produto=`, `?acao=add-to-cart`, `?categoria=`, `?cupom=`, `?secao=`) na vitrine `views/Storefront.tsx`, além da suíte automatizada `npm run test:qrcodes` (`server/scripts/testQrCodes.ts`) — Arquivos afetados: `package.json`, `packages/shared-types/{qrcode,index}.ts`, `src/lib/qrcodes/{qrContentBuilders,qrRenderer,qrTemplates}.ts`, `src/services/qrcodes/qrCodeService.ts`, `supabase/migrations/0013_store_qr_codes.sql`, `supabase/rollbacks/0013_store_qr_codes.down.sql`, `server/services/qrCodeService.ts`, `server/modules/qrcodes/publicQr.routes.ts`, `server/modules/stores/stores.routes.ts`, `server/app.ts`, `components/qrcodes/{QrSvgPreview,QrTestModal,QrEditorStudio}.tsx`, `views/{AdminQRCodes,DynamicQrRedirect,Storefront}.tsx`, `components/admin/AdminSidebar.tsx`, `App.tsx`, `server/scripts/testQrCodes.ts`, `about.md`.

- **2026-12-07** — **Transformação completa do ZapStore SaaS em Progressive Web App (PWA) + Web Push (VAPID) + Isolamento de Cache Multi-Tenant + Code Splitting:** integrada camada PWA nativa sobre a arquitetura existente (Vite + React + Express + Supabase Multi-Tenant) sem duplicar o app nem remover funcionalidades. Adicionados `vite-plugin-pwa` (`strategies: 'injectManifest'`, `registerType: 'prompt'`), `workbox-*` e `web-push` em `package.json`; gerados ícones reais em `public/` (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png` com safe-zone, `apple-touch-icon.png` 180×180, `favicon-32x32.png`, `icon.svg`) e página branded `public/offline.html`; configurado `vite.config.ts` com manifest completo e `manualChunks` (`react-vendor`, `charts-vendor`, `motion-vendor`, `dnd-vendor`, `supabase-vendor`), `tsconfig.json` (`vite-plugin-pwa/client`), `index.html` (`viewport-fit=cover`, safe-areas iOS, `@media (display-mode: standalone)`) e cabeçalhos `Cache-Control` no `vercel.json`. Implementado Service Worker customizado em `src/sw.ts` com precache versionado, bloqueio absoluto de cache para APIs privadas/autenticadas/mutações, `NetworkFirst` de TTL curto apenas para leitura pública da vitrine, `CacheFirst` para fontes/imagens, fallback `/offline.html`, limpeza de cache por mensagem (`CLEAR_PRIVATE_CACHES` no logout em `AuthContext.tsx` e `CLEAR_TENANT_CACHE` na troca de loja em `StoreContext.tsx`) e handlers `push` + `notificationclick` com deep-linking. Criados utilitários e estado PWA (`src/lib/pwa/{pwaDetection,serviceWorkerBridge,offlineQueue}.ts`, `src/contexts/PWAContext.tsx`, `src/services/pwa/pushService.ts`) e os 7 componentes reutilizáveis (`components/pwa/{InstallAppButton,InstallAppBanner,InstallAppModal,OfflineIndicator,ConnectionStatus,UpdateAvailable,PushNotificationPermission}.tsx`) integrados em `App.tsx` (incluindo `React.lazy` + `Suspense` para divisão de bundles por rota), `AdminSettings.tsx` (nova aba **App & Push**), `SuperAdminLayout.tsx`, `PublicSiteLayout.tsx`, `TenantStorefront.tsx` e `OrderTracking.tsx` (opt-in de push para atualizações do pedido). Implementada infraestrutura backend real de Web Push VAPID (`server/config/env.ts`, `.env.example`, `server/services/pushNotificationService.ts` com validação anti-SSRF e desativação automática de inscrições 404/410, `server/modules/push/push.routes.ts`, rotas protegidas `/api/stores/:storeId/push/*`, rotas públicas de cliente `/api/public/stores/:slug/push/customer-{subscribe,unsubscribe}`, manifest dinâmico por tenant `GET /api/public/stores/manifest` sincronizado por `src/lib/applyStoreBranding.ts`), migration SQL `supabase/migrations/0012_pwa_push_notifications.sql` + rollback `0012_*.down.sql` com RLS estrita (`FORCE ROW LEVEL SECURITY` e `REVOKE ALL FROM anon`) e suíte automatizada `npm run test:pwa` (`server/scripts/testPwaAndPush.ts`) — Arquivos afetados: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `vercel.json`, `.env.example`, `public/{pwa-192x192,pwa-512x512,pwa-maskable-512x512,apple-touch-icon,favicon-32x32}.png`, `public/{icon.svg,offline.html}`, `src/sw.ts`, `src/lib/pwa/*`, `src/contexts/{PWAContext,AuthContext,StoreContext}.tsx`, `src/services/pwa/pushService.ts`, `src/lib/applyStoreBranding.ts`, `components/pwa/*`, `components/super-admin/SuperAdminLayout.tsx`, `components/public/PublicSiteLayout.tsx`, `App.tsx`, `views/{AdminSettings,OrderTracking,TenantStorefront}.tsx`, `supabase/migrations/0012_pwa_push_notifications.sql`, `supabase/rollbacks/0012_pwa_push_notifications.down.sql`, `server/config/env.ts`, `server/services/pushNotificationService.ts`, `server/modules/push/push.routes.ts`, `server/modules/{stores/stores.routes,publicStores/publicStores.routes}.ts`, `server/app.ts`, `server/scripts/testPwaAndPush.ts`, `about.md`.

- **2026-12-07** — **Remoção do bloco "Dashboard de Vendas Reais por Categoria" do Dashboard Administrativo:** removido o painel de cards por categoria (e suas constantes/ícones não utilizados) em `views/AdminDashboard.tsx`, mantendo o filtro por categoria disponível diretamente no seletor dos gráficos e o restante dos indicadores, gráficos e tabela de consumo por cliente intactos — Arquivos afetados: `views/AdminDashboard.tsx`, `about.md`.

- **2026-12-07** — **Redesign Global Mobile-First, Responsividade Total e UX Profissional (Admin, Super Admin, Editor Visual, Onboarding/Auth, Vitrine Pública e Site Comercial):** reestruturada integralmente a camada visual e responsiva de todo o ZapStore SaaS sem remoção de funcionalidades, preservando RBAC, isolamento Multi-Tenant e a paleta azul royal/slate. No Design System global (`index.html`, `components/admin/AdminUI.tsx`) foram formalizados os breakpoints `xs: 375px`, `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px` e `2xl: 1536px`, tokens fluidos (`--zs-page-px`, `--zs-page-py`, `--zs-gap`, `--zs-touch-min: 44px`), escala tipográfica fluida com `clamp()` (`.zs-title-page`, `.zs-title-section`, `.zs-kpi-value`), suporte a `env(safe-area-inset-*)` (`.pb-safe`), alvos de toque mínimos (`>= 44px` em mobile), inputs `text-base sm:text-sm` anti-zoom no iOS, `overflow-x: clip`, `:focus-visible` e `prefers-reduced-motion`; criado o componente adaptativo `components/ui/ResponsiveModal.tsx` (bottom-sheet/tela cheia no mobile e modal centralizado no desktop com fechamento por `Escape` e trava de scroll). Reformuladas as navegações administrativas e Super Admin (`components/admin/AdminSidebar.tsx`, `App.tsx`, `components/super-admin/SuperAdminLayout.tsx`) com drawer deslizante mobile, cabeçalho compacto, barra de navegação inferior fixa no mobile (`Início`, `Pedidos`, `Produtos`, `Editor`, `Menu`) e recolhimento de sidebar em tablet/desktop. Adaptadas todas as telas administrativas (`views/Admin{Dashboard,Orders,Products,Categories,Coupons,Finance,Loyalty,Reviews,Tracking,Gallery,Plan,Settings,Team,Branding}.tsx`) com cards empilháveis no mobile em substituição a tabelas estouradas, barras de busca/filtro fluidas e modais responsivos; adaptadas todas as telas do Super Admin (`views/super-admin/SuperAdmin{Dashboard,Stores,StoreDetail,Users,Plans,Settings,AuditLogs}.tsx`) e telas de autenticação/onboarding (`views/{Login,StoreSignup,ResetPassword,ActivateStoreInvite}.tsx`, `components/onboarding/StoreOnboardingForm.tsx`). Reformulado o Editor Visual (`views/VisualEditor.tsx`, `components/builder/{BuilderTopBar,BuilderLeftPanel,BuilderInspectorPanel,TemplatesStoreModal,BuilderVersionHistoryModal}.tsx`) com abas/gavetas deslizantes em mobile e tablet, acesso completo ao canvas e inspetor sem mouse e controle touch-friendly. Otimizadas todas as páginas públicas (`views/{Storefront,OrderTracking,LandingPage,SupportCenter,LegalTerms,LegalPrivacy}.tsx`, `components/{StoreHeader,StoreFooter}.tsx`, `components/builder/BuilderRenderer.tsx`, `components/public/PublicSiteLayout.tsx`) com lazy loading em catálogos, barra fixa inferior de compra na PDP mobile, drawer de carrinho/checkout 320px-safe com máscaras brasileiras, cabeçalhos truncáveis em telas estreitas e modal de prévia de templates adaptativo — Arquivos afetados: `index.html`, `App.tsx`, `components/ui/ResponsiveModal.tsx`, `components/admin/{AdminUI,AdminSidebar}.tsx`, `components/super-admin/SuperAdminLayout.tsx`, `components/onboarding/StoreOnboardingForm.tsx`, `components/builder/{BuilderTopBar,BuilderLeftPanel,BuilderInspectorPanel,TemplatesStoreModal,BuilderVersionHistoryModal,BuilderRenderer}.tsx`, `components/{StoreHeader,StoreFooter}.tsx`, `components/public/PublicSiteLayout.tsx`, `views/Admin{Dashboard,Orders,Products,Categories,Coupons,Finance,Loyalty,Reviews,Tracking,Gallery,Plan,Settings,Team,Branding}.tsx`, `views/super-admin/SuperAdmin{Dashboard,Stores,StoreDetail,Users,Plans,Settings,AuditLogs}.tsx`, `views/{Login,StoreSignup,ResetPassword,ActivateStoreInvite,VisualEditor,Storefront,OrderTracking,LandingPage,SupportCenter,LegalTerms,LegalPrivacy}.tsx`, `about.md`.

- **2026-12-07** — **Remoção total da logo e dados legados do Burger Lab (vitrines, templates, editor visual, painel admin e cache `localStorage`):** removidos a logo legada de hambúrguer (`photo-1594212699903-ec8a3eca50f5`), capa, produtos, e-mail (`fome@burgerlab.com`) e nome `Burger Lab` dos padrões iniciais em `store.tsx`, adicionando sanitizador automático (`sanitizeStoreLogoUrl`, `isLegacyBurgerLabAssetUrl` e `sanitizeHydratedSettings`) que limpa inclusive caches antigos de `zap_settings` no navegador; isolado o carregamento de logo real do tenant sem fallback para `settings.logoUrl` local em `views/TenantStorefront.tsx`, `views/VisualEditor.tsx`, `views/AdminDashboard.tsx`, `views/OrderTracking.tsx`, `components/admin/AdminSidebar.tsx` (removendo também `brightness-0 invert` que distorcia logos reais em quadrado branco) e `server/services/storeBrandingService.ts`; zerado o vazamento de `store.logoUrl` nas prévias de nicho em `components/builder/TemplatesStoreModal.tsx`; adicionados fallbacks seguros por monograma quando `logoUrl` está vazio em `components/StoreHeader.tsx` e `components/StoreFooter.tsx`, além da limpeza dos placeholders legados em `src/contexts/TenantContext.tsx`, `views/AdminOrders.tsx` e `components/onboarding/StoreOnboardingForm.tsx` — Arquivos afetados: `store.tsx`, `views/{TenantStorefront,VisualEditor,AdminDashboard,OrderTracking,AdminOrders}.tsx`, `components/builder/TemplatesStoreModal.tsx`, `components/admin/AdminSidebar.tsx`, `components/{StoreHeader,StoreFooter}.tsx`, `components/onboarding/StoreOnboardingForm.tsx`, `src/contexts/TenantContext.tsx`, `server/services/storeBrandingService.ts`, `about.md`.

- **2026-12-07** — **Página Comercial de Vendas (`LandingPage`), Termos de Uso (`/termos`), Política de Privacidade/LGPD (`/privacidade`) e Central de Suporte (`/suporte`):** criado o layout institucional compartilhado `components/public/PublicSiteLayout.tsx` (barra superior em 3 zonas com navegação direta e CTA único + rodapé comercial e legal) e implementadas 4 páginas públicas comerciais: `views/LandingPage.tsx` (montada em `/` nos hosts da plataforma em `App.tsx`, preservando domínios próprios via `TenantStorefront mode="host"`, com prévia interativa de 6 segmentos no hero, faixa de métricas, bento assimétrico de recursos `01.`–`04.`, galeria filtrável dos 13 templates multi-nicho com prévia ao vivo em modal via `<BuilderRenderer mode="preview" />` em Desktop/Tablet/Mobile, tabela de planos `free`/`starter`/`pro`/`enterprise` com alternador Mensal/Anual 20% OFF e CTAs para `/cadastrar-loja?plano=<codigo>`, FAQ expansível e formulário comercial validado com encaminhamento para WhatsApp), `views/LegalTerms.tsx` (`/termos`), `views/LegalPrivacy.tsx` (`/privacidade`, em conformidade com a LGPD Lei nº 13.709/2018) e `views/SupportCenter.tsx` (`/suporte`, com busca/filtro de guias e abertura de chamado/solicitação DPO com formatação brasileira de telefone); adicionada prop `defaultPlanCode` em `components/onboarding/StoreOnboardingForm.tsx` conectada ao query param `?plano=` em `views/StoreSignup.tsx` + links institucionais/legais em `views/StoreSignup.tsx` e `views/Login.tsx` — Arquivos afetados: `components/public/PublicSiteLayout.tsx`, `views/{LandingPage,LegalTerms,LegalPrivacy,SupportCenter,StoreSignup,Login}.tsx`, `components/onboarding/StoreOnboardingForm.tsx`, `App.tsx`, `about.md`.
- **2026-12-07** — **Templates Multi-Nicho Completos (13 segmentos reais), Catálogos de Demonstração por Nicho e Importação de Catálogo com 1 Clique:** expandida a Loja de Templates de 9 para **13 templates distintos** (`src/builder/templates.ts`) eliminando o fallback de hamburgueria em todos os modelos e cobrindo **Tênis & Sneakers** (`sneaker-drop-pro`), **Suplementos** (`shopify-commerce-pro`), **Roupas & Moda** (`fashion-lookbook-d2c`), **Autopeças** (`autoparts-pro`), **Pet Shop** (`petshop-care`), **Pizzaria Artesanal** (`pizzaria-forno`), **Eletrônicos & Hardware** (`tech-grid`), **Beleza & Perfumaria** (`editorial-luxe`), **Relógios & Joias** (`noir-premium`), **Casa & Decoração** (`minimal-atelier`), **Eletro & Utilidades** (`vital-promo`), **Cafeteria & Empório** (`modern-studio`) e **Multi-Nicho Padrão** (`default-zapstore`); gerados 6 banners fotográficos de estúdio em `src/assets/images/hero_*.jpg` e criado o módulo `src/builder/templateCatalogs.ts` com categorias, produtos com variações/cores/tamanhos/sabores e avaliações dedicadas para cada template; adicionadas props `productsOverride`, `categoriesOverride` e `reviewsOverride` em `components/builder/BuilderRenderer.tsx` e método `replaceCatalogFromTemplate` em `store.tsx`; reformulado `components/builder/TemplatesStoreModal.tsx` com filtros por nicho, miniaturas com imagens e produtos reais do segmento, alternador `Catálogo do Nicho` / `Meus Produtos` na prévia ao vivo e opção de importar também o catálogo de exemplo do nicho ao aplicar o template em `views/VisualEditor.tsx`; atualizada a suíte automatizada `server/scripts/testVisualBuilder.ts` — Arquivos afetados: `packages/shared-types/builder.ts`, `src/assets/images/hero_*.jpg`, `src/builder/{templateCatalogs,templates}.ts`, `components/builder/{BuilderRenderer,TemplatesStoreModal}.tsx`, `store.tsx`, `views/VisualEditor.tsx`, `server/scripts/testVisualBuilder.ts`, `about.md`.
- **2026-12-06** — **Alinhamento do Dashboard Executivo à paleta oficial do Design System ZapStore (azul/índigo):** removidos todos os tons verde esmeralda/teal do dashboard executivo em `views/AdminDashboard.tsx` e das classes `.executive-surface`, `.executive-surface-interactive` e `.card-borda-conica` em `index.html`, substituindo botões, bordas, efeitos spotlight, badges, barras de progresso e séries de gráficos (`AreaChart`, `BarChart`, `PieChart`) pela paleta azul royal (`blue-700`/`blue-600`/`blue-500`) e índigo padrão do painel administrativo (em modo claro e escuro) — Arquivos afetados: `index.html`, `views/AdminDashboard.tsx`, `about.md`.
- **2026-12-06** — **Novo Dashboard Administrativo Executivo com Recharts, 3D Spotlight e Drill-down por Categoria/Cliente:** adicionada dependência `recharts`, criado utilitário GPU-composited `src/lib/tilt3d.ts` (`attachTilt3D` com respeito a `prefers-reduced-motion` e `(pointer: fine)`), adicionadas classes `.executive-surface`, `.executive-surface-interactive` e `.card-borda-conica` compatíveis com Light e Dark Mode em `index.html` e reformulado `views/AdminDashboard.tsx` com banner da loja + filtro individual por cliente, 4 cards `SpotlightCard` com `AnimatedCounter` (Faturamento Real, Pedidos em Andamento, Recebimentos Confirmados, Taxa de Conclusão Real), faixa operacional de 6 KPIs + atalhos rápidos, cards interativos de vendas reais por categoria, gráfico de área (`AreaChart` 7d/30d/3m com legenda alternável), gráfico de barras dos últimos 7 dias (`BarChart` com destaque do dia pico), top 6 produtos por receita, donut de vendas por forma de pagamento (`PieChart`) e tabela de consumo real por cliente / histórico itemizado de pedidos — Arquivos afetados: `package.json`, `src/lib/tilt3d.ts`, `index.html`, `views/AdminDashboard.tsx`, `about.md`.
- **2026-12-06** — **Tratamento gracioso de falhas de conexão/autenticação PostgreSQL (`503 SERVICE_UNAVAILABLE`) e resiliência na vitrine `/loja/:slug`:** adicionado listener de erro em conexões ociosas do pool em `server/db/postgres.ts` e classificador de erros de conexão/autenticação PostgreSQL (`28P01`, `28000`, `08*`, `57P*`, `ECONNREFUSED`, timeouts) em `server/middleware/errorHandler.ts` para responder `503 SERVICE_UNAVAILABLE` com log estruturado `warn` (sem stack trace 500 não tratado nem exposição de segredos); atualizado `views/TenantStorefront.tsx` para diferenciar erro de serviço indisponível (botão "Tentar novamente" em produção e fallback local seguro para preview em desenvolvimento) de loja inexistente — Arquivos afetados: `server/db/postgres.ts`, `server/middleware/errorHandler.ts`, `views/TenantStorefront.tsx`, `about.md`.
- **2026-12-06** — **Scrollbar dinâmica por loja (+ controle no Editor Visual), Página Completa de Produto com Zoom na Imagem e Máscaras/Validação no Checkout:** convertida a scrollbar global em `index.html` para CSS variables (`--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track`) com padrão azul ZapStore no painel admin/login e sincronização automática com a cor primária da loja nas vitrines públicas (`src/lib/applyStoreBranding.ts`, `components/builder/BuilderRenderer.tsx`, `views/Storefront.tsx`, `views/OrderTracking.tsx`), além de opção opcional `colors.scrollbarColor` no Editor Visual (`packages/shared-types/builder.ts`, `packages/validation/builder.ts`, `components/builder/BuilderLeftPanel.tsx`) com botão para voltar à cor primária; substituído o modal popup de produto em `components/builder/BuilderRenderer.tsx` por uma **Página Completa de Produto** integrada ao cabeçalho e rodapé da loja (com breadcrumb, rolagem automática ao topo, zoom lupa ao passar o mouse e lightbox fullscreen com controle de zoom de `100%` a `300%` e navegação de galeria, também aplicado em `views/Storefront.tsx`); adicionados formatadores e validadores brasileiros puros (`formatBrPhoneInput`, `isValidBrPhone`, `formatBrCepInput`, `isValidBrCep`, `formatBrStateInput`, `isValidBrState`, `formatAddressNumberInput`, `onlyDigits`) em `packages/business-rules/whatsappOrder.ts` e integrados aos checkouts de `BuilderRenderer.tsx` e `Storefront.tsx` com formatação automática, contadores visíveis de dígitos (`X/11 dígitos`, `X/8 dígitos`, `X/2 letras`), bloqueio de dados inválidos/repetidos e preenchimento automático de endereço via ViaCEP — Arquivos afetados: `index.html`, `packages/shared-types/builder.ts`, `packages/validation/builder.ts`, `packages/business-rules/whatsappOrder.ts`, `src/lib/applyStoreBranding.ts`, `components/builder/{BuilderLeftPanel,BuilderRenderer}.tsx`, `views/{Storefront,OrderTracking}.tsx`, `about.md`.
- **2026-12-06** — **Modelo padronizado de mensagem WhatsApp + Página completa de Status do Pedido (`/loja/:slug/pedido/:id`):** criado o formatador compartilhado `packages/business-rules/whatsappOrder.ts` (`buildWhatsAppOrderMessage`, `buildWhatsAppSendUrl`, `buildOrderTrackingPath`, `buildOrderTrackingUrl`, `normalizeWhatsAppPhone`) gerando a mensagem estruturada por blocos (`Cliente`, `Entrega/Retirada`, `Item/Itens` com variações e subtotal, `Pagamento`, `Total` e link `Acompanhe o pedido: .../loja/:slug/pedido/:id`); estendido `Order` em `packages/shared-types/domain.ts` com `deliveryDetails`, `storeSlug`, `storeName`, `storeWhatsapp`, `storeLogoUrl`, `storePrimaryColor`, `couponCode` e `changeFor`; integrados os checkouts de `components/builder/BuilderRenderer.tsx` (incluindo botão **Acompanhar status do pedido** na confirmação) e `views/Storefront.tsx` + propagação de `storeSlug` em `views/TenantStorefront.tsx`; reformulada `views/OrderTracking.tsx` com identidade visual dinâmica do tenant, linha do tempo em 4 etapas, lista de itens com miniaturas e variações/cores, resumo de entrega/pagamento/totais, botão de envio no WhatsApp, cópia do link e avaliação pós-entrega; adicionada rota `/loja/:slug/pedido/:id` em `App.tsx` e atualizado `views/AdminTracking.tsx` com links multi-tenant, filtro Em andamento/Todos e envio rápido do status no WhatsApp do cliente — Arquivos afetados: `packages/shared-types/domain.ts`, `packages/business-rules/{whatsappOrder,index}.ts`, `components/builder/BuilderRenderer.tsx`, `views/{Storefront,TenantStorefront,OrderTracking,AdminTracking}.tsx`, `App.tsx`, `about.md`.
- **2026-12-06** — **Remoção da homepage padrão Burger Lab, link "Ver minha loja" em nova guia (`/loja/:slug`) e correção da scrollbar para o azul padrão:** alterada a rota raiz `/` em `App.tsx` para redirecionar diretamente para `/admin/login` nos hosts da plataforma (preservando domínios próprios via `TenantStorefront` sem fallback para a vitrine legada Burger Lab); atualizados os botões "Ver minha loja" no cabeçalho (`App.tsx`), sidebar (`components/admin/AdminSidebar.tsx`), `views/AdminBranding.tsx` e menu do Editor Visual (`components/builder/BuilderTopBar.tsx`, `views/VisualEditor.tsx`) para abrir `/loja/:slug` da loja ativa em nova guia (`target="_blank" rel="noopener noreferrer"`); atualizada a tela de login (`views/Login.tsx`) para exibir identidade **ZapStore** e remover o botão "Voltar para a loja"; corrigida a scrollbar global em `index.html` trocando o vermelho legado (`#a51b1b`) pelo azul padrão ZapStore (`#2563eb` / `#3b82f6` no modo escuro) — Arquivos afetados: `index.html`, `App.tsx`, `components/admin/AdminSidebar.tsx`, `views/{Login,TenantStorefront,AdminBranding,VisualEditor}.tsx`, `components/builder/BuilderTopBar.tsx`, `about.md`.
- **2026-12-06** — **Correção de `500: FUNCTION_INVOCATION_FAILED` na Vercel Serverless Function (`/api/*`):** substituídos os aliases `@shared` e `@validation` por caminhos relativos em `src/builder/templates.ts` e `src/builder/elementCatalog.ts` (importados pelo backend `server/services/storeBuilderService.ts`), eliminando o erro `ERR_INVALID_MODULE_SPECIFIER` em runtime Node.js ESM/Vercel; tornado `api/index.ts` resiliente com inicialização preguiçosa e resposta JSON estruturada em caso de erro de ambiente; adicionada sanitização automática de aspas acidentais em variáveis de ambiente (`DATABASE_URL`, `SUPABASE_URL`, chaves e `APP_URL`) em `server/config/env.ts` — Arquivos afetados: `src/builder/{templates,elementCatalog}.ts`, `api/index.ts`, `server/config/env.ts`, `about.md`.
- **2026-12-06** — **Templates Estilo Shopify D2C + Variações e Cores de Produto + Filtros Laterais + PDP & Checkout em 3 Etapas:** adicionados dois templates flagship multi-nicho à Loja de Templates (`shopify-commerce-pro` — **Commerce Pro (Estilo Shopify)** e `fashion-lookbook-d2c` — **Moda & Lifestyle D2C**, elevando o catálogo para 9 templates independentes em `src/builder/templates.ts`) com filtros por nicho e miniatura fiel Shopify em `components/builder/TemplatesStoreModal.tsx`; estendidos os modelos em `packages/shared-types/{domain,builder}.ts` e `packages/validation/builder.ts` com `headerVariant/footerVariant: 'shopify'`, `Product.{brand,manufacturer,inStock,badgeText}`, `ModifierGroup.displayType` (`'buttons' | 'color_swatch'`) e `ModifierOption.{colorHex,sku,inStock}`; criado o editor visual de variações e cores `components/admin/ProductVariationsEditor.tsx` integrado a `views/AdminProducts.tsx` (presets de 1 clique para Cor, Tamanho, Sabor, Peso/Volume, paleta rápida + color picker, SKU, estoque e prévia ao vivo, sem `window.alert`/`window.confirm`); implementados em `components/builder/BuilderElementRenderer.tsx` a barra promocional marquee, cabeçalho Shopify com faixa de contato + categorias + busca + favoritos + sacola, hero full-bleed, faixa de 4 benefícios, categorias em círculos e 3 cards editoriais, cards de produto estilo Shopify com `% OFF`, coração de favoritos, marca, bolinhas de cor/sabor clicáveis e botão duplo `COMPRAR` + carrinho, página de produtos com filtros laterais facetados (Preço, Marca, Estoque, Cor/Variação, Fabricante + ordenação), avaliações verificadas `5,0 ★`, FAQ dividido com imagem, newsletter horizontal e rodapé Shopify em 4 colunas; implementados em `components/builder/BuilderRenderer.tsx` a Página de Produto (PDP) estilo Shopify com galeria, seletores interativos de variações/cores, validação obrigatória, produtos similares e o Checkout guiado em 3 etapas (`1. Seus dados` → `2. Entrega` → `3. Pagamento`) com cupom real de desconto e link formatado para WhatsApp; adicionada seleção de variações/cores também na vitrine clássica (`views/Storefront.tsx`) e atualizada a suíte `server/scripts/testVisualBuilder.ts` — Arquivos afetados: `packages/shared-types/{domain,builder}.ts`, `packages/validation/builder.ts`, `components/admin/ProductVariationsEditor.tsx`, `views/{AdminProducts,Storefront}.tsx`, `src/builder/templates.ts`, `components/builder/{TemplatesStoreModal,BuilderElementRenderer,BuilderRenderer}.tsx`, `server/scripts/testVisualBuilder.ts`, `about.md`.
- **2026-12-05** — **Reformulação Completa — Visual Store Builder ("EDITOR VISUAL DA LOJA") e "LOJA DE TEMPLATES":** transformado `/admin/editor` (`views/VisualEditor.tsx`) em um estúdio completo de 3 painéis + barra superior com Drag & Drop (`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`) acessível em desktop e touch/mobile; criados contratos tipados (`packages/shared-types/builder.ts`) e validador rigoroso anti-XSS/HTML/JS/fontes/cores/páginas (`packages/validation/builder.ts`), catálogo de 38 elementos estruturados em 5 categorias vinculados aos dados reais da loja (`src/builder/elementCatalog.ts`) e 7 templates completos independentes (`src/builder/templates.ts`: `Template Padrão — Atual` + `Studio Moderno`, `Atelier Minimalista`, `Boutique Editorial`, `Noir Signature`, `Express Ofertas`, `Tech Grid Commerce`); criada migration `0011_visual_store_builder.sql` (com rollback `0011_*.down.sql`) adicionando `public.store_builder_configs` e `public.store_builder_versions` com RLS estrito Multi-Tenant, `REVOKE ALL FROM anon`, imutabilidade de `store_id` e 6 novas Google Fonts seguras; implementados `server/services/storeBuilderService.ts`, rotas protegidas `/api/stores/:storeId/builder/{draft,publish,apply-template,versions,versions/:versionId/restore}` (`server/modules/stores/stores.routes.ts`), suporte a `builder_asset` em `storeBrandingService.ts`, exposição exclusiva de `publishedBuilderConfig` nas rotas públicas, cliente `src/services/builder/builderService.ts` (com fallback local), componentes do estúdio (`components/builder/{BuilderElementRenderer,BuilderRenderer,BuilderTopBar,BuilderLeftPanel,BuilderInspectorPanel,TemplatesStoreModal,BuilderVersionHistoryModal}.tsx`), integração com vitrines públicas (`views/TenantStorefront.tsx` e `views/Storefront.tsx`), atualização de `src/lib/applyStoreBranding.ts` e suíte automatizada `npm run test:builder` (`server/scripts/testVisualBuilder.ts`) + validação da migration `0011` em `testDatabaseSchema.ts` — Arquivos afetados: `package.json`, `packages/shared-types/{builder,saas,index}.ts`, `packages/validation/{builder,index}.ts`, `src/builder/{elementCatalog,templates}.ts`, `src/lib/{applyStoreBranding,useViewportDevice}.ts`, `src/services/builder/builderService.ts`, `src/services/index.ts`, `supabase/migrations/0011_visual_store_builder.sql`, `supabase/rollbacks/0011_visual_store_builder.down.sql`, `server/services/{storeBuilderService,storeBrandingService}.ts`, `server/modules/stores/stores.routes.ts`, `server/app.ts`, `server/scripts/{testVisualBuilder,testDatabaseSchema}.ts`, `components/builder/*`, `components/admin/AdminSidebar.tsx`, `views/{VisualEditor,TenantStorefront,Storefront}.tsx`, `about.md`.
- **2026-12-05** — **Compatibilidade PostgreSQL Pooler/SSL na Vercel e blindagem de sessão no preview (iframe):** sanitizada a string `DATABASE_URL` em `server/db/postgres.ts` removendo parâmetros `sslmode` que sobrescreviam a configuração explícita de TLS do `pg` v8, substituído `statement_timeout` por `query_timeout` em ambientes PgBouncer/Vercel (`max <= 3`) e incluído código de erro seguro em `/api/health/db`; adicionado adaptador de storage com fallback em memória em `src/lib/supabase.ts` para iframes restritivos; consolidado controle de `loadedTokenRef` em `src/contexts/AuthContext.tsx`; ajustados `SuperAdminRoute` (`App.tsx`) e `views/Login.tsx` para encaminhar sessões legadas diretamente ao login Supabase Auth em vez de bloquear ou redirecionar para `/admin` — Arquivos afetados: `server/db/postgres.ts`, `src/lib/supabase.ts`, `src/contexts/AuthContext.tsx`, `views/Login.tsx`, `App.tsx`, `about.md`.
- **2026-12-05** — **Correção de redirecionamento no login do Super Admin e rotas auxiliares:** adicionado estado `isLoadingAccess` com deduplicação da consulta `/api/auth/me` em `src/contexts/AuthContext.tsx` e retorno do `AuthAccessContext` em `signIn`, eliminando a race condition que redirecionava o `platform_owner` antes de carregar `platformRole`; ajustado `src/contexts/StoreContext.tsx` para aguardar `isLoadingAccess` e não consultar `/api/stores/context` para `platform_owner` sem vínculo de loja; preservada a rota de retorno (`location.state.from`) em `ProtectedRoute`, `SuperAdminRoute` e `views/Login.tsx` (exibindo erros de backend diretamente na tela de login); incluídos aliases `/login`, `/super-admin/login`, `/superadmin/*` e `.vercel.app` em `isPlatformInfrastructureHost` (`App.tsx`) — Arquivos afetados: `src/contexts/AuthContext.tsx`, `src/contexts/StoreContext.tsx`, `views/Login.tsx`, `App.tsx`, `about.md`.
- **2026-12-05** — **Deploy Full-Stack na Vercel (SPA + Serverless Express API + Aliases Supabase/Vercel):** criado entrypoint `api/index.ts` expondo a API Express (`createApiApp`) como Serverless Function na Vercel; atualizado `vercel.json` com `framework: "vite"`, `outputDirectory: "dist"`, rewrites de `/api/*` e `/health*` para `/api/index` e fallback SPA `/(.*) -> /index.html` para todas as rotas do `BrowserRouter` (`/super-admin`, `/admin/login`, `/cadastrar-loja`, `/loja/:slug`); adicionada detecção automática de `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL` e aliases públicos da integração Vercel/Supabase (`NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_URL`/`SUPABASE_ANON_KEY`, `POSTGRES_URL`) em `vite.config.ts` e `server/config/env.ts` (mantendo chaves secretas fora do navegador) — Arquivos afetados: `api/index.ts`, `vercel.json`, `vite.config.ts`, `server/config/env.ts`, `about.md`.
- **2026-12-05** — **Migração de Roteamento (`HashRouter` → `BrowserRouter`):** substituído `HashRouter` por `BrowserRouter` em `App.tsx` (com autorização do proprietário) para exibir e navegar por rotas limpas (`/admin/login`, `/cadastrar-loja`, `/ativar-loja`, `/loja/:slug`, `/pedido/:id`, `/super-admin/*`) diretamente na barra de endereços; atualizados links gerados em `server/services/storeOnboardingService.ts`, `views/super-admin/SuperAdminStores.tsx`, `views/AdminTracking.tsx`, `views/AdminBranding.tsx` e `src/services/auth/authService.ts` — Arquivos afetados: `App.tsx`, `server/services/storeOnboardingService.ts`, `views/super-admin/SuperAdminStores.tsx`, `views/{AdminTracking,AdminBranding}.tsx`, `src/services/auth/authService.ts`, `docs/SUPER_ADMIN.md`, `about.md`.
- **2026-12-04** — **Fase 4 — Painel Super Admin Exclusivo (`platform_owner`):** criada e aplicada a migration `0010_super_admin_audit_and_platform_settings.sql` (com rollback `0010_*.down.sql`) adicionando `public.platform_settings` (singleton global sob RLS exclusiva de `platform_owner`) e `public.platform_audit_logs` (histórico administrativo imutável append-only com trigger SQL bloqueando `UPDATE`/`DELETE` e RLS exclusiva de `platform_owner`); implementados middleware `createRequirePlatformOwner()`, serviço completo `server/services/superAdminService.ts`, rotas protegidas `/api/super-admin/*` (`server/modules/superAdmin/superAdmin.routes.ts`) e cliente frontend `src/services/superAdmin/superAdminService.ts`; construído o painel Super Admin totalmente separado do painel dos lojistas (`components/super-admin/{SuperAdminLayout,superAdminHelpers}.ts` e 7 telas em `views/super-admin/{SuperAdminDashboard,SuperAdminStores,SuperAdminStoreDetail,SuperAdminUsers,SuperAdminPlans,SuperAdminSettings,SuperAdminAuditLogs}.tsx`) protegido por `SuperAdminRoute` em `App.tsx`, removendo funções globais da `AdminSidebar` dos lojistas e redirecionando `/admin/platform/stores` → `/super-admin/stores`; adicionados suíte automatizada `npm run test:super-admin` (`server/scripts/testSuperAdmin.ts`), verificação da migration `0010` em `testDatabaseSchema.ts` e guia `docs/SUPER_ADMIN.md` — Arquivos afetados: `supabase/migrations/0010_super_admin_audit_and_platform_settings.sql`, `supabase/rollbacks/0010_super_admin_audit_and_platform_settings.down.sql`, `packages/shared-types/saas.ts`, `server/middleware/authorizationMiddleware.ts`, `server/services/superAdminService.ts`, `server/modules/superAdmin/superAdmin.routes.ts`, `server/app.ts`, `server/scripts/{testSuperAdmin,testDatabaseSchema}.ts`, `src/services/superAdmin/superAdminService.ts`, `src/services/index.ts`, `components/super-admin/{SuperAdminLayout,superAdminHelpers}.ts`, `views/super-admin/{SuperAdminDashboard,SuperAdminStores,SuperAdminStoreDetail,SuperAdminUsers,SuperAdminPlans,SuperAdminSettings,SuperAdminAuditLogs}.tsx`, `components/admin/AdminSidebar.tsx`, `views/Login.tsx`, `App.tsx`, `docs/SUPER_ADMIN.md`, `package.json`, `about.md`.
- **2026-12-04** — **Rodada de Endurecimento Pós-Auditoria da Fase 3:** criada e aplicada a migration `0009_security_hardening_grants.sql` (com rollback `0009_*.down.sql`) revogando privilégios residuais amplos de `anon` e `authenticated` no schema `public` (eliminando `TRUNCATE` fora da RLS, zerando acesso direto de `anon` e protegendo `schema_migrations`/`system_metadata` + `ALTER DEFAULT PRIVILEGES`); endurecido `server/services/authorizationService.ts` executando `listAccessibleStores`, `getStoreWithSettings`, `updateStoreSettingsForActor` e todo o CRUD de membros sob `withAuthenticatedRlsScope` com sanitização recursiva anti-HTML/JS e allowlist de fontes em `PATCH /api/stores/:storeId/settings`; implementado fluxo real de verificação DNS TXT (`POST /api/stores/:storeId/domains/:domainId/verify` + botão **Verificar DNS** em `views/AdminBranding.tsx`); bloqueado o override `?hostname=` em produção em `server/modules/publicStores/publicStores.routes.ts`; e desativado completamente o acesso local legado em `production` (`webEnv.allowLegacyLocalAuth`, `AuthContext.tsx` e `views/Login.tsx`), com cobertura automatizada em `testDatabaseSchema.ts`, `testAuthAndRbac.ts` e `testBrandingAndDomains.ts` — Arquivos afetados: `supabase/migrations/0009_security_hardening_grants.sql`, `supabase/rollbacks/0009_security_hardening_grants.down.sql`, `server/services/{authorizationService,storeBrandingService}.ts`, `server/modules/{stores/stores.routes,publicStores/publicStores.routes}.ts`, `server/app.ts`, `src/config/env.ts`, `src/contexts/AuthContext.tsx`, `src/services/branding/brandingService.ts`, `views/{Login,AdminBranding}.tsx`, `server/scripts/{testDatabaseSchema,testAuthAndRbac,testBrandingAndDomains}.ts`, `about.md`.
- **2026-12-04** — **Ajuste de saída dos logs estruturados (`warn` em `stdout`):** atualizado `server/lib/logger.ts` para emitir logs estruturados de nível `warn` em `stdout` (`console.log`) mantendo `"level": "warn"` no JSON e reservando `stderr` (`console.error`) exclusivamente para falhas reais de nível `error` (erros `5xx` e exceções não tratadas), evitando que respostas esperadas de cliente (`401`/`404`) gerem falsos alertas de erro no servidor — Arquivos afetados: `server/lib/logger.ts`, `about.md`.
- **2026-12-04** — **Etapa 3.3 (Identidade Visual por Loja, Supabase Storage RLS e Resolução de Domínios):** criada e aplicada a migration `0008_visual_identity_and_storage_rls.sql` (com rollback `0008_*.down.sql`) adicionando `favicon_url`, `background_color`, `text_color`, allowlist SQL de tipografia em `public.store_settings`, `verification_token` em `public.store_domains`, função `public.extract_storage_store_id()` e políticas RLS isoladas por `store_id` no bucket `store-assets` do Supabase Storage; adicionados tipos e validadores de segurança (`packages/shared-types/saas.ts`, `packages/validation/index.ts`) bloqueando HTML/JS arbitrário, SVG e magic bytes inválidos; criados `server/services/storeBrandingService.ts`, rotas públicas `GET /api/public/stores/{resolve,by-slug/:slug}` (`server/modules/publicStores/publicStores.routes.ts`) e rotas autenticadas de branding/upload/domínios em `server/modules/stores/stores.routes.ts` (com suporte a `APP_ROOT_DOMAIN` em `server/config/env.ts`); implementados no frontend `src/services/branding/brandingService.ts`, aplicador dinâmico seguro de tema/fonte/favicon (`src/lib/applyStoreBranding.ts`), vitrine Multi-Tenant por `/loja/:slug` e domínio (`views/TenantStorefront.tsx`) e painel de personalização com upload e preview em tempo real (`views/AdminBranding.tsx` em `/admin/branding`), além da suíte `npm run test:branding` e guia `docs/BRANDING_AND_DOMAINS.md` — Arquivos afetados: `supabase/migrations/0008_visual_identity_and_storage_rls.sql`, `supabase/rollbacks/0008_visual_identity_and_storage_rls.down.sql`, `packages/shared-types/saas.ts`, `packages/validation/index.ts`, `server/config/env.ts`, `.env.example`, `server/services/{storeBrandingService,storeResolverService}.ts`, `server/modules/publicStores/publicStores.routes.ts`, `server/modules/stores/stores.routes.ts`, `server/app.ts`, `server/scripts/{testBrandingAndDomains,testDatabaseSchema}.ts`, `src/services/branding/brandingService.ts`, `src/services/index.ts`, `src/lib/applyStoreBranding.ts`, `views/{TenantStorefront,AdminBranding}.tsx`, `components/admin/AdminSidebar.tsx`, `App.tsx`, `docs/BRANDING_AND_DOMAINS.md`, `package.json`, `about.md`.
- **2026-12-04** — **Etapa 3.2 (Cadastro Manual e Automático de Estabelecimentos + Convites Seguros):** criada e aplicada a migration `0007_store_onboarding_and_invitations.sql` (com rollback `0007_*.down.sql`) consolidando os 5 estados oficiais da loja (`pending_setup`, `trial`, `active`, `suspended`, `canceled`), metadados comerciais/documento/segmento/plano, índice único anti-duplicidade de CPF/CNPJ, trava SQL impedindo liberação de recursos pagos sem assinatura confirmada e tabela `public.store_owner_invitations` (hash SHA-256 + RLS); criados validadores completos em `packages/validation/index.ts` (CPF/CNPJ com dígitos verificadores, e-mail, slug, segmento e plano), serviço transacional `server/services/storeOnboardingService.ts`, rotas `/api/onboarding/*` (`server/modules/onboarding/onboarding.routes.ts`), serviço frontend (`src/services/onboarding/onboardingService.ts`), formulário reutilizável com checagem de slug em tempo real (`components/onboarding/StoreOnboardingForm.tsx`), telas de cadastro automático (`views/StoreSignup.tsx` em `/cadastrar-loja`), cadastro manual do `platform_owner` (`views/AdminPlatformStores.tsx` em `/admin/platform/stores`) e ativação segura via convite (`views/ActivateStoreInvite.tsx` em `/ativar-loja`), além da suíte `npm run test:onboarding` (`server/scripts/testStoreOnboarding.ts`) e guia `docs/STORE_ONBOARDING.md` — Arquivos afetados: `supabase/migrations/0007_store_onboarding_and_invitations.sql`, `supabase/rollbacks/0007_store_onboarding_and_invitations.down.sql`, `packages/shared-types/saas.ts`, `packages/validation/index.ts`, `server/services/{storeOnboardingService,storeResolverService}.ts`, `server/modules/onboarding/onboarding.routes.ts`, `server/app.ts`, `server/scripts/{testStoreOnboarding,testMultiTenantIsolation,testDatabaseSchema}.ts`, `src/services/onboarding/onboardingService.ts`, `src/services/index.ts`, `src/contexts/StoreContext.tsx`, `components/onboarding/StoreOnboardingForm.tsx`, `components/admin/AdminSidebar.tsx`, `views/{StoreSignup,AdminPlatformStores,ActivateStoreInvite,Login}.tsx`, `App.tsx`, `docs/STORE_ONBOARDING.md`, `package.json`, `about.md`.
- **2026-12-04** — **Etapa 3.1 (Contexto Multi-Tenant com Isolamento no Backend e PostgreSQL RLS):** criada e aplicada a migration `0006_multi_tenant_rls_enforcement.sql` (com rollback `0006_*.down.sql`) adicionando `public.is_store_operational(store_id)`, privilégios explícitos ao role `authenticated` sob RLS e bloqueio de escrita em lojas suspensas/arquivadas diretamente no banco; criados `server/db/rlsContext.ts` (`withAuthenticatedRlsScope`), serviço de resolução de loja (`server/services/storeResolverService.ts`), middlewares dedicados de contexto da loja (`server/middleware/storeContextMiddleware.ts`) e autorização (`server/middleware/authorizationMiddleware.ts`), além dos endpoints `GET /api/stores/context`, `GET /api/stores/:storeId/context` e `GET /api/stores/:storeId/domains` protegidos pelo pipeline `Auth -> StoreContext -> Authorization -> RLS`; implementados `StoreContext` (`src/contexts/StoreContext.tsx`) e serviço frontend (`src/services/tenant/storeResolverService.ts`) montados em `App.tsx` com tratamento explícito de loja inexistente, sem acesso, suspensa e arquivada; adicionados suíte `npm run test:tenant` (`server/scripts/testMultiTenantIsolation.ts`) provando isolamento Loja A ↔ Loja B em API + RLS e documentação `docs/MULTI_TENANT_ARCHITECTURE.md` — Arquivos afetados: `supabase/migrations/0006_multi_tenant_rls_enforcement.sql`, `supabase/rollbacks/0006_multi_tenant_rls_enforcement.down.sql`, `packages/shared-types/saas.ts`, `server/db/rlsContext.ts`, `server/services/storeResolverService.ts`, `server/middleware/{storeContextMiddleware,authorizationMiddleware}.ts`, `server/modules/stores/stores.routes.ts`, `server/app.ts`, `server/scripts/{testMultiTenantIsolation,testDatabaseSchema}.ts`, `src/services/tenant/storeResolverService.ts`, `src/services/index.ts`, `src/contexts/StoreContext.tsx`, `App.tsx`, `docs/MULTI_TENANT_ARCHITECTURE.md`, `package.json`, `about.md`.
- **2026-12-04** — **Etapa 2.3 (Autenticação Real Supabase Auth, RBAC de 7 Papéis e RLS de Menor Privilégio):** criada e aplicada a migration `0005_rbac_roles_and_least_privilege_rls.sql` (com rollback `0005_*.down.sql`) consolidando os 7 papéis (`platform_owner`, `platform_support`, `store_owner`, `store_admin`, `manager`, `attendant`, `cashier`), triggers de proteção contra auto-escalação/remoção do último `store_owner` e RLS de menor privilégio; criados serviços separados de autenticação (`server/services/authService.ts`, `src/services/auth/authService.ts`) e autorização (`server/services/authorizationService.ts`, `src/services/auth/authorizationService.ts`), middlewares Express (`server/middleware/authMiddleware.ts`) e rotas protegidas `/api/auth/*` e `/api/stores/*`; implementados `AuthContext` com restauração de sessão Supabase Auth, login e-mail/senha + recuperação de senha (`views/Login.tsx`, `views/ResetPassword.tsx`, preservando acesso legado temporário), gestão de equipe/associações (`views/AdminTeam.tsx`), `ProtectedRoute` com RBAC em `App.tsx`, matriz canônica em `packages/business-rules/rbac.ts`, documentação `docs/AUTH_AND_PERMISSIONS.md` e suíte `npm run test:auth` cobrindo os 6 cenários reais contra Express + PostgreSQL + RLS — Arquivos afetados: `supabase/migrations/0005_rbac_roles_and_least_privilege_rls.sql`, `supabase/rollbacks/0005_rbac_roles_and_least_privilege_rls.down.sql`, `packages/shared-types/saas.ts`, `packages/business-rules/{rbac,index}.ts`, `server/policies/accessPolicies.ts`, `server/services/{authService,authorizationService}.ts`, `server/middleware/authMiddleware.ts`, `server/modules/{auth/auth.routes,stores/stores.routes}.ts`, `server/app.ts`, `server/scripts/{testAuthAndRbac,testDatabaseSchema}.ts`, `src/services/auth/{authService,authorizationService}.ts`, `src/services/index.ts`, `src/contexts/AuthContext.tsx`, `views/{Login,ResetPassword,AdminTeam}.tsx`, `components/admin/AdminSidebar.tsx`, `App.tsx`, `docs/AUTH_AND_PERMISSIONS.md`, `package.json`, `about.md`.
- **2026-12-04** — **Conexão PostgreSQL ativa e aplicação das migrations `0001`–`0004`:** configurada `DATABASE_URL` em `.env.local` (ignorado pelo git), validada conectividade TLS com PostgreSQL (`GET /api/health/db` e `npm run db:check`), aplicadas transacionalmente as 4 migrations (`0001` a `0004`) via `npm run db:migrate` e confirmados no banco ao vivo todas as 8 tabelas com RLS ativa, políticas, triggers e bucket `store-assets` — Arquivos afetados: `about.md` (e `.env.local` local não versionado).
- **2026-12-04** — **Etapa 2.2 (Modelagem do Banco de Dados do SaaS Multi-Tenant):** criadas as migrations versionadas `supabase/migrations/0003_saas_core_tenants.sql` (`profiles`, `platform_roles` isolada, `stores`, `store_members`, `store_settings`, `store_domains` com UUIDs, `TIMESTAMPTZ`, FKs, constraints e índices) e `0004_saas_core_triggers_and_rls.sql` (triggers de `updated_at`, guarda anti-escalação `guard_platform_roles_mutation`, imutabilidade de `store_id`, sync `auth.users -> profiles`, bootstrap de loja e RLS estrita derivada do JWT); criados rollbacks reversíveis em `supabase/rollbacks/0003_*.down.sql` e `0004_*.down.sql`; alinhados tipos compartilhados (`packages/shared-types/saas.ts`) e validadores (`packages/validation/index.ts`); adicionados `npm run test:schema` (`server/scripts/testDatabaseSchema.ts`) e guia `docs/DATABASE_SCHEMA.md` — Arquivos afetados: `supabase/migrations/0003_saas_core_tenants.sql`, `supabase/migrations/0004_saas_core_triggers_and_rls.sql`, `supabase/rollbacks/*`, `packages/shared-types/saas.ts`, `packages/validation/index.ts`, `server/scripts/testDatabaseSchema.ts`, `docs/DATABASE_SCHEMA.md`, `package.json`, `about.md`.
- **2026-12-04** — **Configuração das credenciais públicas do Supabase (Vite + Express):** adicionados aliases `VITE_SUPABASE_PUBLISHABLE_KEY` (`src/config/env.ts`) e `SUPABASE_PUBLISHABLE_KEY` (`server/config/env.ts`); implementado probe público `/auth/v1/health` em `server/integrations/supabaseAdmin.ts` quando apenas URL + chave pública estão presentes; criado `.env.local` (ignorado pelo git) com as variáveis públicas do projeto Supabase e validada conectividade ao vivo via `npm run db:check`, `npm run test:db` e `GET /api/health/db` — Arquivos afetados: `src/config/env.ts`, `server/config/env.ts`, `server/integrations/supabaseAdmin.ts`, `server/scripts/testDatabaseIntegration.ts`, `about.md`.
- **2026-12-04** — **Etapa 2.1 (Infraestrutura Real Supabase PostgreSQL, Auth, Storage e Migrations Versionadas):** instalado `pg` / `@types/pg`; endurecido o cliente Supabase do frontend (`src/lib/supabase.ts`) com guarda automática contra `service_role` e helpers de Storage; expandido `server/integrations/supabaseAdmin.ts` com clientes admin/público e probes reais de Auth e Storage; criado pool PostgreSQL (`server/db/postgres.ts`) e runner transacional de migrations versionadas não destrutivas (`server/db/migrator.ts`); criadas migrations iniciais de núcleo (`supabase/migrations/0001_core_infrastructure.sql` e `0002_storage_core_buckets.sql`) e `supabase/config.toml`; adicionados endpoint `GET /health/db` (`GET /api/health/db`), CLIs `db:status`, `db:migrate`, `db:check`, suíte `test:db` e guia `docs/SUPABASE_SETUP.md` — Arquivos afetados: `package.json`, `.env.example`, `packages/shared-types/env.ts`, `src/lib/supabase.ts`, `src/config/api.ts`, `src/services/health/healthService.ts`, `supabase.ts`, `server.ts`, `server/config/env.ts`, `server/db/{postgres,migrator}.ts`, `server/integrations/supabaseAdmin.ts`, `server/modules/health/*`, `server/scripts/{migrate,checkDbConnection,testDatabaseIntegration}.ts`, `supabase/{config.toml,migrations/*}`, `docs/{SUPABASE_SETUP,LOCAL_SETUP}.md`, `about.md`.
- **2026-12-04** — **Etapa 1.3 (Configuração de Ambientes e Base do Backend Express):** criado o servidor full-stack `server.ts` integrando Express (`/health`, `/api/health`) e Vite middleware em `development` / `dist/` em `production`; validação rigorosa de variáveis para `development`, `test` e `production` (`server/config/env.ts`); logger JSON estruturado com redação de segredos (`server/lib/logger.ts`); CORS restritivo sem wildcard (`server/middleware/cors.ts`); limite de payload e erros padronizados (`server/middleware/errorHandler.ts`); módulo `health` separado em `routes`, `controller` e `service`; configuração central de ambiente/API/erros/serviço no frontend (`src/config/{env,api}.ts`, `src/services/api/errors.ts`, `src/services/health/healthService.ts`); tipos compartilhados em `packages/shared-types/env.ts`; script automatizado `npm run test:health` e guia `docs/LOCAL_SETUP.md` — Arquivos afetados: `server.ts`, `server/*`, `packages/shared-types/{env,index}.ts`, `src/config/*`, `src/lib/env.ts`, `src/services/api/{errors,httpClient}.ts`, `src/services/health/healthService.ts`, `src/services/index.ts`, `.env.example`, `package.json`, `docs/LOCAL_SETUP.md`, `docs/ARCHITECTURE.md`, `about.md`.
- **2026-12-04** — **Etapa 1.2 (Organização da Nova Arquitetura Multi-Tenant):** criação dos pacotes compartilhados (`packages/shared-types`, `packages/validation`, `packages/business-rules`), camada de serviços/repositórios/tenant/Supabase no frontend (`src/services/*`, `src/lib/env.ts`, `src/lib/supabase.ts`, `src/contexts/TenantContext.tsx`, `src/types/index.ts`), base modular da API Express (`server/*` com `GET /api/health`, middlewares, políticas RBAC/cotas e `supabaseAdmin.ts`), estrutura declarativa `supabase/` e `docs/ARCHITECTURE.md`. `types.ts` e `supabase.ts` na raiz convertidos em barrels retrocompatíveis e `store.tsx` conectado ao `localStorageAdapter` e `packages/business-rules` sem alterar telas, dados ou autenticação — Arquivos afetados: `packages/*`, `server/*`, `src/lib/env.ts`, `src/lib/supabase.ts`, `src/types/index.ts`, `src/services/*`, `src/contexts/TenantContext.tsx`, `src/{app,modules,modules/admin,styles}/README.md`, `supabase/*`, `docs/ARCHITECTURE.md`, `tsconfig.json`, `vite.config.ts`, `types.ts`, `supabase.ts`, `store.tsx`, `.env.example`, `about.md`.
- **2026-12-04** — Atualização do `about.md` com definições confirmadas pelo proprietário: estado oficial **Beta**, público-alvo para qualquer loja de múltiplos produtos com catálogo digital, uso futuro confirmado da **Gemini API** e integração futura confirmada com **Supabase** — Arquivos afetados: `about.md`.
- **2026-12-04** — Criação inicial do `about.md` com documentação completa das 17 seções obrigatórias após leitura integral do repositório — Arquivos afetados: `about.md`.
- **2026-12-03** — Implementação da notificação toast personalizada para novos pedidos na interface admin, com sincronização cross-tab via `localStorage`, alerta sonoro opcional no cabeçalho, badge de novos pedidos na sidebar e botão **Simular pedido** — Arquivos afetados: `store.tsx`, `components/admin/AdminOrderToast.tsx`, `App.tsx`, `components/admin/AdminSidebar.tsx`, `views/AdminOrders.tsx`.
- **2026-12-03** — Clonagem e migração inicial do repositório `humormasterbr-rgb/dev-file-creator` (**ZapStore SaaS**) para o ambiente AI Studio (normalização de dependências npm, alias `@` para `./src`, remoção de `importmap` obsoleto, sincronização de metadados e configuração da porta 3000) — Arquivos afetados: `vite.config.ts`, `tsconfig.json`, `index.html`, `metadata.json`, `package.json` e arquivos importados do repositório.

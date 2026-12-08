# ZapStore SaaS — Documentação Central do Projeto (`about.md`)

> **Última atualização:** 2026-12-05  
> **Escopo:** Documentação técnica e funcional completa do repositório, gerada a partir da leitura integral de todos os arquivos do projeto. Serve como fonte única de verdade e contexto para pessoas e IAs que atuarem neste código.

---

## 1. Visão geral

### Nome do app
- **ZapStore SaaS** (definido em `metadata.json`, `index.html` e `README.md`).
- Em `package.json`, o campo `"name"` ainda está como `"react-example"` (valor padrão do ambiente de hospedagem).
- A loja demonstrativa pré-carregada no estado inicial chama-se **Burger Lab** (na árvore ativa em `store.tsx`) e **Loja Zap** (na árvore paralela inativa em `src/store.tsx`).

### Descrição em linguagem simples
O **ZapStore SaaS** é uma aplicação web de catálogo digital e loja virtual com finalização de pedidos via WhatsApp, acompanhada de um painel administrativo completo para lojistas. Os clientes navegam pelos produtos, filtram por categoria, busca e preço, montam uma sacola, preenchem os dados de entrega ou retirada, visualizam um comprovante estilizado e enviam o pedido formatado diretamente para o WhatsApp da loja enquanto o pedido é registrado no painel administrativo.

### Problema que resolve
Pequenos e médios estabelecimentos (como hamburguerias, lanchonetes, restaurantes e comércios locais) frequentemente recebem pedidos desorganizados por mensagens soltas no WhatsApp. O sistema resolve esse problema oferecendo:
1. Uma vitrine digital navegável e responsiva com identidade visual personalizável;
2. Carrinho e checkout estruturados que geram mensagens padronizadas para o WhatsApp;
3. Um painel administrativo com quadro Kanban de pedidos, notificações em tempo real na interface admin, controle financeiro, cupons, banners, programa de fidelidade, avaliações de produtos e links de rastreio para o cliente.

### Público-alvo
- **Lojistas / administradores:** qualquer loja que vende vários produtos por meio de catálogo digital (não restrito a alimentação/delivery; o seletor atual em `views/AdminSettings.tsx` oferece `Alimentação`, `Moda`, `Serviços`, `Outros`). Modelo comercial de planos pagos e escopo técnico de multi-tenancy: **A confirmar**.
- **Clientes finais:** consumidores que acessam o catálogo pelo celular ou computador para fazer pedidos via WhatsApp e acompanhar o status do pedido por link público.

### Objetivos principais e secundários
- **Objetivos principais (evidenciados no código):**
  - Exibir catálogo digital filtrável com banners, categorias, produtos e ofertas;
  - Permitir montagem de sacola e envio de pedidos formatados para o WhatsApp (`wa.me`);
  - Centralizar a operação da loja em um painel administrativo com gestão de pedidos (Kanban + toast em tempo real), produtos, categorias, cupons, banners, fidelidade, avaliações, financeiro, rastreio e editor visual em tempo real.
- **Objetivos secundários (evidenciados em `README.md`, `views/AdminPlan.tsx` e `supabase.ts`):**
  - Evoluir de persistência local (`localStorage`) para persistência em nuvem multi-usuário com Supabase;
  - Oferecer operação no modelo SaaS com subdomínios (`*.lojazap.com`) e gestão de planos (**A confirmar** escopo comercial e técnico de multi-tenancy).

### Estado atual
- **Classificação oficial:** **Beta** (confirmado pelo proprietário do projeto).
- **Situação técnica atual:** toda a persistência ainda opera em `localStorage`, o cliente Supabase está desativado em `supabase.ts` (`null`) aguardando ativação futura, e a autenticação é local com credenciais fixas.

---

## 2. Stack e tecnologias

### Core e build
| Tecnologia | Versão (`package.json`) | Papel no projeto |
|---|---|---|
| **React** | `^19.0.1` | Biblioteca de interface baseada em componentes funcionais e hooks |
| **React DOM** | `^19.0.1` | Renderização da árvore React no elemento `#root` (`index.tsx`) |
| **TypeScript** | `^7.0.2` (dev) | Tipagem estática para componentes, contexto, rotas e modelos |
| **Vite** | `^8.3.0` | Bundler, servidor de desenvolvimento (`port: 3000`, `host: 0.0.0.0`) e build de produção (`dist/`) |
| **@vitejs/plugin-react** | `^6.1.1` | Integração React/JSX com Vite |
| **tsx** | `^4.21.0` (dev) | Executor TypeScript usado em `npm run dev`, `dev:api`, `test:health`, `test:db` e scripts de migrations (`db:*`) |
| **esbuild** | `^0.25.0` (dev) | Transpilador/bundler auxiliar (dependência do ambiente base) |

### Bibliotecas principais em uso no código ativo
| Biblioteca | Versão | Onde e para que é usada |
|---|---|---|
| **react-router-dom** | `^7.18.7` | Roteamento SPA com `HashRouter` na árvore ativa (`App.tsx`) e `BrowserRouter` na árvore paralela inativa (`src/App.tsx`) |
| **lucide-react** | `^0.546.0` | Biblioteca de ícones vetoriais utilizada em todas as telas do painel admin, sidebar, rastreio e notificações toast |
| **motion** (`motion/react`) | `^12.23.24` | Animações de entrada, saída e reorganização (`AnimatePresence`, `motion.div`) no componente de notificações toast de novos pedidos (`components/admin/AdminOrderToast.tsx`) |
| **qrcode.react** | `^4.2.0` | Geração de QR Code em SVG (`QRCodeSVG`) no componente de comprovante (`components/Receipt.tsx`) |
| **express** / **@types/express** | `^4.21.2` / `^4.17.21` | Servidor backend full-stack (`server.ts` + `server/*`), middlewares de segurança/CORS/logs e endpoints `/health` e `/api/health/db` |
| **dotenv** | `^17.2.3` | Carregamento organizado de arquivos `.env` por ambiente em `server/config/env.ts` |
| **@supabase/supabase-js** | `^2.120.0` | Cliente público do frontend (`src/lib/supabase.ts` com guarda contra `service_role`) e clientes server-side (`server/integrations/supabaseAdmin.ts`) para Auth e Storage |
| **pg** / **@types/pg** | instalado em `package.json` | Driver PostgreSQL para pool de conexões (`server/db/postgres.ts`), validação real de conexão e runner transacional de migrations SQL (`server/db/migrator.ts`) |
| **@dnd-kit/core**, **@dnd-kit/sortable**, **@dnd-kit/utilities** | `^6.3.1` / `^10.0.0` / `^3.2.2` | Sistema de Drag and Drop acessível (mouse, teclado e touch) do **Editor Visual da Loja** (`views/VisualEditor.tsx` e `components/builder/*`) |

### Bibliotecas instaladas em `package.json`, mas ainda sem uso ativo na vitrine
| Biblioteca | Versão | Situação real no código |
|---|---|---|
| **@tanstack/react-query** | `^5.108.4` | Importado apenas na árvore paralela inativa `src/App.tsx` (preparado para futura camada de cache de dados) |
| **@google/genai** | `^2.4.0` | Instalado pelo ambiente base; **não há nenhum import ou chamada ao SDK no código atual** |
| **@tailwindcss/vite** / **tailwindcss** / **autoprefixer** | `^4.3.3` / `^4.3.3` / `^10.4.21` | Presentes no ambiente e configurados no `vite.config.ts` / `tailwind.config.ts`, mas a estilização em runtime na árvore ativa depende principalmente do script CDN do Tailwind em `index.html` (não existe arquivo CSS global importado em `index.tsx`) |

### Estilização, fontes e animações
- **Tailwind CSS via CDN (`index.html`):** `<script src="https://cdn.tailwindcss.com"></script>` com configuração inline (`darkMode: 'class'`, fontes `DM Sans` e `Cal Sans`).
- **CSS inline global (`index.html`):** define `body { font-family: 'DM Sans', sans-serif; }`, barra de rolagem personalizada, ocultamento de badges externos e um conjunto abrangente de sobrescritas `.dark ... !important` para adaptar classes utilitárias claras do painel admin ao modo escuro.
- **CSS scoped inline em `views/VisualEditor.tsx`:** tag `<style>` para `.editor-input`.
- **Animações:**
  - `motion/react` (`AnimatePresence` e `motion.div` com física `spring`) para os toasts de pedidos em `components/admin/AdminOrderToast.tsx`;
  - Transições CSS utilitárias do Tailwind (`transition-all`, `animate-pulse`, `animate-spin`, `animate-ping`);
  - Observação: diversas telas usam classes no padrão `animate-in fade-in zoom-in-95 slide-in-from-*` (convenção do plugin `tailwindcss-animate`), porém esse plugin não está carregado no CDN nem em `tailwind.config.ts`.

### Gerenciador de estado
- **React Context API** (`AppProvider` / `useAppContext` em `store.tsx`) + `useState`, `useEffect`, `useRef`, `useCallback` e persistência automática em `localStorage`.
- **Contexto de tema separado:** `ThemeProvider` / `useTheme` em `src/contexts/ThemeContext.tsx`, persistido na chave `admin-theme` do `localStorage`.

### Uso do modelo Gemini / API de IA
- **Status atual:** ainda não implementado no código (`@google/genai` consta em `package.json`, `GEMINI_API_KEY` existe em `.env.example` e `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` está em `metadata.json`, mas nenhum modelo é chamado atualmente e não existem prompts de sistema).
- **Plano confirmado:** **Sim**, haverá uso da API Gemini futuramente no projeto. Modelo escolhido, funcionalidades exatas e prompts de sistema: **A confirmar**.

---

## 3. Estrutura de pastas e arquivos

> **ATENÇÃO CRÍTICA PARA QUALQUER IA:** O repositório está em transição controlada para uma arquitetura **SaaS Multi-Tenant** e atualmente combina:
> 1. **Árvore ATIVA (raiz + camadas novas em `packages/` e `src/services/`):** iniciada por `index.html` → `index.tsx` → `App.tsx`, que utiliza `store.tsx` (agora apoiado em `src/services/storage/localStorageAdapter.ts` e `packages/business-rules/`), `types.ts` (barrel de `packages/shared-types/`), `views/*`, `components/*`, além de `src/contexts/ThemeContext.tsx`, `src/components/ui/theme-toggle.tsx` e `src/lib/utils.ts`.
> 2. **Camadas preparadas para evolução SaaS (`packages/`, `server/`, `supabase/`, `docs/` e `src/services|lib|contexts|types|app|modules|styles/`):** contratos de repositório, regras de negócio puras, validações, cliente Supabase com fallback local, base da API Express (`/api/health`) e documentação de arquitetura.
> 3. **Árvore PARALELA / INATIVA legada dentro de `src/`:** contém a outra versão antiga da aplicação (`src/App.tsx`, `src/store.tsx`, `src/types.ts`, `src/pages/*`, `src/components/store/*`, `src/components/admin/*`, `src/hooks/*`, `src/lib/schedule.ts`), **não montada no `index.html`**. Nunca edite arquivos de `src/pages/` ou `src/store.tsx` esperando efeito na aplicação em execução sem antes concluir a unificação.

### Árvore completa do projeto

```text
/
├── .env.example                           # Modelo único de variáveis de ambiente com valores demonstrativos seguros (zero segredos reais)
├── about.md                               # Esta documentação central do projeto
├── App.tsx                                # [ATIVO] Componente raiz: providers, rotas, AdminLayout e AdminToastBridge
├── bun.lock                               # Lockfile residual do Bun (o projeto roda com npm)
├── index.html                             # [ATIVO] HTML principal, meta tags, Tailwind CDN, fontes e regras CSS dark mode
├── index.tsx                              # [ATIVO] Entry point ReactDOM que monta ./App em #root
├── metadata.json                          # Metadados do applet (nome, descrição, permissões, capabilities)
├── netlify.toml                           # Configuração de build e redirect SPA para Netlify
├── package.json                           # Dependências e scripts npm (dev, dev:web, dev:api, build, start, preview, lint, typecheck, test:health)
├── README.md                              # Resumo original do repositório sobre modo LocalStorage
├── server.ts                              # [ATIVO] Entry point Express na porta 3000 (API /health + /api/* + Vite middleware em dev ou dist/ em prod)
├── store.tsx                              # [ATIVO] Estado global (AppProvider / useAppContext), usando localStorageAdapter e packages/business-rules
├── supabase.ts                            # [ATIVO] Barrel de retrocompatibilidade que re-exporta src/lib/supabase.ts
├── tailwind.config.ts                     # Configuração Tailwind (darkMode: class, fontes e paths)
├── tsconfig.json                          # Configuração TypeScript (aliases @/*, @shared/*, @validation/*, @rules/*, @server/*; types: vite/client + node)
├── types.ts                               # [ATIVO] Barrel de retrocompatibilidade que re-exporta packages/shared-types
├── vercel.json                            # Configuração de rewrites SPA para Vercel
├── vite.config.ts                         # Configuração Vite (porta 3000, aliases @, @shared, @validation, @rules, copy assets)
│
├── components/                            # [ATIVO] Componentes reutilizáveis da árvore ativa
│   ├── Receipt.tsx                        # Comprovante de pedido estilizado com QR Code e código de autenticação
│   ├── StoreFooter.tsx                    # Rodapé da vitrine com atalho secreto (5 cliques) para /admin/login
│   ├── StoreHeader.tsx                    # Cabeçalho da vitrine (top bar, busca, filtros, sacola, menu mobile)
│   ├── admin/
│   │   ├── AdminOrderToast.tsx            # Notificação toast personalizada em tempo real para novos pedidos no admin
│   │   ├── AdminSidebar.tsx               # Sidebar desktop fixa e drawer mobile do painel admin + badge de novos pedidos
│   │   └── AdminUI.tsx                    # Kit de primitivos de UI do admin (Card, PageHeader, Button, Input, Badge, etc.)
│   └── ui/
│       └── theme-toggle.tsx               # Cópia duplicada sem uso (App.tsx importa src/components/ui/theme-toggle.tsx; mantida até autorização de remoção)
│
├── views/                                 # [ATIVO] Todas as páginas/telas da aplicação em execução
│   ├── AdminCategories.tsx                # CRUD de categorias (lista + formulário)
│   ├── AdminCoupons.tsx                   # CRUD de cupons de desconto (tabela + modal)
│   ├── AdminDashboard.tsx                 # Dashboard principal com KPIs, últimos pedidos e atalhos
│   ├── AdminFinance.tsx                   # Controle financeiro de recebimentos (pago vs a receber)
│   ├── AdminGallery.tsx                   # Gestão de banners por URL
│   ├── AdminLoyalty.tsx                   # Configuração do programa de fidelidade e ajuste manual de pontos
│   ├── AdminOrders.tsx                    # Quadro Kanban de pedidos + botão Simular pedido + limpar histórico
│   ├── AdminPlan.tsx                      # Tela informativa do plano atual (dados estáticos)
│   ├── AdminProducts.tsx                  # CRUD de produtos com upload de capa e galeria em base64
│   ├── AdminReviews.tsx                   # Gestão e cadastro manual de avaliações de produtos
│   ├── AdminSettings.tsx                  # Configurações da loja em 6 abas (Geral, Aparência, Pagamento, Entrega, Contato, Responsável)
│   ├── AdminTracking.tsx                  # Lista de pedidos ativos com geração e cópia de link público de rastreio
│   ├── Login.tsx                          # Tela de autenticação do painel admin
│   ├── OrderTracking.tsx                  # Página pública de rastreio de pedido (/pedido/:id) + avaliação pós-conclusão
│   ├── Storefront.tsx                     # Vitrine pública: catálogo, detalhe de produto, sacola e checkout WhatsApp
│   └── VisualEditor.tsx                   # Editor visual split-screen com preview ao vivo da Storefront
│
├── packages/                              # [ATIVO / COMPARTILHADO] Código puro compartilhado entre Frontend e Backend Express
│   ├── shared-types/
│   │   ├── index.ts                       # Barrel único de tipos compartilhados
│   │   ├── domain.ts                      # Fonte única de verdade dos tipos de domínio (OrderStatus, StoreSettings, Product, Order, OrderItem, etc.)
│   │   ├── saas.ts                        # Contratos Multi-Tenant (TenantSummary, StoreRole, StoreMember, Plan, PlanLimits, Subscription, ApiResponse)
│   │   └── env.ts                         # Tipos compartilhados de ambiente (AppEnvironment, LogLevel, StandardApiErrorCode, HealthCheckData)
│   ├── validation/
│   │   └── index.ts                       # Validadores puros sem libs externas (slug, telefone BR, valores monetários, cupom, payload de pedido)
│   └── business-rules/
│       ├── index.ts                       # Barrel das regras comerciais puras
│       ├── pricing.ts                     # Preço efetivo, subtotal de item/carrinho, desconto de cupom e valor final de pedido
│       ├── loyalty.ts                     # Cálculo de pontos ganhos/resgatados e atualização de saldo do cliente
│       └── orders.ts                      # Geração de código de pedido (PED-xxxxxx) e média/contagem de avaliações
│
├── server/                                # [ATIVO] Base modular da API Express + Banco PostgreSQL/Supabase
│   ├── app.ts                             # Fábrica createApiApp(): segurança, requestContext, CORS restritivo, limite de body, /health, /health/db e erros
│   ├── config/
│   │   └── env.ts                         # Carregamento .env e validação obrigatória por ambiente (development, test, production + PostgreSQL/Supabase)
│   ├── db/
│   │   ├── postgres.ts                    # Pool PostgreSQL (pg), queries parametrizadas, transações e probe de conexão
│   │   └── migrator.ts                    # Runner transacional de migrations SQL versionadas com checksum SHA-256, lock e guarda não destrutiva
│   ├── lib/
│   │   └── logger.ts                      # Logger JSON estruturado com níveis por ambiente e redação automática de campos sensíveis
│   ├── middleware/
│   │   ├── cors.ts                        # Política CORS restritiva por ambiente (bloqueia wildcard "*" e origens não autorizadas)
│   │   ├── requestContext.ts              # Valida/gera X-Request-Id, registra tempo de resposta e logs estruturados de requisição
│   │   └── errorHandler.ts                # Tratamento padronizado (HttpError, 404 ROUTE_NOT_FOUND, 413 PAYLOAD_TOO_LARGE, 400 INVALID_JSON, 500)
│   ├── modules/
│   │   └── health/
│   │       ├── health.service.ts          # Serviço de status, ambiente, uptime e validação real de PostgreSQL/Auth/Storage/migrations
│   │       ├── health.controller.ts       # Controlador que formata ApiSuccessResponse<HealthCheckData | DatabaseHealthData>
│   │       └── health.routes.ts           # Roteador Express dos endpoints /health, /health/db, /api/health e /api/health/db
│   ├── policies/
│   │   └── accessPolicies.ts              # Contratos tipados de RBAC (super_admin/owner/manager/staff) e verificação de cotas de plano
│   ├── integrations/
│   │   └── supabaseAdmin.ts               # Clientes Supabase server-side (admin + public) e probes de conectividade Auth e Storage
│   ├── scripts/
│   │   ├── migrate.ts                     # CLI de migrations versionadas (db:status / db:migrate)
│   │   ├── checkDbConnection.ts           # CLI de validação real de conexão PostgreSQL/Auth/Storage (db:check)
│   │   ├── testHealth.ts                  # Script de teste automatizado do backend (/health, /api/health, CORS, 404, 413, env validation)
│   │   └── testDatabaseIntegration.ts     # Suíte de testes de contratos e integração PostgreSQL/Supabase/migrations (test:db)
│   └── jobs/
│       └── README.md                      # Espaço reservado para rotinas assíncronas futuras
│
├── supabase/                              # [ATIVO / INFRAESTRUTURA] Configuração local, migrations iniciais e testes futuros
│   ├── config.toml                        # Configuração padrão do Supabase CLI para ambiente local (zero segredos)
│   ├── migrations/
│   │   ├── 0001_core_infrastructure.sql   # Extensão pgcrypto, tabela schema_migrations (RLS), set_updated_at() e system_metadata (RLS)
│   │   ├── 0002_storage_core_buckets.sql  # Criação idempotente do bucket store-assets no Supabase Storage
│   │   └── README.md                      # Convenções, regras não destrutivas e comandos de migrations
│   ├── tests/
│   │   └── README.md                      # Plano futuro de testes de isolamento RLS entre lojas
│   └── seed.sql                           # Esqueleto comentado do seed inicial
│
├── docs/                                  # Documentação complementar de engenharia
│   ├── ARCHITECTURE.md                    # Mapa de camadas, fluxo atual vs futuro e matriz de convivência da árvore legada
│   ├── LOCAL_SETUP.md                     # Guia passo a passo de configuração de ambientes, scripts e teste local
│   └── SUPABASE_SETUP.md                  # Guia completo de configuração no Supabase Dashboard, variáveis, migrations e validação de conexão
│
└── src/                                   # [MISTO: CAMADAS NOVAS ATIVAS + ÁRVORE PARALELA LEGADA PRESERVADA]
    ├── app/
    │   └── README.md                      # Destino futuro do shell unificado de rotas e providers
    ├── config/
    │   ├── env.ts                         # [ATIVO] Configuração central de ambiente do frontend (VITE_APP_ENV, VITE_API_BASE_URL, VITE_API_TIMEOUT_MS, VITE_SUPABASE_*)
    │   └── api.ts                         # [ATIVO] Configuração central de API (baseUrl, timeoutMs, defaultHeaders, API_ENDPOINTS)
    ├── modules/
    │   ├── README.md                      # Destino futuro dos módulos de domínio (storefront, admin, super-admin)
    │   └── admin/
    │       └── README.md                  # Destino futuro das telas administrativas
    ├── styles/
    │   └── README.md                      # Destino futuro do CSS compilado via @tailwindcss/vite
    ├── types/
    │   └── index.ts                       # [ATIVO] Re-exporta packages/shared-types + tipos auxiliares de UI
    ├── contexts/
    │   ├── ThemeContext.tsx               # [ATIVO] Provider e hook de tema claro/escuro do admin
    │   └── TenantContext.tsx              # [PREPARADO] Contexto Multi-Tenant base para resolução futura por slug/subdomínio
    ├── services/
    │   ├── index.ts                       # [ATIVO] Barrel da camada de serviços frontend
    │   ├── storage/
    │   │   └── localStorageAdapter.ts     # [ATIVO] Adaptador seguro de localStorage com chaves STORAGE_KEYS (zap_*) centralizadas
    │   ├── repositories/
    │   │   ├── contracts.ts               # [PREPARADO] Interfaces do Repository Pattern (StoreRepositories) por storeId
    │   │   └── localRepositories.ts       # [PREPARADO] Implementação local dos repositórios mantendo chaves zap_*
    │   ├── api/
    │   │   ├── errors.ts                  # [ATIVO] ApiClientError e normalizeAppError com mensagens amigáveis padronizadas
    │   │   └── httpClient.ts              # [ATIVO] Cliente HTTP com AbortController timeout, X-Store-Slug, Bearer e apiClient.{get,post,put,patch,delete}
    │   └── health/
    │       └── healthService.ts           # [ATIVO] Serviço frontend para consulta a GET /api/health
    ├── lib/
    │   ├── env.ts                         # [ATIVO] Barrel retrocompatível para src/config/env.ts
    │   ├── supabase.ts                    # [ATIVO/PREPARADO] Fábrica real de cliente Supabase (@supabase/supabase-js) com fallback null
    │   ├── utils.ts                       # [ATIVO] Helper cn() usado por ThemeToggle
    │   └── schedule.ts                    # [INATIVO] Lógica de horários de funcionamento e slots de agendamento
    ├── hooks/
    │   └── use-toast.ts                   # [INATIVO] Hook simples de toast usado por telas de src/pages/
    ├── App.tsx                            # [INATIVO] App paralelo usando BrowserRouter e src/pages/*
    ├── store.tsx                          # [INATIVO] Store paralela com chave localStorage 'loja-zap-data'
    ├── types.ts                           # [INATIVO] Modelos paralelos (inclui variações e agendamento)
    ├── components/
    │   ├── admin/
    │   │   ├── AdminLayout.tsx            # [INATIVO] Layout admin da árvore paralela
    │   │   ├── AdminSidebar.tsx           # [INATIVO] Sidebar admin da árvore paralela
    │   │   └── VariationsEditor.tsx       # [INATIVO] Editor de grupos de variações/adicionais
    │   ├── store/
    │   │   ├── BannerCarousel.tsx         # [INATIVO] Carrossel de banners promocionais
    │   │   ├── CartDrawer.tsx             # [INATIVO] Gaveta lateral de carrinho/checkout com cupom, pontos e agendamento
    │   │   ├── ProductCard.tsx            # [INATIVO] Card de produto com estrelas e variações
    │   │   ├── ProductOptionsModal.tsx    # [INATIVO] Modal de escolha de variações/adicionais
    │   │   ├── StoreFooter.tsx            # [INATIVO] Rodapé paralelo com 5 cliques para /login
    │   │   └── StoreHeader.tsx            # [INATIVO] Cabeçalho paralelo com long-press para /login
    │   └── ui/
    │       ├── button.tsx                 # [INATIVO] Botão estilizado (tema vermelho)
    │       ├── card.tsx                   # [INATIVO] Card e subcomponentes
    │       ├── dialog.tsx                 # [INATIVO] Modal simples com Escape
    │       ├── input.tsx                  # [INATIVO] Input estilizado
    │       ├── select.tsx                 # [INATIVO] Select customizado via Context
    │       ├── sonner.tsx                 # [INATIVO] Stub vazio (retorna null)
    │       ├── switch.tsx                 # [INATIVO] Toggle switch acessível
    │       ├── textarea.tsx               # [INATIVO] Textarea estilizado
    │       ├── theme-toggle.tsx           # [ATIVO] Botão de alternância Claro/Escuro importado por App.tsx
    │       ├── toaster.tsx                # [INATIVO] Stub vazio (retorna null)
    │       └── tooltip.tsx                # [INATIVO] Pass-through wrapper
    └── pages/                             # [INATIVO] Páginas da árvore paralela
        ├── Login.tsx                      # [INATIVO] Login paralelo
        ├── NotFound.tsx                   # [INATIVO] Página 404
        ├── OrderTracking.tsx              # [INATIVO] Rastreio paralelo
        ├── Storefront.tsx                 # [INATIVO] Vitrine paralela
        └── admin/
            ├── Banners.tsx                # [INATIVO] Gestão de banners agendados
            ├── Categories.tsx             # [INATIVO] Gestão de categorias com emoji
            ├── Coupons.tsx                # [INATIVO] Gestão de cupons
            ├── Dashboard.tsx              # [INATIVO] Dashboard paralelo
            ├── Finance.tsx                # [INATIVO] Financeiro paralelo
            ├── Orders.tsx                 # [INATIVO] Pedidos em lista/modal
            ├── Products.tsx               # [INATIVO] Produtos com VariationsEditor
            ├── Reports.tsx                # [INATIVO] Relatórios de vendas (7d/30d/all) e mais vendidos
            └── Settings.tsx               # [INATIVO] Configurações com grade de horários semanal
```

### Quando mexer em cada arquivo principal
- **Rotas, proteção de acesso ou cabeçalho do admin:** `App.tsx`.
- **Tipos compartilhados e contratos SaaS:** `packages/shared-types/domain.ts` e `packages/shared-types/saas.ts` (`types.ts` na raiz apenas re-exporta).
- **Regras comerciais puras e validações:** `packages/business-rules/*` e `packages/validation/index.ts`.
- **Persistência local, repositórios e cliente HTTP/Supabase:** `src/services/storage/localStorageAdapter.ts`, `src/services/repositories/*`, `src/services/api/httpClient.ts` e `src/lib/supabase.ts`.
- **Estado global, sincronização entre abas e notificações de pedido:** `store.tsx`.
- **Experiência do cliente na loja ou checkout:** `views/Storefront.tsx`, `components/StoreHeader.tsx`, `components/StoreFooter.tsx` e `components/Receipt.tsx`.
- **Notificações de novos pedidos no admin:** `components/admin/AdminOrderToast.tsx`, `store.tsx` e `App.tsx`.
- **Telas específicas do admin:** respectivo arquivo em `views/Admin*.tsx` ou `views/VisualEditor.tsx`.
- **Identidade base do painel admin:** `components/admin/AdminUI.tsx`, `components/admin/AdminSidebar.tsx` e regras `.dark` em `index.html`.
- **Tema claro/escuro do admin:** `src/contexts/ThemeContext.tsx` e `src/components/ui/theme-toggle.tsx`.
- **Futura API Express e políticas de acesso:** `server/app.ts`, `server/modules/*`, `server/middleware/*`, `server/policies/*` e `server/integrations/supabaseAdmin.ts`.
- **Documentação de camadas e transição:** `docs/ARCHITECTURE.md` e `about.md`.

---

## 4. Como o app funciona (arquitetura)

### Fluxo geral de inicialização (Boot)
1. O navegador carrega `index.html`, que injeta o Tailwind CDN, as fontes Google (`DM Sans`) e CDNFonts (`Cal Sans`), as regras globais de dark mode e carrega o módulo `/index.tsx`.
2. `index.tsx` localiza `#root` e monta `<React.StrictMode><App /></React.StrictMode>` a partir de `./App.tsx`.
3. `App.tsx` envolve toda a aplicação na seguinte hierarquia de providers:
   ```text
   AppProvider (store.tsx)
     └── ThemeProvider (src/contexts/ThemeContext.tsx)
           └── HashRouter (react-router-dom)
                 ├── Routes (rotas públicas e protegidas)
                 └── AdminToastBridge (renderiza AdminOrderToast em rotas /admin/* autenticadas)
   ```
4. Ao inicializar, `AppProvider` lê cada fatia de estado do `localStorage` por meio de `localStorageAdapter` (`src/services/storage/localStorageAdapter.ts`) usando as chaves centralizadas em `STORAGE_KEYS` (`zap_*`). Caso ainda não existam dados salvos, utiliza os dados iniciais embutidos (`INITIAL_SETTINGS`, `INITIAL_PRODUCTS`, `INITIAL_CATEGORIES`, e arrays vazios para `orders`, `coupons`, `reviews` e `customerPoints`). Regras puras (pontos de fidelidade, geração de código `PED-*` e média de avaliações) são delegadas a `packages/business-rules/`.
5. Um `useRef` (`knownOrderIdsRef`) registra todos os IDs de pedidos já existentes no carregamento inicial para evitar disparar toasts para pedidos antigos.

### Comunicação entre componentes e gerenciamento de estado
- Toda comunicação de dados globais ocorre via `useAppContext()` (`store.tsx`), sem props drilling profundo.
- O estado de tema (`light` / `dark`) é isolado em `useTheme()` (`src/contexts/ThemeContext.tsx`).
- Estados puramente visuais e formulários (busca, categoria ativa, produto selecionado, aba ativa, rascunho do editor visual, modais abertos) ficam em `useState` local dentro de cada tela.
- Exceção especial: `views/VisualEditor.tsx` mantém um estado `draft: StoreSettings` e passa `previewSettings={draft}` como prop para `views/Storefront.tsx`, permitindo pré-visualização ao vivo sem salvar no `localStorage` até o clique em **Publicar alterações**.

### Persistência de dados (`localStorage`) e sincronização entre abas
Cada entidade ativa é persistida em sua própria chave no `localStorage` através de efeitos `useEffect` dedicados em `store.tsx`, usando `setLocal` com guarda de igualdade (`localStorage.getItem(key) !== serialized`) para evitar escritas redundantes e loops entre abas:

| Chave `localStorage` | Conteúdo persistido | Escopo |
|---|---|---|
| `zap_admin_auth` | `'true'` quando autenticado | Sessão admin |
| `zap_settings` | Objeto `StoreSettings` completo (inclui `banners` e `businessHours`) | Loja e aparência |
| `zap_products` | Array `Product[]` (inclui imagens em base64 ou URL) | Cardápio |
| `zap_categories` | Array `Category[]` | Categorias |
| `zap_orders` | Array `Order[]` | Pedidos |
| `zap_coupons` | Array `Coupon[]` | Cupons |
| `zap_reviews` | Array `Review[]` | Avaliações |
| `zap_points` | Array `CustomerPoints[]` | Fidelidade |
| `zap_admin_order_sound` | `'true'` ou `'false'` | Preferência de som de alerta no admin |
| `admin-theme` | `'light'` ou `'dark'` | Tema do painel admin (`ThemeContext.tsx`) |

**Sincronização em tempo real entre abas:**
- `store.tsx` registra um listener `window.addEventListener('storage', handleStorage)`.
- Quando uma aba (ex.: cliente na vitrine `/`) grava um novo pedido em `zap_orders`, qualquer outra aba aberta no painel admin recebe o evento `storage`, compara os IDs recebidos com `knownOrderIdsRef`, atualiza `orders` em memória e enfileira os pedidos inéditos em `orderNotifications`.
- A fila `orderNotifications` alimenta `AdminOrderToast`, que exibe o card animado, toca um aviso sonoro sintetizado via Web Audio API (se `orderSoundEnabled === true`), mostra contagem regressiva de 10s (pausável no hover) e oferece ações rápidas (**Aceitar e preparar** e **Ver pedidos**).
- Também sincroniza `zap_points` quando alterado em outra aba.

### Autenticação
- Implementada localmente em `store.tsx` (`login(u, p)` e `logout()`).
- Valida usuário e senha contra valores fixos no próprio cliente (credenciais omitidas nesta documentação por política de segurança; o acesso de desenvolvimento está documentado em `README.md`).
- Persiste a sessão via `localStorage.setItem('zap_admin_auth', 'true')`.
- Rotas administrativas são protegidas pelo wrapper `<ProtectedRoute>`, que redireciona para `/admin/login` caso `isLoggedIn` seja `false`.
- **Não há criptografia, JWT, expiração de sessão nem controle de múltiplos usuários/papéis.**

### Chamadas de API e tratamento de erros
- **Não há chamadas HTTP/REST ou GraphQL a APIs de backend** no código ativo. `supabase.ts` está desativado (`null`).
- A única comunicação externa disparada pelo app é a abertura de links do WhatsApp (`https://wa.me/${settings.whatsapp}?text=...` via `window.open(..., '_blank')`) e carregamento de imagens externas (Unsplash / URLs inseridas pelo usuário) e fontes/CDN.
- **Tratamento de erros atual:**
  - `getLocal` em `store.tsx` encapsula `JSON.parse` em `try/catch`, retornando `defaultValue` em caso de JSON corrompido.
  - O listener `storage` encapsula `JSON.parse` em `try/catch` ignorando payloads malformados.
  - `playOrderChime` em `AdminOrderToast.tsx` usa `try/catch` para falhas ou bloqueio de autoplay da Web Audio API.
  - Formulários (`Login`, `Storefront`, `AdminProducts`, `AdminCategories`, `AdminCoupons`, `AdminSettings`, `VisualEditor`) ainda utilizam `alert()` e `confirm()` nativos do navegador para validações, sucesso e confirmações.

### Fluxos principais ponta a ponta
1. **Fluxo de compra do cliente:**
   Vitrine (`/`) → busca/filtro por categoria ou preço máximo → clique no card do produto → tela interna `product-detail` → escolhe quantidade → **Adicionar à Sacola** → modal "Adicionado!" → **Ver Minha Sacola** (`checkout`, etapa `bag`) → ajusta quantidades/remove itens → **Ir para Entrega** (`checkout`, etapa `form`) → escolhe Delivery ou Retirada, preenche nome/WhatsApp/endereço e forma de pagamento → confere pré-visualização em `<Receipt />` → clica **Finalizar Pedido** → overlay de 2s → abre link `wa.me` com mensagem formatada → `createOrder()` salva pedido em `zap_orders`, acumula pontos em `zap_points` (se fidelidade ativa e telefone preenchido) e enfileira notificação → limpa carrinho e retorna ao catálogo.
2. **Fluxo de recebimento e atendimento no admin:**
   Novo pedido chega (por outra aba via `storage` event, pela mesma aba após compra na loja ou pelo botão **Simular pedido** em `AdminOrders`) → `AdminOrderToast` desliza no canto inferior direito com som opcional → badge verde na sidebar em **Pedidos** incrementa → operador clica em **Aceitar e preparar** diretamente no toast (move status para `Em Preparação`) ou em **Ver pedidos** → gerencia o avanço das colunas no Kanban (`Novo` → `Em Preparação` → `Saiu para Entrega` → `Concluído` ou `Cancelado`).
3. **Fluxo de rastreio e avaliação pelo cliente:**
   Admin abre **Rastreio** (`/admin/tracking`) → copia link `#/pedido/:id` → cliente acessa `#/pedido/:id` → vê timeline de 4 etapas, itens e pontos ganhos → quando status é `Concluído`, pode avaliar cada produto (1 a 5 estrelas + comentário), salvando em `zap_reviews` e exibindo em `/admin/reviews`.

---

## 5. Telas do app

Abaixo estão documentadas **todas as 16 telas ativas** montadas em `App.tsx`, seguidas de um resumo das telas inativas em `src/pages/`.

### 5.1 Vitrine Pública (`Storefront`)
- **Arquivo:** `views/Storefront.tsx` (rota `/`, também usada em modo preview em `views/VisualEditor.tsx`)
- **Objetivo:** Exibir o catálogo da loja, detalhes do produto, sacola e checkout integrado ao WhatsApp.
- **Sub-visualizações internas (estado `view`):**
  1. **`catalog` (padrão):**
     - Carrossel automático de banners (troca a cada 5s quando há mais de 1 banner).
     - Seção "Cardápio" com pills horizontais de categorias (`Tudo` + categorias ativas).
     - Grade responsiva (`2` a `5` colunas) de cards de produto com foto, badge `Oferta`, título e preço (`p.price`).
     - Estado vazio com emoji `🔍`, mensagem "Nenhum item encontrado" e botão **Resetar Filtros**.
  2. **`product-detail`:**
     - Botão **Voltar ao Cardápio**, imagem principal quadrada, badge da categoria, nome, descrição, seletor de quantidade (`-` / `+`), cálculo do total do item (`selectedProduct.price * detailQty`) e botão **Adicionar à Sacola**.
  3. **`checkout`:**
     - Stepper de 2 passos: **1. Sacola** (`bag`) e **2. Finalizar** (`form`).
     - Passo `bag`: cards empilhados no mobile e tabela no desktop com foto, nome, controle de quantidade, subtotal do item e botão excluir; barra escura com Subtotal Geral e botão **Ir para Entrega**; estado vazio com emoji `🛍️` e botão **Explorar Cardápio**.
     - Passo `form`: grade 2 colunas — à esquerda formulário (Delivery vs Retirada, Nome Completo, WhatsApp, Endereço condicional para delivery, Forma de pagamento: `Dinheiro`, `Pix`, `Cartão`); à direita pré-visualização fixa em `<Receipt />` contendo o botão **Finalizar Pedido**.
- **Modais e overlays:**
  - Overlay fullscreen "Finalizando Pedido..." com spinner durante delay simulado de 2 segundos (`isFinalizing`).
  - Modal **Filtrar Preço** (`isFiltersModalOpen`) com slider de `R$ 0,00` a `R$ 1.000,00` (passo `5`), botões **Aplicar Filtros** e **Limpar Todos**.
  - Modal de sucesso **Adicionado!** (`isSuccessModalOpen`) com botões **Continuar Comprando** e **Ver Minha Sacola**.
  - *Nota de bug existente:* `isHoursModalOpen` existe como estado e é disparado pelo botão "Ver Todos os Horários" no `StoreFooter`, mas o JSX do modal de horários não está renderizado em `views/Storefront.tsx`.
- **Origem dos dados:** `useAppContext()` (`settings`, `products`, `categories`, `cart`) ou `previewSettings` quando montada dentro do `VisualEditor`.
- **Navegação de saída:** Links do cabeçalho/rodapé, redirecionamento secreto (5 cliques no logo ZapStore no rodapé → `/admin/login`), abertura externa do WhatsApp (`wa.me`).

### 5.2 Login Administrativo (`Login`)
- **Arquivo:** `views/Login.tsx` (rota `/admin/login`)
- **Objetivo:** Autenticar o administrador para acesso às rotas `/admin/*`.
- **Elementos de UI:** Card centralizado com logo/inicial da loja na cor primária, nome da loja, campos **Usuário** e **Senha**, botão **Acessar painel** e link **Voltar para a loja**.
- **Ações e estados:** Submit chama `login(user, pass)`; em sucesso navega para `/admin`; em erro dispara `alert('Credenciais inválidas!')`. Não possui estado de carregamento.
- **Origem dos dados:** `settings` e `login` de `useAppContext()`.
- **Navegação:** `/admin` (sucesso) ou `/` (botão voltar).

### 5.3 Rastreio Público do Pedido (`OrderTracking`)
- **Arquivo:** `views/OrderTracking.tsx` (rota `/pedido/:id`)
- **Objetivo:** Permitir ao cliente acompanhar o andamento de um pedido específico pelo ID e avaliar os produtos após conclusão.
- **Elementos de UI:** Cabeçalho com logo/nome da loja, card com `#ID` e data/hora, timeline vertical de 4 etapas (`Recebido`, `Em preparação`, `Saiu para entrega`, `Concluído`) ou alerta vermelho de pedido cancelado, lista de itens e total, bloco condicional **Avalie os produtos** (apenas quando `CONCLUIDO`, com seleção de 1–5 estrelas e comentário) e banner amarelo de pontos ganhos (quando `pointsEarned > 0`).
- **Estados:** Pedido não encontrado (card centralizado com link para `/`), pedido em andamento, cancelado, concluído (com formulário inline de avaliação por produto).
- **Origem dos dados:** `useParams().id`, `orders`, `settings`, `addReview`, `getProductRating`.
- **Navegação:** Link para `/` quando o pedido não é encontrado.

### 5.4 Dashboard Administrativo (`AdminDashboard`)
- **Arquivo:** `views/AdminDashboard.tsx` (rota `/admin`)
- **Objetivo:** Visão geral rápida das métricas da loja, últimos pedidos e atalhos operacionais.
- **Elementos de UI:**
  - `PageHeader` com saudação contendo `settings.name`.
  - 4 cards KPI: **Vendas** (soma de `totalValue` de pedidos `CONCLUIDO`), **Pedidos novos**, **Produtos** e **Categorias**.
  - Card **Últimos pedidos** (até 5 registros clicáveis com cliente, qtd de itens, data, `Badge` de status e valor) + botão **Ver todos**.
  - Card **Atalhos** (`Editor visual`, `Novo produto`, `Cupons`, `Configurações`) + indicador de **Cupons ativos / total**.
- **Estados:** Vazio ("Nenhum pedido ainda.") ou populado.
- **Origem dos dados:** `orders`, `products`, `categories`, `coupons`, `settings`.
- **Navegação:** `/admin/orders`, `/admin/editor`, `/admin/products?action=new`, `/admin/coupons`, `/admin/settings`.

### 5.5 Gestão de Pedidos (`AdminOrders`)
- **Arquivo:** `views/AdminOrders.tsx` (rota `/admin/orders`)
- **Objetivo:** Gerenciar pedidos em um quadro Kanban por status em tempo real.
- **Elementos de UI:**
  - `PageHeader` com botões **Simular pedido** (cria um pedido de exemplo com produtos da loja e dispara o toast) e **Limpar tudo** (pede confirmação via `window.confirm`).
  - 5 colunas roláveis horizontalmente: `Novo`, `Em Preparação`, `Saiu para Entrega`, `Concluído` e `Cancelados` (com contador em cada cabeçalho).
  - Card de pedido: nome do cliente, `#id`, `totalValue`, lista de itens (`qtd× nome`), botão **Avançar** (move para o próximo status), botão `X` (cancela), horário; na coluna `Cancelados`, botão **Reativar** (volta para `Novo`).
- **Estados:** Vazio por coluna ("Sem pedidos") ou lista de cards.
- **Origem dos dados:** `orders`, `products`, `settings`, `createOrder`, `updateOrderStatus`, `clearOrders`.
- **Navegação:** Permanece na tela; navegação global pela sidebar/header.

### 5.6 Gestão de Produtos (`AdminProducts`)
- **Arquivo:** `views/AdminProducts.tsx` (rota `/admin/products`, suporta `?action=new`)
- **Objetivo:** Listar, filtrar, criar, editar e excluir produtos do cardápio.
- **Modos (`list` e `form`):**
  - **Lista:** `PageHeader` com botão **Novo produto**, barra de filtro (busca por nome + select de categoria), tabela responsiva (foto, nome/SKU, categoria, preço normal ou promocional riscado, badge `Oferta`/`Ativo`, botões editar e excluir com `confirm()`). Estado vazio com ícone de pacote.
  - **Formulário:** Overlay de salvamento (`isSaving`), banner inline de erros de validação, botão **Voltar**, upload de **Capa do produto** (`FileReader` → base64), upload múltiplo de **Galeria** com remoção por item, campos Nome*, Categoria, Marca, Fabricante, Preço*, Referência/SKU, Selo destaque (`badgeText`, ex.: `Últimas unidades`), toggle **Em estoque** (`inStock`), Descrição, toggle **Oferta especial** com campo de preço promocional condicional, editor visual completo de **Variações e Cores** (`components/admin/ProductVariationsEditor.tsx` com presets de 1 clique: Cor com bolinhas, Tamanho P/M/G/GG, Sabor com cor, Peso/Volume e grupo personalizado; modo de exibição `color_swatch` vs `buttons`; seletor nativo + 12 cores rápidas; preço extra, SKU e estoque por opção; prévia ao vivo) e modal de confirmação de exclusão (sem `window.alert`/`window.confirm`). A tabela também exibe contagem de variações e bolinhas de cor cadastradas.
- **Origem dos dados:** `products`, `categories`, `saveProduct`, `deleteProduct`.
- **Navegação:** Alterna entre `/admin/products` e `/admin/products?action=new`.

### 5.7 Gestão de Categorias (`AdminCategories`)
- **Arquivo:** `views/AdminCategories.tsx` (rota `/admin/categories`, suporta `?action=new`)
- **Objetivo:** Criar, ordenar, ativar/desativar, editar e excluir categorias de produtos.
- **Modos (`list` e `form`):**
  - **Lista:** Tabela com posição (`order_index`), nome, status (`Público` / `Privado`), botões editar e excluir. Estado vazio ("Nenhuma categoria.").
  - **Formulário:** Campos Nome*, Posição na loja (`number`), seletor booleano "Visível na loja?" (`Sim` / `Não`), botões Cancelar e Cadastrar/Atualizar.
- **Origem dos dados:** `categories`, `saveCategory`, `deleteCategory`.
- **Navegação:** `/admin/categories` e `/admin/categories?action=new`.

### 5.8 Cupons de Desconto (`AdminCoupons`)
- **Arquivo:** `views/AdminCoupons.tsx` (rota `/admin/coupons`)
- **Objetivo:** Cadastrar, editar e excluir cupons de desconto.
- **Elementos de UI:** Tabela com Código, Nome, Desconto (`%` ou `R$`), Quantidade, Usos (`Badge`), Validade e ações (editar/excluir). Modal de criação/edição com campos Nome, Código* (convertido para maiúsculas), Descrição, Tipo (`percentage` | `fixed`), Valor*, Quantidade, Validade (data) e Hora.
- **Estados:** Vazio ("Nenhum cupom cadastrado."), modal aberto/fechado.
- **Origem dos dados:** `coupons`, `saveCoupon`, `deleteCoupon`.

### 5.9 Galeria de Banners (`AdminGallery`)
- **Arquivo:** `views/AdminGallery.tsx` (rota `/admin/gallery`)
- **Objetivo:** Adicionar (por URL) e remover banners exibidos no carrossel da vitrine.
- **Elementos de UI:** Campo de texto para URL da imagem + botão **Adicionar**; grade responsiva de miniaturas quadradas com overlay de botão excluir (`Trash2`) no hover. Estado vazio ("Nenhum banner adicionado.").
- **Origem dos dados:** `settings.banners` e `saveSettings`.

### 5.10 Programa de Fidelidade (`AdminLoyalty`)
- **Arquivo:** `views/AdminLoyalty.tsx` (rota `/admin/loyalty`)
- **Objetivo:** Configurar regras de pontuação por compra e gerenciar manualmente o saldo de pontos dos clientes.
- **Elementos de UI:** Card de configuração (checkbox Ativado/Desativado, Pontos por R$ 1,00, Valor de cada ponto em R$, botão **Salvar**), 2 KPIs (**Clientes com pontos** e **Pontos em circulação**), lista de clientes ordenada por saldo com busca por nome/telefone e controles inline `+` / `-` para ajustar pontos manualmente (`adjustCustomerPoints`).
- **Estados:** Vazio ("Nenhum cliente registrou pontos ainda.") ou edição inline de ajuste de pontos por cliente.
- **Origem dos dados:** `settings`, `saveSettings`, `customerPoints`, `adjustCustomerPoints`.

### 5.11 Avaliações (`AdminReviews`)
- **Arquivo:** `views/AdminReviews.tsx` (rota `/admin/reviews`)
- **Objetivo:** Visualizar médias por produto, moderar/excluir comentários e cadastrar avaliações manualmente.
- **Elementos de UI:** Botão **Nova** (abre formulário inline com Select de produto, Nome do cliente, seletor interativo de 1–5 estrelas e Comentário), card **Resumo por produto** (lista produtos avaliados com estrelas e média) e feed de cards de comentários com botão excluir.
- **Estados:** Formulário recolhido/expandido, estados vazios para resumo e comentários.
- **Origem dos dados:** `reviews`, `products`, `addReview`, `deleteReview`, `getProductRating`.

### 5.12 Financeiro (`AdminFinance`)
- **Arquivo:** `views/AdminFinance.tsx` (rota `/admin/finance`)
- **Objetivo:** Controlar valores recebidos, a receber e faturamento por forma de pagamento, permitindo dar baixa de pagamento em cada pedido.
- **Elementos de UI:** 3 cards KPI (**Recebido** em verde, **A receber** em âmbar, **Por forma de pagamento** agrupando pedidos pagos), filtros em abas (`Todos`, `A receber`, `Pagos`) e lista de pedidos com botão **Pago** (`updateOrderPayment(id, 'paid')`) ou badge verde `Pago`.
- **Estados:** Lista filtrada ou vazia ("Nenhum pedido").
- **Origem dos dados:** `orders`, `updateOrderPayment`.

### 5.13 Rastreio de Pedidos (`AdminTracking`)
- **Arquivo:** `views/AdminTracking.tsx` (rota `/admin/tracking`)
- **Objetivo:** Listar pedidos em andamento (excluindo `Concluído` e `Cancelado`) para compartilhamento rápido do link de acompanhamento com o cliente.
- **Elementos de UI:** Lista de pedidos com nome, badge de status, URL completa (`${origin}${pathname}#/pedido/${id}`), botão **Copiar** (feedback temporário "Copiado" por 1,5s via `navigator.clipboard.writeText`) e botão abrir em nova aba (`ExternalLink`).
- **Estados:** Vazio ("Nenhum pedido em andamento."), feedback de cópia por ID.
- **Origem dos dados:** `orders`.
- **Navegação:** Abre `#/pedido/:id` em nova aba.

### 5.14 Configurações da Loja (`AdminSettings`)
- **Arquivo:** `views/AdminSettings.tsx` (rota `/admin/settings`)
- **Objetivo:** Editar todas as configurações cadastrais, visuais, financeiras, logísticas e de contato da loja.
- **Elementos de UI:** `PageHeader` com botão **Salvar alterações**, menu lateral/horizontal de **6 abas**:
  1. **Geral:** Nome, Descrição, Segmento, Subdomínio (`.lojazap.com`), CEP, Número, Bairro, Rua, Estado (opções fixas: Pernambuco, Paraíba, Ceará, São Paulo), Cidade (opções fixas: Catende, Recife, Olinda), toggle "Exibir endereço no rodapé?".
  2. **Aparência:** Upload de Logo (base64), upload de Capa (base64), color picker de Cor primária e Layout dos produtos (`Grade` | `Lista`).
  3. **Pagamento:** Pedido mínimo (R$), toggles Aceita dinheiro, Aceita débito (+ bandeiras), Aceita PIX (+ chave e tipo).
  4. **Entrega:** Modo de exibição de horários (`Apenas texto`, `Diário`, `Aberto 24h`), toggles Faz delivery e Permite retirada no balcão.
  5. **Contato:** WhatsApp, E-mail, Instagram, Facebook, Google Analytics ID, Facebook Pixel ID e HTML adicional.
  6. **Responsável:** Nome completo, Data de nascimento, Tipo de documento (`CPF` | `CNPJ`) e Número do documento.
- **Estados:** Salvando (`isSaving`), feedback via `alert()`.
- **Origem dos dados:** `settings`, `saveSettings`.

### 5.15 Meu Plano (`AdminPlan`)
- **Arquivo:** `views/AdminPlan.tsx` (rota `/admin/plan` — *nota: não há link na sidebar atual para esta rota, embora a rota exista em `App.tsx`*)
- **Objetivo:** Exibir informações do plano SaaS contratado.
- **Elementos de UI:** Breadcrumb, card "Plano atual" com Status (`Ativo`), Expiração (`30 dias`), lista estática de 6 recursos (`Limite de produtos: 999`, `Pedidos ilimitados`, `Categorias ilimitadas`, `Marketplace`, `Variação de produtos`, `Banners`) e botão **Contratar novo** (sem ação `onClick` implementada).
- **Origem dos dados:** Dados estáticos hardcoded no componente.
- **Navegação:** Clique no ícone `🏠` do breadcrumb navega para `/admin`.

### 5.16 Editor Visual (`VisualEditor`)
- **Arquivo:** `views/VisualEditor.tsx` (rota `/admin/editor` — tela cheia fora do `AdminLayout`)
- **Objetivo:** Permitir personalizar o design da loja com pré-visualização ao vivo lado a lado.
- **Elementos de UI:**
  - Sidebar esquerda (320px) com botão **Fechar** (`/admin`), 4 abas:
    - **Geral:** Nome da loja, Logo URL, WhatsApp.
    - **Estilo:** Fonte principal (`Inter`, `Poppins`, `Roboto`, `Montserrat`, `Open Sans`), Cor principal, Cor do texto, sliders de arredondamento de botões (`0–30px`) e cards (`0–40px`).
    - **Banners:** Upload de imagem (base64) com lista de miniaturas e botão excluir.
    - **Layout:** Seletor visual `Grade` vs `Lista`.
  - Rodapé fixo com botão **Publicar alterações**.
  - Área direita: moldura em escala (`scale-95`, borda escura simulando dispositivo) renderizando `<Storefront previewSettings={draft} />`.
- **Origem dos dados:** `settings`, `saveSettings`.
- **Navegação:** `/admin` ao clicar em Fechar.

### 5.17 Resumo das telas da árvore paralela INATIVA (`src/pages/*`)
Não estão montadas em runtime, mas existem no repositório com implementações alternativas:
- `src/pages/Storefront.tsx` (vitrine com `BannerCarousel`, `ProductCard`, `ProductOptionsModal` e `CartDrawer`), `src/pages/Login.tsx`, `src/pages/OrderTracking.tsx`, `src/pages/NotFound.tsx`;
- `src/pages/admin/{Dashboard,Products,Categories,Orders,Coupons,Reports,Banners,Finance,Settings}.tsx` (destaque: `Reports.tsx` com relatórios de 7d/30d/all e ranking de mais vendidos, e `Products.tsx` com `VariationsEditor` — recursos ainda inexistentes na árvore ativa).

---

## 6. Rotas e navegação

A aplicação ativa utiliza **`BrowserRouter`** (`react-router-dom`) em `App.tsx` (URLs limpas no formato `/caminho`, com fallback SPA suportado por `server.ts`, `vercel.json` e `netlify.toml`).

| Caminho | Tela / Componente | Wrapper / Layout | Acesso | Parâmetros / Query | Observações e redirecionamentos |
|---|---|---|---|---|---|
| `/` | `RootEntry` (`LandingPage` em hosts da plataforma ou `TenantStorefront mode="host"` em domínios próprios) | `PublicSiteLayout` (Landing) | Pública | — | Página comercial de vendas do SaaS na plataforma; domínios customizados de lojistas continuam resolvendo diretamente para sua vitrine |
| `/termos` | `LegalTerms` | `PublicSiteLayout` | Pública | — | Termos de Uso do SaaS ZapStore |
| `/privacidade` | `LegalPrivacy` | `PublicSiteLayout` | Pública | — | Política de Privacidade e conformidade LGPD (Lei nº 13.709/2018) |
| `/suporte` | `SupportCenter` | `PublicSiteLayout` | Pública | `#contato`, `#lgpd` | Central de Ajuda pesquisável + formulário validado de suporte e canal DPO/LGPD |
| `/pedido/:id` | `OrderTracking` | Nenhum | Pública | `:id` (ID do pedido) | Mostra "Pedido não encontrado" se o ID não existir no `localStorage` |
| `/admin/login` | `Login` | Nenhum | Pública | — | Login oficial via Supabase Auth (e-mail/senha, criar conta, esqueci minha senha) + modo legado temporário; inclui links para `/`, `/termos`, `/privacidade` e `/suporte` |
| `/admin/reset-password` | `ResetPassword` | Nenhum | Pública (link de recuperação) | — | Redefinição de senha disparada pelo link oficial de recuperação do Supabase Auth |
| `/admin` | `AdminDashboard` | `ProtectedRoute(store:read)` + `AdminLayout` | Protegida (RBAC) | — | Restaura sessão Supabase Auth, exige associação a loja (ou exibe onboarding) e redireciona para `/admin/login` se não autenticado |
| `/admin/orders` | `AdminOrders` | `ProtectedRoute(orders:read)` + `AdminLayout` | Protegida (RBAC) | — | Quadro Kanban de pedidos |
| `/admin/tracking` | `AdminTracking` | `ProtectedRoute(orders:read)` + `AdminLayout` | Protegida (RBAC) | — | Links `/loja/:slug/pedido/:id` |
| `/admin/products` | `AdminProducts` | `ProtectedRoute(catalog:read)` + `AdminLayout` | Protegida (RBAC) | `?action=new` | Abre formulário de novo produto quando `action=new` |
| `/admin/categories` | `AdminCategories` | `ProtectedRoute(catalog:read)` + `AdminLayout` | Protegida (RBAC) | `?action=new` | Abre formulário de nova categoria quando `action=new` |
| `/admin/coupons` | `AdminCoupons` | `ProtectedRoute(catalog:write)` + `AdminLayout` | Protegida (RBAC) | — | Cupons em tabela + modal |
| `/admin/gallery` | `AdminGallery` | `ProtectedRoute(catalog:write)` + `AdminLayout` | Protegida (RBAC) | — | Banners por URL |
| `/admin/loyalty` | `AdminLoyalty` | `ProtectedRoute(settings:write)` + `AdminLayout` | Protegida (RBAC) | — | Fidelidade e pontos |
| `/admin/reviews` | `AdminReviews` | `ProtectedRoute(store:read)` + `AdminLayout` | Protegida (RBAC) | — | Avaliações de produtos |
| `/admin/finance` | `AdminFinance` | `ProtectedRoute(finance:read)` + `AdminLayout` | Protegida (RBAC) | — | Controle de recebimentos |
| `/admin/branding` | `AdminBranding` | `ProtectedRoute(settings:write)` + `AdminLayout` | Protegida (RBAC) | — | Identidade visual da loja (cores, fonte permitida, upload logo/favicon no Supabase Storage e domínios/DNS TXT) |
| `/admin/team` | `AdminTeam` | `ProtectedRoute(team:read)` + `AdminLayout` | Protegida (RBAC) | — | Associação de usuários a estabelecimentos (`store_members`), gestão de papéis e criação de novas lojas |
| `/admin/settings` | `AdminSettings` | `ProtectedRoute(settings:write)` + `AdminLayout` | Protegida (RBAC) | — | 6 abas de configuração |
| `/admin/plan` | `AdminPlan` | `ProtectedRoute(settings:read)` + `AdminLayout` | Protegida (RBAC) | — | Sem link na `AdminSidebar`, acessível via URL direta |
| `/admin/platform/stores` | `<Navigate to="/super-admin/stores" />` | Redirecionamento | — | — | Compatibilidade retroativa: direciona para a gestão global isolada no Super Admin |
| `/admin/editor` | `VisualEditor` | `ProtectedRoute(settings:write)` | Protegida (RBAC) | — | Tela cheia; ainda exibe `AdminOrderToast` via `AdminToastBridge` |
| `/loja/:slug` | `TenantStorefront` | Nenhum | Pública | `:slug` | Vitrine pública Multi-Tenant com identidade visual dinâmica carregada do backend/PostgreSQL |
| `/cadastrar-loja` | `StoreSignup` | Nenhum | Pública | `?plano=` | Autocadastro comercial de empresas (criação de conta + onboarding atômico da loja) com pré-seleção de plano via query string e links para `/termos`, `/privacidade` e `/suporte` |
| `/ativar-loja` | `ActivateStoreInvite` | Nenhum | Pública (token) | `?token=` | Ativação segura de proprietário convidado por cadastro manual (token SHA-256 de uso único) |
| `/super-admin` | `SuperAdminDashboard` | `SuperAdminRoute` + `SuperAdminLayout` | Exclusiva `platform_owner` | — | Dashboard global em tempo real (total, ativas, trial/pendentes, suspensas/canceladas, usuários, domínios, planos e auditoria) |
| `/super-admin/stores` | `SuperAdminStores` | `SuperAdminRoute` + `SuperAdminLayout` | Exclusiva `platform_owner` | — | Listagem, busca, filtros, cadastro manual e controle de status das lojas |
| `/super-admin/stores/:storeId` | `SuperAdminStoreDetail` | `SuperAdminRoute` + `SuperAdminLayout` | Exclusiva `platform_owner` | `:storeId` | Detalhes, edição cadastral/plano, ciclo de vida, identidade visual, domínios, equipe e convites |
| `/super-admin/users` | `SuperAdminUsers` | `SuperAdminRoute` + `SuperAdminLayout` | Exclusiva `platform_owner` | — | Gestão de usuários reais, papéis globais (`platform_support`/`platform_owner`) e vínculos em lojas |
| `/super-admin/plans` | `SuperAdminPlans` | `SuperAdminRoute` + `SuperAdminLayout` | Exclusiva `platform_owner` | — | Visão geral dos planos e gestão manual de ativação/cobrança por loja |
| `/super-admin/settings` | `SuperAdminSettings` | `SuperAdminRoute` + `SuperAdminLayout` | Exclusiva `platform_owner` | — | Configurações gerais da plataforma (`public.platform_settings` sob RLS) |
| `/super-admin/audit-logs` | `SuperAdminAuditLogs` | `SuperAdminRoute` + `SuperAdminLayout` | Exclusiva `platform_owner` | — | Histórico imutável de ações administrativas (`public.platform_audit_logs`) |
| `*` | `<Navigate to="/" />` | Nenhum | Pública | — | Qualquer rota inexistente redireciona para a vitrine `/` |

---

## 7. Componentes reutilizáveis

### 7.1 Componentes ativos (usados pela árvore principal)

| Componente | Arquivo | Props principais | Onde é usado | O que renderiza |
|---|---|---|---|---|
| **StoreHeader** | `components/StoreHeader.tsx` | `store`, `cartCount`, `onOpenCart`, `onOpenMenu`, `onOpenFilters`, `searchQuery`, `setSearchQuery`, `onSelectCategory` | `views/Storefront.tsx` | Top bar com pedido mínimo e status "Aberto", barra central com logo, busca (desktop e mobile expansível), botão de filtros, botão sacola com contador, nav bar desktop com dropdown de categorias e drawer lateral mobile |
| **StoreFooter** | `components/StoreFooter.tsx` | `store`, `onOpenHours` | `views/Storefront.tsx` | Rodapé em 4 colunas (navegação, selo SSL, atendimento WhatsApp/email/subdomínio, horário do dia + botão ver horários, ícones de pagamento, redes sociais), dados legais e botão secreto "ZapStore." (5 cliques em até 2s redireciona para `/admin/login`) |
| **Receipt** | `components/Receipt.tsx` | `storeName`, `logoUrl?`, `storeInfo?`, `unit?`, `orderId?`, `createdAt?`, `status`, `items`, `subtotal`, `discount?`, `surcharge?`, `deliveryFee?`, `total`, `paymentMethod`, `paymentStatus`, `paidValue?`, `change?`, `method?`, `qrUrl?`, `accentColor?`, `children?` | `views/Storefront.tsx` (etapa `form` do checkout) | Comprovante estilizado em papel creme (`#fffdf7`) com relógio ao vivo quando rascunho, fuso horário, tabela de itens, resumo financeiro, pagamento, área de ações (`children`), QR Code opcional (`QRCodeSVG`) e hash de autenticação FNV-1a |
| **AdminSidebar** / **MobileSidebar** | `components/admin/AdminSidebar.tsx` | `MobileSidebar`: `{ open, onClose }`; `AdminSidebar`: nenhuma | `App.tsx` (`AdminLayout`) | Menu lateral fixo (desktop `240px`) e drawer mobile com logo da loja, 12 links de navegação, badge verde com contagem de pedidos `NOVO` no item **Pedidos**, link **Ver loja** e botão **Sair** |
| **AdminOrderToast** | `components/admin/AdminOrderToast.tsx` | Nenhuma (consome `useAppContext` e `useTheme`) | `App.tsx` (`AdminToastBridge`) | Pilha animada fixa no canto inferior direito (`max 4` visíveis + botão "Dispensar todos") para cada pedido recém-chegado, com barra de progresso de 10s (pausa no hover), alerta sonoro Web Audio API, badges de modalidade/pagamento/itens, preview dos produtos e ações **Aceitar e preparar** e **Ver pedidos** |
| **AdminUI** (`Card`, `PageHeader`, `Button`, `IconButton`, `Badge`, `Input`, `Textarea`, `Select`, `Field`) | `components/admin/AdminUI.tsx` | Props padrão HTML + `variant` (`primary`/`secondary`/`ghost`/`danger`), `size` (`sm`/`md`), `tone` (`neutral`/`success`/`warning`/`danger`/`info`), `label`, `hint`, `actions`, `icon` | Todas as telas `views/Admin*.tsx` (exceto `AdminPlan`) e `views/Login.tsx` | Kit padronizado de superfícies, cabeçalhos de página, botões, badges e controles de formulário do painel administrativo |
| **ThemeToggle** | `src/components/ui/theme-toggle.tsx` | `className?` | `App.tsx` (`AdminLayout`) | Botão switch animado com ícones `Sun`/`Moon` que alterna o tema do admin (`light` ↔ `dark`) e suporta teclas `Enter`/`Space` |

### 7.2 Componentes duplicados ou inativos
- `components/ui/theme-toggle.tsx`: cópia quase idêntica de `src/components/ui/theme-toggle.tsx` (não importada por `App.tsx`).
- `src/components/ui/*` (`button`, `card`, `dialog`, `input`, `select`, `switch`, `textarea`, `sonner`, `toaster`, `tooltip`), `src/components/admin/*` (`AdminLayout`, `AdminSidebar`, `VariationsEditor`) e `src/components/store/*` (`BannerCarousel`, `CartDrawer`, `ProductCard`, `ProductOptionsModal`, `StoreFooter`, `StoreHeader`): usados apenas pela árvore paralela inativa `src/App.tsx`.

---

## 8. Dados e modelos

Os modelos ativos estão definidos em `types.ts` (a árvore inativa possui modelos distintos em `src/types.ts`).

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

### Entidades principais e operações CRUD (`store.tsx`)

| Modelo | Campos principais (`types.ts`) | Chave `localStorage` | Criar / Atualizar | Ler | Excluir |
|---|---|---|---|---|---|
| **`StoreSettings`** | `id`, `name`, `description`, `segment`, `subdomain`, `whatsapp`, `primaryColor`, `secondaryColor`, `backgroundColor`, `textColor`, `fontFamily`, `buttonRadius`, `cardRadius`, `showCategoryIcons`, `logoUrl`, `coverImageUrl?`, `qrCodeUrl`, `banners: Banner[]`, `welcomeMessage`, `minOrderValue`, `businessHours: BusinessHours[]`, `layoutType`, endereço (`address`, `zipCode`, `number`, `neighborhood`, `complement`, `landmark`, `state`, `city`, `showAddressOnFooter`), redes/contato, flags de pagamento (`acceptCash`, `acceptDebit`, `acceptCredit`, `acceptPix`, `pixKey`, `pixType`, etc.), entrega (`deliveryMode`, `allowsDelivery`, `allowsPickup`, `allowsOtherDelivery`), analytics (`googleAnalyticsId`, `facebookPixelId`, `additionalHtml`), responsável (`adminFullName`, `adminBirthDate`, `adminDocType`, `adminDocNumber`), fidelidade (`loyaltyEnabled`, `pointsPerReal`, `pointValue`) | `zap_settings` | `saveSettings(newSettings)` | `settings` | Não se aplica |
| **`Product`** | `id`, `store_id`, `name`, `description`, `price`, `promotionPrice?`, `imageUrl`, `active`, `category`, `brand?`, `manufacturer?`, `inStock?`, `badgeText?`, `modifiers: ModifierGroup[]` (com `displayType?: 'buttons' \| 'color_swatch'` e opções com `colorHex?`, `sku?`, `inStock?`), `ref?`, `onOffer?`, `isIntegrated?`, `galleryUrls?` | `zap_products` | `saveProduct(partial)` (upsert por `id`, gera `Date.now().toString()`) | `products` | `deleteProduct(id)` |
| **`Category`** | `id`, `store_id`, `name`, `order_index`, `active`, `icon?` | `zap_categories` | `saveCategory(partial)` (upsert por `id`) | `categories` | `deleteCategory(id)` |
| **`Coupon`** | `id`, `name`, `description`, `code`, `discountType` (`'percentage' \| 'fixed'`), `discountValue`, `maxDiscountValue?`, `quantity`, `usedCount`, `validUntilDate`, `validUntilTime`, `active` | `zap_coupons` | `saveCoupon(partial)` (upsert por `id`) | `coupons` | `deleteCoupon(id)` |
| **`Order`** | `id`, `store_id`, `customerName`, `customerPhone?`, `items: any[]`, `totalValue`, `deliveryFee`, `discount`, `finalValue`, `method` (`'delivery' \| 'pickup'`), `address?`, `paymentMethod`, `status: OrderStatus`, `createdAt` (ISO), `paymentStatus?` (`'pending' \| 'paid'`), `pointsEarned?`, `pointsRedeemed?`, `pointsDiscount?` | `zap_orders` | `createOrder(partial)`, `updateOrderStatus(id, status)`, `updateOrderPayment(id, status)` | `orders` | `clearOrders()` (apaga todo o histórico) |
| **`Review`** | `id`, `productId`, `productName?`, `orderId?`, `customerName`, `rating`, `comment?`, `createdAt` | `zap_reviews` | `addReview(review)` (ID `rev_${Date.now()}`) | `reviews`, `getProductRating(productId)` | `deleteReview(id)` |
| **`CustomerPoints`** | `phone`, `name?`, `points`, `totalSpent`, `ordersCount` | `zap_points` | Automático em `createOrder` + manual via `adjustCustomerPoints(phone, delta, name?)` | `customerPoints` | Não há exclusão individual |
| **`CartItem`** | Estende `Product` + `quantity`, `finalPrice`, `chosenModifiers`, `observations` | Apenas memória (`useState`) | `addToCart`, `updateCartQty` | `cart` | `removeFromCart(index)`, `clearCart()` |
| **`Banner`** | `id`, `imageUrl`, `link?`, `active` | Dentro de `zap_settings.banners` | Via `saveSettings` (`AdminGallery` / `VisualEditor`) | `settings.banners` | Via `saveSettings` |

### Exemplo de objeto `Order` criado pela vitrine ativa
```json
{
  "id": "482910",
  "store_id": "1",
  "customerName": "Mariana Silva",
  "customerPhone": "(11) 99999-0000",
  "items": [
    {
      "id": "p1",
      "name": "Classic Burger",
      "price": 28.9,
      "promotionPrice": 24.9,
      "quantity": 2,
      "finalPrice": 24.9,
      "chosenModifiers": [],
      "observations": ""
    }
  ],
  "totalValue": 49.8,
  "deliveryFee": 7,
  "finalValue": 56.8,
  "method": "delivery",
  "address": "Av. Paulista, 1000 - Bela Vista",
  "paymentMethod": "Pix",
  "status": "Novo",
  "paymentStatus": "pending",
  "pointsEarned": 56,
  "createdAt": "2026-12-04T12:00:00.000Z"
}
```

### Esquema de banco de dados em nuvem
- **Status atual (Etapas 2.1 + 2.2 + 2.3 + 3.1 + 3.2 — aplicado e validado no Supabase PostgreSQL):** infraestrutura real, modelagem Multi-Tenant, RBAC + RLS de menor privilégio, contexto Multi-Tenant e cadastro manual/automático com 7 migrations (`0001` a `0007`) aplicadas transacionalmente no PostgreSQL:
  - Pool PostgreSQL (`server/db/postgres.ts`) via `DATABASE_URL` com SSL configurável, queries parametrizadas e helper de escopo RLS `withAuthenticatedRlsScope` (`server/db/rlsContext.ts`);
  - Runner de migrations versionadas (`server/db/migrator.ts`) com advisory lock, checksum SHA-256 e bloqueio de comandos destrutivos (`DROP TABLE`/`DROP SCHEMA`/`DROP DATABASE`/`TRUNCATE`);
  - **Migrations de infraestrutura (Etapa 2.1):** `0001_core_infrastructure.sql` (`pgcrypto`, `public.schema_migrations`, `public.set_updated_at()`, `public.system_metadata`) e `0002_storage_core_buckets.sql` (bucket `store-assets`);
  - **Migrations do núcleo SaaS Multi-Tenant (Etapa 2.2):**
    - `0003_saas_core_tenants.sql`: cria `public.profiles` (FK `auth.users(id)`, sem senhas), `public.platform_roles` (camada global isolada), `public.stores` (slug único case-insensitive + slugs reservados), `public.store_members` (`UNIQUE(store_id, user_id)`), `public.store_settings` (`1:1` por `store_id`) e `public.store_domains` (`hostname` único, máximo 1 primário por loja);
    - `0004_saas_core_triggers_and_rls.sql`: triggers automáticos de `updated_at`, guarda `guard_platform_roles_mutation()`, imutabilidade de `store_id` (`prevent_store_id_change()`), sincronização `auth.users -> public.profiles`, bootstrap automático de `store_members` + `store_settings` e RLS habilitada em todas as 6 tabelas;
  - **Migration RBAC e Menor Privilégio (Etapa 2.3):**
    - `0005_rbac_roles_and_least_privilege_rls.sql`: consolida os 7 papéis oficiais (`platform_owner`, `platform_support`, `store_owner`, `store_admin`, `manager`, `attendant`, `cashier`), adiciona triggers `guard_stores_owner_change()` e `guard_store_members_privilege_change()` (impede auto-escalação e remoção do último `store_owner`) e recria todas as políticas RLS com princípio do menor privilégio;
  - **Migration Multi-Tenant Operacional e Privilégios RLS (Etapa 3.1):**
    - `0006_multi_tenant_rls_enforcement.sql`: adiciona `public.is_store_operational(target_store_id)`, concede privilégios explícitos ao role `authenticated` (sempre filtrados por RLS), revoga privilégios de escrita em `public.platform_roles` para `anon`/`authenticated` e exige loja operacional nas políticas RLS de escrita;
  - **Migration Cadastro Manual/Automático e Convites Seguros (Etapa 3.2):**
    - `0007_store_onboarding_and_invitations.sql`: atualiza os 5 estados oficiais da loja (`pending_setup`, `trial`, `active`, `suspended`, `canceled`), adiciona metadados de cadastro em `public.stores` (`commercial_name`, `responsible_name`, `contact_email`, `contact_phone`, `business_document`, `segment`, `onboarding_source`, `selected_plan_code`, `plan_activation_status`, `paid_features_enabled`, `trial_ends_at`, `owner_activation_status`, `created_by`), cria índice único anti-duplicidade de `business_document`, trava SQL `paid_features_enabled = false OR plan_activation_status = 'active_paid'` e cria `public.store_owner_invitations` (token apenas em hash SHA-256 + RLS estrita);
  - **Migration Identidade Visual e Storage RLS (Etapa 3.3):**
    - `0008_visual_identity_and_storage_rls.sql`: adiciona `favicon_url`, `background_color`, `text_color`, allowlist SQL de tipografia em `public.store_settings`, `verification_token` em `public.store_domains`, função `public.extract_storage_store_id()` e 4 políticas RLS no bucket `store-assets` (`2MB`, sem SVG);
  - **Migration Endurecimento de Privilégios SQL (Pós-Auditoria Fase 3):**
    - `0009_security_hardening_grants.sql`: revoga integralmente privilégios residuais em `public.*` de `anon` e `authenticated` (eliminando `TRUNCATE` fora da RLS e bloqueando acesso a `schema_migrations`/`system_metadata`), revoga defaults futuros (`ALTER DEFAULT PRIVILEGES`) e concede estritamente o menor privilégio por tabela para `authenticated` sob RLS;
    - **Scripts reversíveis manuais:** `supabase/rollbacks/0009_*.down.sql`, `0008_*.down.sql`, `0007_*.down.sql`, `0006_*.down.sql`, `0005_*.down.sql`, `0004_*.down.sql` e `0003_*.down.sql`.
  - Documentação completa em `docs/DATABASE_SCHEMA.md`, `docs/AUTH_AND_PERMISSIONS.md`, `docs/MULTI_TENANT_ARCHITECTURE.md`, `docs/STORE_ONBOARDING.md` e `docs/BRANDING_AND_DOMAINS.md`; validação automatizada via `npm run test:branding`, `npm run test:onboarding`, `npm run test:tenant`, `npm run test:auth`, `npm run test:schema`, `npm run test:db` e `npm run db:check`.
- **Próximas etapas:** criação das tabelas comerciais Multi-Tenant (`categories`, `banners`, `products`, `orders`, `coupons`, `plans`, `subscriptions`) vinculadas a `public.stores(id)` com isolamento por `store_id` e RLS.

---

## 9. Integrações e APIs

| Integração | Status | Como funciona no código | Limites / Observações |
|---|---|---|---|
| **WhatsApp (`https://wa.me/`)** | Ativa | `Storefront.tsx` monta mensagem de texto formatada em Markdown do WhatsApp e abre `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(msg)}` em nova aba. `StoreHeader.tsx` e `StoreFooter.tsx` possuem links diretos `wa.me` para contato. | Depende de pop-up/nova aba do navegador (pode ser bloqueado em iframes restritivos). Não há API oficial do WhatsApp Business (envio é confirmado manualmente pelo cliente no app). |
| **Tailwind CSS CDN** | Ativa | Carregado via `<script src="https://cdn.tailwindcss.com"></script>` em `index.html`. | Requer acesso à internet e gera CSS em runtime no cliente (não recomendado para alta escala sem build estático). |
| **Google Fonts & CDNFonts** | Ativa | Carrega `DM Sans` (`fonts.googleapis.com`) e `Cal Sans` (`fonts.cdnfonts.com`) via `<link>` em `index.html`. | Depende de disponibilidade externa. |
| **Unsplash (imagens padrão)** | Ativa | URLs de demonstração em `INITIAL_CATEGORIES`, `INITIAL_BANNERS`, `INITIAL_PRODUCTS` e `INITIAL_SETTINGS` (`store.tsx`). | Apenas dados iniciais de exemplo. |
| **Web Audio API (nativa do navegador)** | Ativa | `components/admin/AdminOrderToast.tsx` sintetiza dois tons (`880Hz` e `1174.66Hz`) quando chega um novo pedido e o som está habilitado. | Navegadores podem silenciar áudio automático antes da primeira interação do usuário na aba. |
| **Clipboard API (`navigator.clipboard`)** | Ativa | `views/AdminTracking.tsx` copia o link `#/pedido/:id`. | Exige contexto seguro (HTTPS ou localhost). |
| **Supabase (`@supabase/supabase-js`) + PostgreSQL (`pg`)** | Conectada (PostgreSQL + Auth público ativos; aguardando `SUPABASE_SERVICE_ROLE_KEY` para Storage/Auth admin) | Frontend (`src/lib/supabase.ts`) usa exclusivamente `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (ou alias `VITE_SUPABASE_PUBLISHABLE_KEY`) e bloqueia chaves `service_role`/`sb_secret_*` no navegador. Backend usa `server/integrations/supabaseAdmin.ts` (Auth com probe público `/auth/v1/health` ou admin via `service_role`; Storage admin via `service_role`), `server/db/postgres.ts` (`DATABASE_URL` com SSL + `server/db/migrator.ts`, migrations `0001`–`0006` aplicadas) e `server/db/rlsContext.ts` (execução de queries Multi-Tenant sob `SET LOCAL ROLE authenticated`). Validação real em `GET /api/health/db` e `npm run db:check`. | Consulte `docs/SUPABASE_SETUP.md` para cadastrar `SUPABASE_SERVICE_ROLE_KEY` nas Secrets do servidor quando ativar operações admin de Storage/Auth. |
| **API Express interna (`server.ts` + `server/`)** | Ativa (`/health`, `/health/db`, `/api/auth/*`, `/api/stores/*`, `/api/onboarding/*`) | `server.ts` inicia o servidor Express na porta `3000` com `vite.middlewares` em `development` e `dist/` em `production`, expondo saúde (`/health`, `/api/health/db`), autenticação (`/api/auth/me`, `/api/auth/profile`, bloqueio `/api/auth/platform-role`), núcleo Multi-Tenant (`/api/stores/*` com pipeline `authMiddleware` → `storeContextMiddleware` → `authorizationMiddleware` → PostgreSQL RLS) e cadastro manual/automático (`/api/onboarding/plans`, `/api/onboarding/slug-availability`, `/api/onboarding/self-service`, `/api/onboarding/manual`, `/api/onboarding/manual/stores`, `/api/onboarding/invitations/:token`, `/api/onboarding/invitations/:token/accept`) com transações atômicas e convites SHA-256 de uso único. | Módulos comerciais (catálogo, pedidos, cobrança recorrente) serão conectados à API nas próximas etapas. |
| **Google Analytics / Facebook Pixel** | Parcial (apenas formulário) | `AdminSettings.tsx` salva `googleAnalyticsId`, `facebookPixelId` e `additionalHtml` em `settings`, mas **nenhum script é injetado no DOM** pela vitrine. | Apenas armazenamento no estado local. |
| **Gemini API (`@google/genai`)** | Planejada (não implementada) | Dependência presente em `package.json`, sem chamadas no código atual. | Uso futuro confirmado pelo proprietário; modelo e funcionalidades específicas **A confirmar**. |

### Variáveis de ambiente (`.env.example`)
*Apenas os nomes e finalidades — nenhum valor secreto incluído:*
- **`NODE_ENV`**: ambiente de execução do backend (`development` | `test` | `production`), validado em `server/config/env.ts`.
- **`PORT`**: porta HTTP do servidor Express (padrão `3000`, validada entre 1 e 65535).
- **`APP_URL`**: URL pública onde a aplicação está hospedada (obrigatória em `production`).
- **`CORS_ALLOWED_ORIGINS`**: lista separada por vírgula de origens permitidas no CORS (sem wildcard `*`; obrigatória em `production`).
- **`API_BODY_LIMIT`**: limite máximo do corpo das requisições JSON/urlencoded (padrão `1mb`, formato `b`/`kb`/`mb`).
- **`LOG_LEVEL`**: nível dos logs estruturados (`debug` | `info` | `warn` | `error` | `silent`).
- **`REQUIRE_SUPABASE`**: exige `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` na inicialização quando `true`.
- **`REQUIRE_DATABASE`**: exige `DATABASE_URL` na inicialização quando `true`.
- **`GEMINI_API_KEY`**: variável reservada server-side para chamadas à API Gemini (atualmente sem uso no código).
- **`SUPABASE_URL`**: URL do projeto Supabase para uso server-side (`server/config/env.ts`).
- **`SUPABASE_ANON_KEY`** *(alias aceito: `SUPABASE_PUBLISHABLE_KEY`)*: chave pública (`anon` ou `sb_publishable_*`) do Supabase para cliente server-side com escopo RLS e probe público de Auth (`server/integrations/supabaseAdmin.ts`).
- **`SUPABASE_SERVICE_ROLE_KEY`**: chave administrativa secreta do Supabase, estritamente server-side (`server/integrations/supabaseAdmin.ts`; **nunca** usar prefixo `VITE_`).
- **`DATABASE_URL`**: URI PostgreSQL (`postgres://` ou `postgresql://`) do Supabase (Session Pooler ou Direct), estritamente server-side (`server/db/postgres.ts`).
- **`DATABASE_SSL`**: habilita/desabilita TLS na conexão PostgreSQL (`true` padrão para bancos remotos).
- **`DATABASE_SSL_REJECT_UNAUTHORIZED`**: controla validação estrita do certificado CA TLS no pool `pg`.
- **`DATABASE_POOL_MAX`**: número máximo de conexões simultâneas no pool PostgreSQL (1–100, padrão `10`).
- **`DATABASE_STATEMENT_TIMEOUT_MS`**: timeout máximo em ms por consulta SQL (1000–120000, padrão `10000`).
- **`VITE_APP_ENV`**: ambiente exposto ao frontend (`development` | `test` | `production`, lida em `src/config/env.ts`).
- **`VITE_API_BASE_URL`**: prefixo base da API no frontend (padrão `/api`, lida em `src/config/env.ts`).
- **`VITE_API_TIMEOUT_MS`**: timeout padrão em ms do cliente HTTP frontend (padrão `15000`, lida em `src/config/env.ts`).
- **`VITE_SUPABASE_URL`**: URL pública do projeto Supabase para o frontend (`src/config/env.ts`).
- **`VITE_SUPABASE_ANON_KEY`** *(alias aceito: `VITE_SUPABASE_PUBLISHABLE_KEY`)*: chave pública anônima (`anon` ou `sb_publishable_*`) do Supabase para o frontend (`src/config/env.ts`; chaves `service_role`/`sb_secret_*` são bloqueadas automaticamente).

---

## 10. Design e identidade visual

### Paleta de cores
- **Vitrine (dinâmica por loja):**
  - Cor primária configurável via `settings.primaryColor` (padrão: `#0012d5`), aplicada via variável CSS `--primary-color` e estilos inline;
  - Fundo da vitrine: `#FFFFFF` (branco); texto principal: `#111827` (`gray-900`);
  - Comprovante (`Receipt.tsx`): fundo papel térmico creme `#fffdf7` com divisórias pontilhadas `border-dashed`.
- **Painel Administrativo:**
  - **Modo Claro:** fundo `#F8FAFC`, cards `#FFFFFF` com borda `gray-100`, acento principal `blue-700` (`#1D4ED8`), estados semânticos verde (`green-600/700`), âmbar (`amber-600/700`), vermelho (`red-600/700`) e roxo (`purple-500`).
  - **Modo Escuro:** ativado pela classe `.dark` no contêiner raiz do `AdminLayout` (e no `AdminOrderToast`). Sobrescritas em `index.html` remapeiam superfícies para `#0b1220`, `#111827`, `#1f2937` e `#374151`, textos para `#f3f4f6`/`#d1d5db`/`#9ca3af`, mantendo botões sólidos (`-500` a `-900`) preservados.
- **Scrollbar customizada (`index.html`):** largura `6px`, trilho `#f1f1f1` (`#1f2937` no dark), thumb `#a51b1b` (hover `#8e1818`).

### Tipografia
- **Fonte padrão global:** `DM Sans` (aplicada ao `body`).
- **Fonte da vitrine e comprovante:** classe `font-cal` (`Cal Sans`, com fallback `sans-serif`), aplicada em `Storefront`, `StoreHeader`, `StoreFooter` e `Receipt`.
- **Números financeiros:** uso consistente de `tabular-nums` em preços, totais e comprovantes.
- **Nota:** `settings.fontFamily` (`Inter`, `Poppins`, `Roboto`, `Montserrat`, `Open Sans`) é editável no `VisualEditor`, mas atualmente **não** altera dinamicamente a fonte carregada/aplicada na `Storefront`.

### Padrões de layout e responsividade
- **Vitrine:** container centralizado `max-w-7xl`, grid responsivo de produtos (`grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5`), navegação adaptativa (top bar simplificada + busca expansível + drawer lateral direito no mobile; busca fixa + barra de categorias dropdown no desktop) e sacola em cards no mobile / tabela no desktop.
- **Painel Admin:** sidebar fixa à esquerda (`240px`) em telas `lg+` e `MobileSidebar` em overlay no mobile; header fixo (`h-14`) com breadcrumb, botão de alerta sonoro, toggle de tema e botão **Ver loja**; páginas com padding `p-4 sm:p-6 lg:p-8` e largura máxima entre `max-w-5xl` e `max-w-7xl`.
- **Notificações Toast (`AdminOrderToast`):** posicionamento fixo inferior direito (`bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6`, `z-[100]`), largura responsiva `w-full sm:w-[380px]`.

### Convenções de UI
- Bordas arredondadas generosas (`rounded-xl`, `rounded-2xl`, `rounded-full` em badges/toggles).
- Kit `AdminUI.tsx` padroniza a maioria das telas administrativas, garantindo consistência de espaçamentos, estados de foco (`focus:border-blue-500 focus:ring-2 focus:ring-blue-100`) e microinterações (`active:scale-[0.98]`).

---

## 11. Funcionalidades

### Prontas (funcionando na árvore ativa)
- Catálogo digital com carrossel de banners automático, filtro por categoria, busca textual e filtro por preço máximo;
- Página interna de detalhe de produto com controle de quantidade;
- Sacola de compras responsiva (adicionar, incrementar, decrementar, remover, limpar);
- Checkout em 2 etapas (Delivery ou Retirada) com pré-visualização ao vivo em `<Receipt />` e envio formatado para WhatsApp (`wa.me`);
- Registro local de pedidos com acúmulo automático de pontos de fidelidade;
- Autenticação local do painel admin e acesso secreto por 5 cliques no rodapé;
- Dashboard administrativo executivo com gráficos interativos (`recharts`), cards KPI com inclinação 3D/spotlight e contadores animados, resumo operacional (hoje, mês, ticket médio, cupons, catálogo), drill-down clicável por categoria, evolução diária (7d/30d/3m), barras dos últimos 7 dias, top produtos, distribuição por forma de pagamento, tabela de consumo real por cliente com filtro individual e compatibilidade completa com modo claro/escuro;
- Quadro Kanban de pedidos (`Novo`, `Em Preparação`, `Saiu para Entrega`, `Concluído`, `Cancelados`) com avanço de status, cancelamento, reativação e botão **Simular pedido**;
- **Notificação toast personalizada no painel admin** para novos pedidos (com sincronização em tempo real entre abas via `storage`, animação `motion/react`, barra de progresso com pausa no hover, alerta sonoro opcional via Web Audio API, botão de aceite imediato e atalho para pedidos), acompanhada de badge de novos pedidos na sidebar e controle de som no header;
- CRUD completo de produtos (com upload de capa e galeria em base64 e flag de oferta);
- CRUD completo de categorias (nome, posição e visibilidade);
- CRUD completo de cupons de desconto;
- Gestão de banners (por URL em `AdminGallery` e por upload base64 em `VisualEditor`);
- Editor visual split-screen com preview ao vivo de alterações;
- Programa de fidelidade (configuração de taxa/valor de ponto + ajuste manual de saldo por cliente);
- Controle financeiro (recebido, a receber, resumo por forma de pagamento, baixa de pagamento);
- Rastreio público de pedido (`#/pedido/:id`) + tela administrativa para copiar links;
- Sistema de avaliações (avaliação pós-entrega no rastreio + gestão/cadastro manual no admin);
- Modo Claro / Modo Escuro persistido no painel administrativo.

### Parciais (existem parcialmente no código ou apenas no modelo/admin)
- **Cupons de desconto:** cadastráveis no admin (`AdminCoupons`), porém o checkout da vitrine ativa (`views/Storefront.tsx`) não possui campo para digitar/aplicar cupom nem valida uso/expiração (funcionalidade existe apenas na árvore inativa `src/components/store/CartDrawer.tsx`).
- **Fidelidade (resgate):** clientes acumulam pontos automaticamente ao finalizar pedido, mas não há UI na vitrine ativa para resgatar pontos como desconto no checkout (existe apenas na árvore inativa `src/components/store/CartDrawer.tsx`).
- **Ofertas / Preço promocional:** `AdminProducts` salva `onOffer` e `promotionPrice` e `handleAddToCart` usa `promotionPrice || price`, porém na vitrine (`catalog` e `product-detail`) o texto exibido mostra sempre `p.price` em vez do preço promocional riscado.
- **Personalização visual no `VisualEditor` e `AdminSettings`:** `fontFamily`, `buttonRadius`, `cardRadius`, `layoutType` (`grid` vs `list`), `textColor`, `showAddressOnFooter`, `allowsDelivery`, `allowsPickup`, `acceptCash`/`acceptPix`/`acceptDebit` e scripts de `googleAnalyticsId`/`facebookPixelId`/`additionalHtml` são salvos no estado, mas não são efetivamente aplicados na renderização da `views/Storefront.tsx`.
- **Modal de horários de funcionamento:** botão "Ver Todos os Horários" no `StoreFooter` altera `isHoursModalOpen`, mas o modal não é renderizado em `views/Storefront.tsx`.
- **Links de navegação do cabeçalho/rodapé:** botões `Ofertas` e `Fale Conosco` no `StoreHeader`, e links da coluna "Navegação" no `StoreFooter` não têm `onClick` conectado.
- **Tela `AdminPlan`:** rota acessível por URL (`/admin/plan`), mas ausente da `AdminSidebar` e com dados estáticos / botão "Contratar novo" sem ação.
- **Variações/Modificadores de produto:** o tipo `Product.modifiers` existe em `types.ts`, mas sem editor em `AdminProducts` nem seleção em `views/Storefront.tsx` (existe em `src/`).

### Ainda não existem
- Persistência em nuvem multi-usuário (Supabase desativado);
- Autenticação segura com backend, cadastro de lojistas, recuperação de senha e multi-tenancy real por subdomínio;
- Pagamento online integrado (ex.: Pix dinâmico/gateway de pagamento);
- Relatórios analíticos com gráficos e exportação na árvore ativa (existe versão inicial na árvore inativa `src/pages/admin/Reports.tsx`);
- Agendamento de pedidos na árvore ativa (existe na árvore inativa `src/lib/schedule.ts` e `src/components/store/CartDrawer.tsx`);
- Impressão formatada de recibo/comanda na tela de pedidos;
- Testes automatizados (unitários, integração ou E2E).

---

## 12. Problemas conhecidos e limitações

1. **Duplicação arquitetural crítica (`/` vs `/src/`):** Existem duas versões concorrentes do app no mesmo repositório (chaves de `localStorage`, tipos, stores e páginas diferentes), gerando alto risco de confusão e manutenção duplicada. Além disso, `App.tsx` na raiz mistura imports relativos (`./store`, `./views/*`) com imports de `./src/contexts/ThemeContext` e `./src/components/ui/theme-toggle`, enquanto `components/ui/theme-toggle.tsx` está duplicado.
2. **Persistência exclusivamente local (`localStorage`):**
   - Pedidos feitos no celular de um cliente **não** aparecem no painel admin de outro dispositivo (a sincronização via evento `storage` funciona apenas entre abas do mesmo navegador/dispositivo).
   - Imagens enviadas em `AdminProducts`, `AdminSettings` e `VisualEditor` são convertidas para **Data URL base64** e salvas no `localStorage`, podendo estourar rapidamente a cota de ~5 MB do navegador e lançar `QuotaExceededError`.
3. **Autenticação insegura:** usuário e senha fixos no código cliente (`store.tsx`) e flag simples `zap_admin_auth=true` no `localStorage`. Inadequado para produção real.
4. **Bugs funcionais identificados na leitura do código ativo:**
   - `views/Storefront.tsx`: `isHoursModalOpen` é alternado mas nenhum modal é renderizado; `priceFilter` inicia em `1000` (produtos acima de R$ 1.000,00 ficariam ocultos por padrão); taxa de entrega fixa em `R$ 7,00` (hardcoded); `minOrderValue` não impede envio do pedido; preço promocional não é exibido visualmente no card/detalhe (embora usado ao adicionar à sacola); `checkoutData.paymentMethod` inicia como `'À Vista'`, que não corresponde a nenhum dos 3 botões exibidos (`Dinheiro`, `Pix`, `Cartão`) até o usuário clicar em um deles; `observations` não tem campo na tela de detalhe para ser preenchido.
   - `views/AdminDashboard.tsx` e `views/AdminOrders.tsx`: exibem `order.totalValue` (subtotal) em vez de `order.finalValue` (total com taxa/desconto), gerando divergência com `AdminFinance.tsx` e `AdminOrderToast.tsx` (que usam `finalValue || totalValue`).
   - `views/AdminSettings.tsx`: opções de Estado e Cidade nos `<Select>` são restritas a 4 estados e 3 cidades de Pernambuco (`Catende`, `Recife`, `Olinda`), incompatíveis com o valor inicial `São Paulo` de `INITIAL_SETTINGS`.
   - `views/AdminProducts.tsx`: `parseFloat(e.target.value)` pode atribuir `NaN` quando o input numérico é limpo; `useEffect` depende de `categories` e volta para `view='list'` se `categories` mudar.
   - `components/StoreFooter.tsx`: exibe o endereço mesmo se `showAddressOnFooter` for `false` e exibe o rótulo fixo `CNPJ:` mesmo quando `adminDocType` for `CPF`.
   - Uso de `window.alert()` / `window.confirm()` / `window.open()` em vários arquivos, o que pode sofrer restrições em ambientes embutidos (iframe).
5. **Tailwind via CDN + classes sem plugin:** `index.html` usa Play CDN do Tailwind (não recomendado para produção) e diversos componentes usam classes `animate-in`/`fade-in`/`zoom-in-95` que não têm efeito sem o plugin `tailwindcss-animate`.
6. **Dependências não utilizadas em `package.json`:** `@google/genai`, `express`, `dotenv`, `@tanstack/react-query` e `@supabase/supabase-js` aumentam o peso das dependências sem uso na árvore ativa.
7. **Permissão não usada:** `metadata.json` solicita `"camera"`, mas nenhuma funcionalidade usa câmera.

---

## 13. Roadmap e ideias futuras

Sugestões organizadas por prioridade com base no estado real do código:

### Prioridade Alta (P0 — Fundação e correções críticas)
1. **Unificar a base de código (`/` vs `/src/`):** decidir uma única árvore oficial, trazendo os recursos mais avançados de `src/` (variações de produto, agendamento, aplicação de cupom, resgate de pontos, relatórios) e removendo a duplicação.
2. **Reativar backend e banco em nuvem (Supabase ou alternativa):** substituir `localStorage` para pedidos, produtos, categorias, configurações e upload de imagens em Storage (eliminando base64 no `localStorage`), com assinaturas Realtime para disparar o `AdminOrderToast` entre dispositivos reais.
3. **Autenticação real:** substituir o login hardcoded por autenticação baseada em provedor/sessão segura com proteção de rotas e permissões.
4. **Corrigir bugs imediatos da vitrine:** renderizar modal de horários, exibir `promotionPrice`, validar `minOrderValue`, inicializar `paymentMethod` com opção válida, unificar `finalValue` no Dashboard/Orders e substituir `alert`/`confirm` por componentes de modal/toast próprios.

### Prioridade Média (P1 — Evolução funcional)
5. **Completar aplicação das configurações na vitrine:** respeitar `layoutType` (`grid`/`list`), `buttonRadius`, `cardRadius`, `fontFamily`, `allowsDelivery`/`allowsPickup`, formas de pagamento aceitas, taxa de entrega configurável e campo de observações do item.
6. **Integrar cupons e resgate de pontos no checkout ativo** com atualização automática de `usedCount` e dedução de saldo em `customerPoints`.
7. **Migrar estilização de Tailwind CDN para build local com Vite (`@tailwindcss/vite`)**, removendo as sobrescritas `.dark ... !important` frágeis em `index.html`.
8. **Impressão de comanda/recibo (`Receipt.tsx`)** diretamente a partir de `AdminOrders.tsx`.

### Prioridade Baixa (P2 — Escala SaaS)
9. **Relatórios e analytics avançados** (faturamento por período, ticket médio, produtos mais vendidos, horários de pico).
10. **Multi-tenancy real por subdomínio/slug** e gestão funcional de planos/assinaturas (`AdminPlan.tsx`).
11. **Automação de testes** (Vitest + Testing Library / Playwright) cobrindo fluxo de pedido, Kanban e notificações.

---

## 14. Convenções de código

- **Linguagem:** TypeScript estrito (`.ts` / `.tsx`), componentes funcionais tipados com `React.FC<Props>` ou funções nomeadas.
- **Nomenclatura:**
  - Componentes e telas em `PascalCase` (`AdminOrders.tsx`, `StoreHeader.tsx`, `AdminOrderToast.tsx`).
  - Telas administrativas prefixadas com `Admin` (`AdminProducts.tsx`, `AdminFinance.tsx`), exceto `VisualEditor.tsx` e `Login.tsx`.
  - Funções, hooks e variáveis em `camelCase` (`createOrder`, `useAppContext`, `orderNotifications`).
  - Constantes iniciais e mapas estáticos em `UPPER_SNAKE_CASE` (`INITIAL_PRODUCTS`, `ROUTE_LABELS`, `STATUS_DOT`).
- **Idioma:** código (nomes de símbolos, tipos e variáveis) majoritariamente em **inglês**; textos de interface, labels, status de pedidos (`OrderStatus`) e comentários em **português do Brasil**.
- **Imports:**
  - Na árvore ativa da raiz (`App.tsx`, `views/*`, `components/*`), usam-se **imports relativos** (`../store`, `../types`, `../components/admin/AdminUI`).
  - Os aliases configurados em `tsconfig.json` (e espelhados em `vite.config.ts`) são `@/*` → `./src/*`, `@shared/*` → `./packages/shared-types/*`, `@validation/*` → `./packages/validation/*`, `@rules/*` → `./packages/business-rules/*` e `@server/*` → `./server/*` (este último apenas no `tsconfig.json` para código backend).
- **Componentização no admin:** reutilizar os primitivos de `components/admin/AdminUI.tsx` (`PageHeader`, `Card`, `Button`, `IconButton`, `Badge`, `Input`, `Textarea`, `Select`, `Field`) em novas telas administrativas para manter consistência visual e compatibilidade com o modo escuro.
- **Gestão de estado e regras:** concentrar regras puras em `packages/business-rules/`, validações em `packages/validation/`, persistência em `src/services/` e exposição reativa de estado em `store.tsx`.

---

## 15. Como rodar, testar e fazer deploy

### Pré-requisitos
- **Node.js 22+** e **npm**.

### Comandos disponíveis (`package.json`)
| Comando | Script executado | Descrição |
|---|---|---|
| `npm install` | — | Instala todas as dependências do `package.json` |
| `npm run dev` | `tsx server.ts` | Sobe o servidor full-stack Express (`/health`, `/api/*`) + Vite na porta `3000` |
| `npm run dev:web` | `vite --port=3000 --host=0.0.0.0` | Sobe apenas o servidor Vite de desenvolvimento |
| `npm run dev:api` | `API_ONLY=true tsx server.ts` | Sobe apenas a API Express (sem middleware do Vite) |
| `npm run build` | `vite build` | Compila os assets de produção para a pasta `dist/` |
| `npm run start` | `node server.ts` | Sobe o servidor Express nativamente com Node.js (em `NODE_ENV=production` serve `dist/` + API) |
| `npm run preview` | `vite preview` | Serve localmente o build gerado em `dist/` |
| `npm run lint` | `tsc --noEmit` | Executa verificação de tipos TypeScript em todo o projeto (`src/`, `packages/`, `server/`, `server.ts`, raiz) |
| `npm run typecheck` | `tsc --noEmit` | Alias explícito para verificação de tipos TypeScript |
| `npm run test:health` | `NODE_ENV=test tsx server/scripts/testHealth.ts` | Valida `/health`, `/api/health`, CORS restritivo, 404, limite de body e validação de ambiente |
| `npm run test:db` | `NODE_ENV=test tsx server/scripts/testDatabaseIntegration.ts` | Valida regras de `DATABASE_URL`, migrations não destrutivas, guarda `service_role`, `/api/health/db` e conexão ao vivo quando configurada |
| `npm run test:schema` | `NODE_ENV=test tsx server/scripts/testDatabaseSchema.ts` | Valida a integridade estrutural e de segurança das migrations `0001`–`0011`, rollbacks reversíveis, RLS e alinhamento dos validadores TypeScript |
| `npm run test:auth` | `NODE_ENV=test tsx server/scripts/testAuthAndRbac.ts` | Executa os 6 cenários de segurança (não autenticado, sem associação, proprietário, funcionário, cross-tenant e auto-promoção a `platform_owner`) contra Express + PostgreSQL + RLS reais |
| `npm run test:tenant` | `NODE_ENV=test tsx server/scripts/testMultiTenantIsolation.ts` | Executa os 6 cenários de isolamento Multi-Tenant (contexto autorizado sob RLS, bloqueio Loja A ↔ Loja B em API + anti-spoofing + SQL RLS, loja inexistente `404`, usuário sem associação `403`, loja suspensa/cancelada `403` + bloqueio RLS de escrita, e resolução por domínio verificado) |
| `npm run test:onboarding` | `NODE_ENV=test tsx server/scripts/testStoreOnboarding.ts` | Executa os 6 cenários de cadastro manual e automático (disponibilidade de slug, self-service atômico, manual + convite SHA-256 de uso único, duplicidade de slug/CPF/CNPJ, bloqueio de permissões/escalação/recursos pagos e rollback atômico em falha intermediária) |
| `npm run test:branding` | `NODE_ENV=test tsx server/scripts/testBrandingAndDomains.ts` | Executa os 6 cenários de identidade visual e domínios (duas lojas independentes por slug, upload isolado + bloqueio de SVG/magic-bytes/tamanho, bloqueio de HTML/JS/fontes não permitidas, resolução por subdomínio/domínio verificado/404/loja suspensa, bloqueio de domínio duplicado `409` e isolamento cross-tenant em API + RLS + Storage) |
| `npm run test:builder` | `NODE_ENV=test tsx server/scripts/testVisualBuilder.ts` | Valida o catálogo de elementos, os 9 templates independentes (incluindo `shopify-commerce-pro` e `fashion-lookbook-d2c`), a sanitização anti-XSS/HTML/JS, separação rascunho vs publicado, backup automático ao aplicar template, histórico/restauração de versões, RBAC/isolamento Multi-Tenant e upload `builder_asset` |
| `npm run test:super-admin` | `NODE_ENV=test tsx server/scripts/testSuperAdmin.ts` | Executa os 6 cenários do Super Admin (bloqueio `401` sem auth, bloqueio `403` + RLS para lojistas e `platform_support`, dashboard/CRUD/ciclo de vida real de lojas, preservação do isolamento multi-tenant, gestão de usuários/papéis/vínculos e configurações globais sob RLS + auditoria imutável append-only) |
| `npm run db:status` | `tsx server/scripts/migrate.ts status` | Lista migrations versionadas descobertas, aplicadas e pendentes |
| `npm run db:migrate` | `tsx server/scripts/migrate.ts up` | Executa migrations pendentes dentro de transações no PostgreSQL |
| `npm run db:check` | `tsx server/scripts/checkDbConnection.ts` | Valida a conexão real com PostgreSQL, Supabase Auth e Supabase Storage |
| `npm run clean` | `rm -rf dist server.js` | Remove artefatos de build |

*Guias detalhados em `docs/LOCAL_SETUP.md`, `docs/SUPABASE_SETUP.md`, `docs/DATABASE_SCHEMA.md`, `docs/AUTH_AND_PERMISSIONS.md`, `docs/MULTI_TENANT_ARCHITECTURE.md`, `docs/STORE_ONBOARDING.md`, `docs/BRANDING_AND_DOMAINS.md` e `docs/SUPER_ADMIN.md`.*

### Como testar os principais fluxos localmente
1. Execute `npm install`, copie `.env.example` para `.env` (opcional em `development`) e rode `npm run dev`; acesse `http://localhost:3000/`.
2. **Teste do backend (`/health`):** acesse `http://localhost:3000/health` ou rode `npm run test:health`.
3. **Fluxo da vitrine:** navegue pelo cardápio, clique em um produto, adicione à sacola, avance no checkout e finalize um pedido.
4. **Acesso ao painel admin:** clique 5 vezes rápidas em `ZapStore.` no rodapé da vitrine ou acesse diretamente `/#/admin/login` (use as credenciais locais descritas em `README.md`).
5. **Teste das notificações toast de novos pedidos:**
   - **Em 1 aba:** acesse `/#/admin/orders` e clique em **Simular pedido** para disparar imediatamente o toast personalizado e o som de alerta.
   - **Em 2 abas (tempo real):** deixe `/#/admin` aberto em uma aba e finalize um pedido em `/` em outra aba do mesmo navegador; o toast aparecerá automaticamente na aba admin.
6. **Validação de build e tipos:** rode `npm run typecheck`, `npm run build` e `npm run test:health` antes de publicar.

### Deploy
- **Plataforma atual / arquivos prontos no repositório:**
  - **Vercel:** `vercel.json` já configurado com `cleanUrls: true` e rewrite de `/(.*)` para `/index.html`.
  - **Netlify:** `netlify.toml` configurado com `command = "npm run build"`, `publish = "dist"` e redirect SPA `/* -> /index.html (200)`.
  - **AI Studio / Cloud Run:** configuração em `vite.config.ts` (`host: '0.0.0.0'`, `port: 3000`, `allowedHosts: true`, plugin `copy-unbundled-src-assets` e respeito a `DISABLE_HMR`).
- **Plataforma oficial de produção escolhida:** **A confirmar**.

---

## 16. Instruções para IAs que lerem este arquivo

Ao atuar neste repositório, siga rigorosamente estas diretrizes:

1. **Leia este `about.md` integralmente (e `docs/ARCHITECTURE.md`) antes de propor ou executar qualquer alteração.**
2. **Atenção à árvore ativa vs. legada:** o aplicativo em execução começa em `index.html` → `index.tsx` → `App.tsx` (usando `store.tsx`, `types.ts`, `views/*`, `components/*`, `packages/*` e as novas camadas `src/services/*`, `src/lib/env.ts`, `src/lib/supabase.ts`, `src/contexts/ThemeContext.tsx`, `src/components/ui/theme-toggle.tsx`, `src/lib/utils.ts`). Não edite `src/pages/*` ou `src/store.tsx` achando que isso alterará o app ativo.
3. **Respeite a stack e as convenções existentes:** React 19, TypeScript, Vite, `HashRouter`, Context API (`store.tsx`), `lucide-react`, `motion/react`, `packages/shared-types`, `packages/business-rules`, `packages/validation` e `components/admin/AdminUI.tsx`.
4. **Não quebre funcionalidades existentes:** preserve a persistência via `localStorage` (`zap_*`), a sincronização cross-tab via evento `storage`, o modo escuro do admin, o fluxo de pedidos WhatsApp e o `AdminOrderToast`.
5. **Peça confirmação antes de mudanças arquiteturais grandes**, como deletar a árvore legada em `src/`, trocar Tailwind CDN por CSS compilado, migrar `localStorage` para Supabase ou alterar o roteamento de `HashRouter` para `BrowserRouter`.
6. **Segurança:** nunca insira chaves de API, tokens ou senhas reais em arquivos de documentação ou código versionado; nunca importe `server/integrations/supabaseAdmin.ts` no frontend; referencie apenas nomes de variáveis de ambiente.
7. **Mantenha este arquivo sempre atualizado (regra permanente):** toda vez que criar, remover ou modificar uma tela, rota, componente, integração, modelo de dados ou funcionalidade, **atualize o `about.md` na mesma resposta**, adicione uma nova entrada na seção **17. Histórico de alterações (Changelog)** e nunca reduza o nível de detalhe do documento.

---

## 17. Histórico de alterações (Changelog)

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

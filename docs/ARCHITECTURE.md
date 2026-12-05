# Arquitetura ZapStore SaaS (Etapas 1.2 e 1.3)

Este documento complementa o arquivo central `/about.md` e o guia prático `docs/LOCAL_SETUP.md`, detalhando a organização em camadas preparada para a evolução do **ZapStore SaaS** para uma plataforma **SaaS Multi-Tenant** com Express e Supabase PostgreSQL + RLS.

---

## 1. Visão de camadas e responsabilidades

| Pasta / Arquivo | Camada | Responsabilidade |
|---|---|---|
| `server.ts` | Backend Entry | Ponto de entrada full-stack na porta `3000`: valida variáveis de ambiente, monta `createApiApp()` (`/health`, `/api/*`) e acopla `vite.middlewares` em `development` ou `dist/` em `production`. |
| `packages/shared-types/` | Compartilhado | Fonte única de verdade para tipos de domínio (`domain.ts`), contratos Multi-Tenant (`saas.ts`) e tipos de ambiente/erros/health (`env.ts`). |
| `packages/validation/` | Compartilhado | Validadores puros sem dependências externas (slug, telefone, valores monetários, cupons, pedido). |
| `packages/business-rules/` | Compartilhado | Regras comerciais puras e determinísticas (preço efetivo, subtotal, descontos, fidelidade/pontos, código de pedido, média de avaliações). |
| `src/config/` | Frontend (Config) | Configuração central de ambiente (`env.ts` com `development`/`test`/`production`) e endpoints/timeout da API (`api.ts`). |
| `src/lib/` | Frontend (Infra) | Barrel de ambiente (`env.ts`), fábrica do cliente Supabase (`supabase.ts`) e utilitários puros (`utils.ts`, `schedule.ts`). |
| `src/services/storage/` | Frontend (Persistência) | `localStorageAdapter.ts` com chaves `zap_*` centralizadas e proteção contra JSON inválido/escrita redundante. |
| `src/services/repositories/` | Frontend (Dados) | Contratos `StoreRepositories` (`contracts.ts`) e implementação atual em `localStorage` (`localRepositories.ts`). |
| `src/services/api/` | Frontend (HTTP) | Normalização de erros (`errors.ts`) e cliente HTTP (`httpClient.ts`) com timeout via `AbortController`, `X-Store-Slug` e `Authorization`. |
| `src/services/health/` | Frontend (Serviços) | `healthService.ts` consumindo `GET /api/health`. |
| `src/contexts/` | Frontend (Contextos) | `ThemeContext.tsx` (ativo) e `TenantContext.tsx` (base multi-tenant preparada). |
| `src/app/`, `src/modules/`, `src/styles/` | Frontend (Evolução) | Destinos planejados para consolidação do shell de rotas, telas por domínio e CSS compilado. |
| `server/config/` | Backend Express | Carregamento de `.env` e validação estrita por ambiente (`development`, `test`, `production`) em `env.ts`. |
| `server/lib/` | Backend Express | Logger JSON estruturado (`logger.ts`) com redação automática de campos sensíveis. |
| `server/middleware/` | Backend Express | Identificação de requisição e timing logs (`requestContext.ts`), CORS restritivo por ambiente (`cors.ts`) e erros padronizados + 404/413/400 (`errorHandler.ts`). |
| `server/modules/` | Backend Express | Módulos separados em **rotas**, **controladores** e **serviços** (iniciando por `health/health.{routes,controller,service}.ts`). |
| `server/policies/` | Backend Express | Contratos de permissões RBAC (`super_admin`, `owner`, `manager`, `staff`) e checagem de limites de plano. |
| `server/integrations/` | Backend Express | Cliente Supabase administrativo server-side (`supabaseAdmin.ts` via `SUPABASE_SERVICE_ROLE_KEY`). |
| `server/scripts/` | Backend Testes | Script automatizado `testHealth.ts` validando `/health`, `/api/health`, CORS, 404, limite de payload e regras de ambiente. |
| `server/jobs/` | Backend Express | Espaço reservado para rotinas assíncronas futuras. |
| `supabase/` | Banco de Dados | Estrutura declarativa para futuras migrations SQL (`migrations/`), testes de isolamento RLS (`tests/`) e carga inicial (`seed.sql`). |
| `docs/` | Documentação | `ARCHITECTURE.md` (mapa arquitetural) e `LOCAL_SETUP.md` (execução local e ambientes). |

---

## 2. Fluxo atual vs. fluxo futuro

- **Fluxo ativo hoje (preservado 100%):**
  `server.ts` (Express na porta `3000`: `/health`, `/api/health` + `vite.middlewares`) → `index.html` → `index.tsx` → `App.tsx` → `store.tsx` (`localStorageAdapter` + `packages/business-rules` + `packages/shared-types`) → `views/*` e `components/*`.
- **Fluxo futuro planejado:**
  `TenantProvider` (resolve loja por `/s/:slug` ou subdomínio) + `AuthProvider` (Supabase Auth) → `StoreRepositories` (via Supabase / API Express em `server/app.ts`) → PostgreSQL com isolamento por `store_id` e RLS.

---

## 3. Inventário de convivência (árvore ativa vs. árvore paralela legada)

Nenhuma pasta legada foi apagada para manter a transição segura:

- **Ativos na raiz:** `server.ts`, `index.html`, `index.tsx`, `App.tsx`, `store.tsx`, `types.ts` (barrel), `supabase.ts` (barrel), `views/*`, `components/*` (exceto duplicata abaixo).
- **Ativos dentro de `src/`:** `src/contexts/ThemeContext.tsx`, `src/components/ui/theme-toggle.tsx`, `src/lib/utils.ts` + toda a nova camada arquitetural (`src/config/*`, `src/lib/env.ts`, `src/lib/supabase.ts`, `src/services/*`, `src/contexts/TenantContext.tsx`, `src/types/index.ts`).
- **Duplicata comprovadamente sem referências (mantida até autorização):** `components/ui/theme-toggle.tsx`.
- **Árvore paralela legada preservada para reaproveitamento seletivo:** `src/App.tsx`, `src/store.tsx`, `src/types.ts`, `src/pages/*`, `src/components/store/*`, `src/components/admin/*`, `src/hooks/use-toast.ts`, `src/lib/schedule.ts`.

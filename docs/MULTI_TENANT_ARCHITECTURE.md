# Arquitetura Multi-Tenant — ZapStore SaaS (Etapa 3.1)

Este documento descreve como a plataforma isola múltiplos estabelecimentos (`store_id` UUID) no **frontend**, no **backend Express** e no **PostgreSQL com RLS**, garantindo que nenhum usuário de uma loja consiga visualizar ou alterar dados de outra.

---

## 1. Pipeline de Segurança de Cada Requisição Protegida

Toda rota protegida de estabelecimento (ex.: `/api/stores/context`, `/api/stores/:storeId/context`, `/api/stores/:storeId/settings`, `/api/stores/:storeId/members`, `/api/stores/:storeId/domains`) atravessa obrigatoriamente **4 camadas independentes**:

```text
Cliente (Bearer JWT + contexto opcional)
  │
  ├─► 1. Middleware de Autenticação (server/middleware/authMiddleware.ts)
  │      • Valida o token Bearer oficial no Supabase Auth (authService.verifyAccessToken).
  │      • Carrega platform_roles e store_members ativos diretamente do PostgreSQL.
  │      • Rejeita requisições sem token ou com token inválido (401 UNAUTHORIZED).
  │      • Anexa `req.auth` (autoridade exclusiva do servidor).
  │
  ├─► 2. Middleware de Contexto da Loja (server/middleware/storeContextMiddleware.ts)
  │      • Chama `storeResolverService.resolveAndValidateStore(req.auth, hints)`.
  │      • Bloqueia spoofing/divergência entre `:storeId`, `X-Store-Id` e `body.store_id`
  │        (403 CROSS_TENANT_FORBIDDEN).
  │      • Resolve o estabelecimento alvo no PostgreSQL por ordem determinística:
  │          1) Parâmetro de rota `:storeId` (UUID validado)
  │          2) Cabeçalho `X-Store-Id` (UUID validado)
  │          3) Cabeçalho `X-Store-Slug`
  │          4) Domínio verificado (`X-Forwarded-Host` / `Host` -> `public.store_domains` com `verification_status = 'verified'`)
  │          5) Associação padrão ativa do usuário (`default_membership`)
  │      • Diferencia explicitamente:
  │          - UUID inválido -> 400 INVALID_STORE_ID
  │          - Loja inexistente -> 404 STORE_NOT_FOUND
  │          - Usuário sem nenhuma loja -> 403 NO_STORE_ASSOCIATION
  │          - Usuário sem associação ativa naquela loja -> 403 STORE_ACCESS_DENIED
  │          - Loja suspensa -> 403 STORE_SUSPENDED (exceção de auditoria para `platform_owner`)
  │          - Loja arquivada -> 403 STORE_ARCHIVED (exceção de auditoria para `platform_owner`)
  │      • Anexa `req.storeContext` (storeId, store, role, resolvedBy).
  │
  ├─► 3. Middleware de Autorização (server/middleware/authorizationMiddleware.ts)
  │      • Avalia a permissão RBAC exigida (`store:read`, `settings:write`, `team:read`, `team:manage`, etc.)
  │        combinando `req.auth.platformRole` + `req.storeContext.role` via `authorizationService`.
  │      • Rejeita papéis insuficientes com 403 FORBIDDEN.
  │
  └─► 4. Execução sob RLS Real no PostgreSQL (server/db/rlsContext.ts + Migration 0006)
         • `withAuthenticatedRlsScope` reduz o papel da conexão dentro da transação/savepoint para
           `SET LOCAL ROLE authenticated` e define `request.jwt.claim.sub = req.auth.user.id`.
         • Todas as leituras do contexto (`public.stores`, `public.store_settings`, `public.store_domains`)
           passam pelas políticas RLS reais do PostgreSQL.
         • A migration `0006_multi_tenant_rls_enforcement.sql` adiciona `public.is_store_operational(store_id)`
           bloqueando mutações em lojas `suspended` ou `archived` diretamente na camada do banco.
```

---

## 2. Frontend: `StoreContext` Validado pelo Servidor

- **Arquivo:** `src/contexts/StoreContext.tsx` + `src/services/tenant/storeResolverService.ts`.
- **Hierarquia em `App.tsx`:** `AppProvider` → `AuthProvider` → `StoreProvider` → `ThemeProvider` → `Router`.
- O `StoreProvider` **nunca** constrói o contexto da loja confiando apenas em estado local ou filtros React: ele consulta `GET /api/stores/context` (ou `GET /api/stores/:storeId/context`) enviando o JWT real do Supabase Auth e só marca o estado como `'ready'` quando o servidor devolve `AuthorizedStoreContext` (`rlsEnforced: true`).
- Estados explícitos tratados na interface (`ProtectedRoute` em `App.tsx`):
  - `'loading'`: validação em andamento;
  - `'no_store'`: exibe onboarding controlado para criação do primeiro estabelecimento;
  - `'suspended'` / `'archived'`: bloqueia o painel da loja afetada e oferece troca para outro estabelecimento ativo (se houver);
  - `'not_found'` / `'forbidden'` / `'error'`: exibe tela de bloqueio segura sem vazar dados de outros tenants;
  - `'legacy'`: preserva temporariamente o acesso legado de demonstração sem interferir no fluxo real.

---

## 3. Como Executar os Testes de Isolamento Multi-Tenant

```bash
# Aplicar migrations pendentes (incluindo 0006_multi_tenant_rls_enforcement.sql)
npm run db:migrate

# Executar a suíte de isolamento Multi-Tenant (Loja A vs Loja B + RLS + erros 404/403)
npm run test:tenant

# Executar toda a suíte de verificação
npm run test:auth && npm run test:schema && npm run test:db && npm run test:health
```

Os testes de `npm run test:tenant` rodam contra o **Express real** e o **PostgreSQL/RLS real** dentro de uma transação com `ROLLBACK` automático ao final, garantindo zero lixo residual no banco.

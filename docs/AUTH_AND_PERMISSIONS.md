# Autenticação e Controle de Acesso (RBAC + RLS)

A autenticação é feita via **Supabase Auth** e o controle de acesso utiliza **5 papéis por loja** aplicados simultaneamente na API Express e no PostgreSQL via **Row Level Security (RLS)**.

---

## 1. Camadas de Autenticação e Autorização

| Camada | Arquivo | Responsabilidade |
|---|---|---|
| **Autenticação (Backend)** | `server/services/authService.ts` | Valida JWTs diretamente contra `supabase.auth.getUser(token)` e sincroniza `public.profiles`. |
| **Resolução da Loja Única** | `server/services/storeResolverService.ts` | Resolve a loja fixa do ambiente (`STORE_ID` / `STORE_SLUG`) e bloqueia tentativas de acesso a outros `storeId` com `403 CROSS_TENANT_FORBIDDEN`. |
| **Autorização (Backend)** | `server/services/authorizationService.ts` | Carrega vínculos em `public.store_members` sob `withAuthenticatedRlsScope` e gerencia a equipe da loja. |
| **Matriz RBAC Compartilhada** | `packages/business-rules/rbac.ts` + `server/policies/accessPolicies.ts` | Define as permissões de cada papel da loja. |
| **Frontend** | `src/contexts/AuthContext.tsx` + `src/services/auth/*` | Login, recuperação de senha (`/admin/reset-password`), restauração de sessão e rotas protegidas. |

---

## 2. Papéis da Equipe (`public.store_members`)

| Papel | Loja / Catálogo (leitura) | Catálogo (escrita) | Pedidos | Caixa / Pagamentos | Financeiro | Configurações / Visual / Editor | Equipe |
|---|---|---|---|---|---|---|---|
| **`store_owner`** | Sim | Sim | Sim | Sim | Leitura e gestão | Sim | Todos os papéis |
| **`store_admin`** | Sim | Sim | Sim | Sim | Leitura e gestão | Sim | `store_admin`, `manager`, `attendant`, `cashier` |
| **`manager`** | Sim | Sim | Sim | Sim | Leitura | Somente leitura | `attendant`, `cashier` |
| **`attendant`** | Sim | Não | Sim | Não | Não | Não | Não |
| **`cashier`** | Sim | Não | Sim | Sim | Leitura | Não | Não |

- O primeiro `store_owner` é criado automaticamente pelo `npm run setup:store` a partir de `OWNER_EMAIL`.
- Triggers no PostgreSQL impedem auto-alteração de papel e a remoção do último `store_owner` ativo.
- O modo de login local legado só funciona em `development` e fica **desativado automaticamente em `production`**.

---

## 3. Endpoints Protegidos

- `GET /api/auth/me` — retorna usuário autenticado, vínculos e permissões efetivas.
- `PATCH /api/auth/profile` — atualiza apenas `full_name` e `phone`.
- `GET /api/stores/context` e `GET /api/stores/:storeId/context` — retorna o contexto da loja única validado no servidor.
- `GET /api/stores/:storeId` e `PATCH /api/stores/:storeId/settings` — leitura e atualização de configurações gerais.
- `GET/POST/PATCH/DELETE /api/stores/:storeId/members` — gestão da equipe da loja (com hierarquia RBAC).
- `GET/PATCH /api/stores/:storeId/branding` e `POST /api/stores/:storeId/branding/assets` — identidade visual e upload no Storage.
- `/api/stores/:storeId/builder/*`, `/api/stores/:storeId/qrcodes/*` e `/api/stores/:storeId/push/*` — Editor Visual, QR Codes e Web Push.

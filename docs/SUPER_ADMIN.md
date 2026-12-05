# Fase 4 — Painel Super Admin (`platform_owner`)

## Visão Geral
O **Painel Super Admin** é a central administrativa global do **ZapStore SaaS**, completamente isolada do painel operacional dos lojistas (`/admin/*`) e acessível exclusivamente por usuários autenticados via **Supabase Auth** cujo registro ativo em `public.platform_roles` seja `platform_owner`.

Nenhuma funcionalidade administrativa global é exposta no painel dos lojistas, e nem mesmo `platform_support`, `store_owner` ou credenciais locais legadas conseguem acessar `/super-admin/*` ou `/api/super-admin/*`.

---

## Arquitetura de Segurança (Defesa em Profundidade)

1. **Frontend (`SuperAdminRoute` + `SuperAdminLayout`):**
   - Rotas `/super-admin/*` usam um guarda dedicado (`SuperAdminRoute` em `App.tsx`) e layout institucional próprio (`components/super-admin/SuperAdminLayout.tsx`).
   - Lojistas e usuários sem `platform_owner` recebem tela de bloqueio imediata e nunca veem os menus ou dados globais.
2. **Backend Express (`requireAuth` + `requirePlatformOwner`):**
   - Todas as rotas de `/api/super-admin/*` (`server/modules/superAdmin/superAdmin.routes.ts`) passam pelos middlewares `requireAuth` e `createRequirePlatformOwner()`.
   - Usuários não autenticados recebem `401 AUTH_REQUIRED`; lojistas e `platform_support` recebem `403 PLATFORM_OWNER_REQUIRED`.
   - Validação de serviço (`assertPlatformOwner`) reforça a checagem em cada método de `server/services/superAdminService.ts`.
3. **Banco de Dados PostgreSQL (Migration `0010` + RLS + Imutabilidade):**
   - `public.platform_settings` (singleton global): RLS habilitada com políticas `SELECT` e `UPDATE` exclusivas para `public.is_platform_owner(auth.uid())`.
   - `public.platform_audit_logs`: tabela append-only com RLS `SELECT`/`INSERT` exclusiva para `public.is_platform_owner(auth.uid())` e trigger `prevent_platform_audit_log_mutation()` que rejeita qualquer `UPDATE` ou `DELETE` (`SQLSTATE 42501`).
   - Proteções contra auto-rebaixamento do próprio `platform_owner`, remoção do último `platform_owner` ativo e liberação de `paid_features_enabled = true` fora de `plan_activation_status = 'active_paid'`.

---

## Rotas do Frontend (`/super-admin/*`)

| Rota | Tela | Funcionalidade |
|---|---|---|
| `/super-admin` | `views/super-admin/SuperAdminDashboard.tsx` | KPIs reais (total, ativas, trial/pendentes, suspensas/canceladas, usuários, domínios), distribuição por plano, lojas recentes e últimas ações de auditoria |
| `/super-admin/stores` | `views/super-admin/SuperAdminStores.tsx` | Listagem, pesquisa, filtros (status, plano, segmento), cadastro manual de loja (com convite seguro SHA-256) e ações rápidas de status |
| `/super-admin/stores/:storeId` | `views/super-admin/SuperAdminStoreDetail.tsx` | Visualização e edição completa da loja, plano, ciclo de vida (ativar, suspender, reativar, cancelar com motivo), identidade visual, domínios, equipe e convites |
| `/super-admin/users` | `views/super-admin/SuperAdminUsers.tsx` | Listagem de usuários reais, concessão/revogação de `platform_support`/`platform_owner` (com trava anti-auto-rebaixamento) e gestão de vínculos em lojas |
| `/super-admin/plans` | `views/super-admin/SuperAdminPlans.tsx` | Visão geral dos planos, modo de cobrança (manual) e atualização rápida do plano/status comercial de cada estabelecimento |
| `/super-admin/settings` | `views/super-admin/SuperAdminSettings.tsx` | Configurações gerais da plataforma (`public.platform_settings`) com sanitização contra HTML/JS |
| `/super-admin/audit-logs` | `views/super-admin/SuperAdminAuditLogs.tsx` | Histórico imutável de auditoria com filtros por tipo de recurso, ação e busca textual |

---

## Endpoints da API (`/api/super-admin/*`)

- `GET /api/super-admin/dashboard`
- `GET /api/super-admin/stores` (`?search=&status=&plan=&segment=`)
- `POST /api/super-admin/stores` (cadastro manual + auditoria)
- `GET /api/super-admin/stores/:storeId`
- `PATCH /api/super-admin/stores/:storeId`
- `POST /api/super-admin/stores/:storeId/status` (`activate | suspend | reactivate | cancel`)
- `GET /api/super-admin/plans`
- `GET /api/super-admin/users` (`?search=&roleFilter=`)
- `PATCH /api/super-admin/users/:userId/platform-role`
- `POST /api/super-admin/users/:userId/memberships`
- `DELETE /api/super-admin/memberships/:membershipId`
- `GET /api/super-admin/settings`
- `PATCH /api/super-admin/settings`
- `GET /api/super-admin/audit-logs` (`?action=&targetType=&search=&limit=`)

---

## Como Promover o Primeiro `platform_owner` com Segurança

Por regra de segurança, o papel `platform_owner` **nunca** pode ser concedido pelo cadastro público nem por API sem um `platform_owner` existente. Para promover sua própria conta (criada previamente via `/admin/login` ou Supabase Auth):

1. Acesse o **SQL Editor** do seu projeto no Supabase Dashboard (executado com permissão privilegiada do banco).
2. Execute a query abaixo substituindo pelo e-mail real da sua conta:

```sql
INSERT INTO public.platform_roles (user_id, role, status)
SELECT id, 'platform_owner', 'active'
FROM auth.users
WHERE lower(email) = lower('seu-email-de-proprietario@seudominio.com')
ON CONFLICT (user_id)
DO UPDATE SET role = 'platform_owner', status = 'active', updated_at = NOW();
```

3. Faça login em `/admin/login` com esse e-mail e senha; você será direcionado automaticamente para `/super-admin` (ou poderá acessar via botão **Painel Super Admin** se também gerenciar uma loja).

---

## Testes Automatizados

Execute a suíte dedicada contra PostgreSQL + Express + RLS reais (em transação revertida):

```bash
npm run test:super-admin
```

# Autenticação Real e Controle de Acesso (Etapa 2.3)

Este documento descreve a arquitetura de autenticação oficial via **Supabase Auth**, o modelo de permissões baseado em papéis (**RBAC**) com 7 papéis iniciais, as políticas **RLS** de menor privilégio e a suíte de testes de segurança.

---

## 1. Arquitetura Separada (Autenticação vs. Autorização)

| Camada | Arquivo | Responsabilidade exclusiva |
|---|---|---|
| **Autenticação (Backend)** | `server/services/authService.ts` | Valida tokens JWT oficiais contra o Supabase Auth (`auth.getUser(token)`), sincroniza `public.profiles` e atualiza apenas campos seguros do perfil. |
| **Autorização (Backend)** | `server/services/authorizationService.ts` | Carrega `platform_roles` e `store_members` diretamente do PostgreSQL, valida permissões por loja, bloqueia cross-tenant e gerencia associação de usuários a estabelecimentos. |
| **Middlewares Express** | `server/middleware/authMiddleware.ts` | `createRequireAuthMiddleware`, `createRequireStorePermissionMiddleware`, `createRequirePlatformPermissionMiddleware`. |
| **Matriz RBAC Compartilhada** | `packages/business-rules/rbac.ts` + `server/policies/accessPolicies.ts` | Matriz canônica dos 7 papéis e regras de hierarquia. |
| **Autenticação (Frontend)** | `src/services/auth/authService.ts` | Login e-mail/senha, cadastro, logout, recuperação de senha (`resetPasswordForEmail` / `updateUser`), restauração e escuta de sessão oficial Supabase Auth (sem senhas em `localStorage`). |
| **Autorização (Frontend)** | `src/services/auth/authorizationService.ts` + `src/contexts/AuthContext.tsx` | Consome `/api/auth/me` e `/api/stores/*` com Bearer Token; aplica proteção de rotas/UX no React (nunca como camada definitiva de segurança). |

---

## 2. Matriz Oficial de Permissões (7 Papéis — Menor Privilégio)

### Papéis Globais (`public.platform_roles`)
| Papel | Escopo | Permissões | Como é concedido |
|---|---|---|---|
| **`platform_owner`** | Global (todas as lojas e plataforma) | Todas (`store:*`, `catalog:*`, `orders:*`, `finance:*`, `team:*`, `settings:*`, `platform:read`, `platform:manage`) | **Exclusivamente** via SQL administrativo ou `service_role` no servidor. Bloqueado por API (`403`), RLS e trigger `guard_platform_roles_mutation` (`42501`). |
| **`platform_support`** | Global (somente leitura) | `store:read`, `catalog:read`, `orders:read`, `finance:read`, `team:read`, `settings:read`, `platform:read` | Exclusivamente via administração do servidor (nunca pelo cliente). |

### Papéis por Estabelecimento (`public.store_members`)
| Papel | Leitura Loja/Catálogo | Catálogo (escrita) | Pedidos (gestão) | Pagamentos / Caixa | Financeiro (leitura) | Financeiro (gestão) | Configurações / Visual | Equipe (leitura / gestão) | Domínios |
|---|---|---|---|---|---|---|---|---|---|
| **`store_owner`** | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Sim / Todos os papéis da loja | Sim |
| **`store_admin`** | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Sim / `store_admin`, `manager`, `attendant`, `cashier` | Não |
| **`manager`** | Sim | Sim | Sim | Sim | Sim | Não | Somente leitura | Sim / `attendant`, `cashier` | Não |
| **`attendant`** | Sim | Não | Sim | Não | Não | Não | Não | Não | Não |
| **`cashier`** | Sim | Não | Sim | Sim | Sim | Não | Não | Não | Não |

---

## 3. Endpoints Protegidos da API Express

- `GET /api/auth/me` — retorna usuário autenticado, `platformRole`, `memberships[]` e permissões efetivas (requer Bearer JWT válido).
- `PATCH /api/auth/profile` — atualiza apenas `full_name` e `phone` do usuário autenticado (rejeita `role`/`platform_role` com `403`).
- `POST /api/auth/platform-role` — explicitamente bloqueado com `403 PLATFORM_OWNER_FORBIDDEN`.
- `GET /api/stores` — lista apenas estabelecimentos aos quais o usuário está associado (ou todos para `platform_owner`/`platform_support`).
- `POST /api/stores` — cria loja forçando `owner_id = req.auth.user.id` (trigger cria `store_owner` + `store_settings`).
- `GET /api/stores/:storeId` — requer `store:read` na loja `:storeId`.
- `PATCH /api/stores/:storeId/settings` — requer `settings:write` (`store_owner`, `store_admin`, `platform_owner`); rejeita `store_id` divergente no body (`403`).
- `GET /api/stores/:storeId/members` — requer `team:read`.
- `POST /api/stores/:storeId/members` — requer `team:manage` + hierarquia; associa usuário existente por `email` ou `userId` (bloqueia `platform_owner` com `403` e duplicados com `409`).
- `PATCH /api/stores/:storeId/members/:memberId` — requer `team:manage` + hierarquia; bloqueia auto-alteração de papel e remoção do último `store_owner`.
- `DELETE /api/stores/:storeId/members/:memberId` — requer `team:manage` + hierarquia; bloqueia remoção do último `store_owner`.

---

## 4. Transição Temporária do Login Legado

Conforme solicitado, o acesso local legado foi preservado temporariamente em uma aba secundária na tela `/admin/login` (**"Usar acesso local legado (temporário)"**), enquanto o fluxo padrão já utiliza **Supabase Auth** (login e-mail/senha, criação de conta, recuperação de senha em `/admin/reset-password`, restauração automática de sessão e tela `/admin/team`). Quando o novo login estiver validado em produção com suas contas reais, o modo legado poderá ser removido com segurança.

---

## 5. Suíte de Testes (`npm run test:auth`)

Executa os 6 cenários obrigatórios contra a **API Express real** e o **PostgreSQL real com RLS ativa** dentro de uma transação revertida (`ROLLBACK`):

1. **Usuário não autenticado:** `401` na API e `0` linhas para role `anon` via RLS.
2. **Usuário autenticado sem associação:** `memberships: []`, `403` ao tentar acessar loja e `0` linhas via RLS.
3. **Proprietário da loja (`store_owner`):** leitura, edição de configurações, associação de equipe, bloqueio de duplicidade (`409`) e isolamento RLS validados.
4. **Funcionário (`attendant` / `cashier`):** leitura permitida (`200`), bloqueio `403` na API e bloqueio RLS/trigger ao tentar alterar configurações ou permissões.
5. **Acesso a loja não autorizada (cross-tenant):** `403` na API (incluindo `store_id` falsificado no body) e `0` linhas via RLS.
6. **Tentativa de auto-promoção a `platform_owner`:** bloqueada com `403` em todos os endpoints e bloqueada diretamente no PostgreSQL por RLS + trigger `guard_platform_roles_mutation` (`42501`).

# Modelagem do Banco de Dados do SaaS (Etapa 2.2)

Este documento descreve o núcleo relacional Multi-Tenant do **ZapStore SaaS** no PostgreSQL / Supabase, implementado de forma versionada e reversível nas migrations `0003` e `0004`.

---

## 1. Separação de Camadas (Global vs. Tenant)

Para impedir vazamento de privilégios ou mistura de responsabilidades entre a plataforma e os estabelecimentos:

1. **Camada de Autenticação (gerenciada pelo Supabase Auth):**
   - `auth.users` — credenciais, hash de senhas, e-mail, sessões e JWTs. **Nenhuma senha é armazenada em `public.*`.**
2. **Camada de Identidade e Privilégios Globais da Plataforma:**
   - `public.profiles` — dados de perfil do usuário (`full_name`, `phone`).
   - `public.platform_roles` — papéis globais (`platform_owner`, `platform_admin`, `platform_support`), completamente isolados das lojas e **bloqueados para escrita via cliente**.
3. **Camada Multi-Tenant (Estabelecimentos):**
   - `public.stores` — estabelecimentos independentes (tenants).
   - `public.store_members` — associação `N:N` usuário ↔ estabelecimento com papéis restritos ao tenant (`owner`, `manager`, `staff`).
   - `public.store_settings` — identidade visual, aparência e configurações gerais (`1:1` por loja).
   - `public.store_domains` — subdomínios e domínios personalizados (`1:N` por loja).

> **Escopo desta etapa:** ainda não cria tabelas comerciais (`products`, `categories`, `banners`, `orders`, `coupons`), que virão nas etapas seguintes referenciando `public.stores(id)`.

---

## 2. Diagrama de Relacionamentos

```text
auth.users (Supabase Auth)
   │ 1:1 (ON DELETE CASCADE)
   ▼
public.profiles
   ├── 1:0..1 ──► public.platform_roles (global; escrita bloqueada ao cliente)
   ├── 1:N    ──► public.stores (owner_id, ON DELETE RESTRICT)
   └── 1:N    ──► public.store_members (user_id, ON DELETE CASCADE)

public.stores (Tenant)
   ├── 1:N ──► public.store_members (UNIQUE(store_id, user_id))
   ├── 1:1 ──► public.store_settings (UNIQUE(store_id))
   └── 1:N ──► public.store_domains (UNIQUE(hostname), máx. 1 is_primary=true)
```

---

## 3. Dicionário de Tabelas

### 3.1 `public.profiles`
| Coluna | Tipo | Regras | Descrição |
|---|---|---|---|
| `id` | `UUID` | `PK`, `FK -> auth.users(id) ON DELETE CASCADE` | Mesmo UUID do usuário no Supabase Auth. |
| `full_name` | `TEXT` | `NOT NULL`, 2–120 chars | Nome completo de exibição. |
| `phone` | `TEXT` | `NULL`, regex telefone | Telefone opcional do usuário. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Data de criação com timezone. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` (trigger) | Última atualização com timezone. |

### 3.2 `public.platform_roles` *(Global — isolada)*
| Coluna | Tipo | Regras | Descrição |
|---|---|---|---|
| `user_id` | `UUID` | `PK`, `FK -> profiles(id) ON DELETE CASCADE` | Usuário com papel global na plataforma. |
| `role` | `TEXT` | `IN ('platform_owner', 'platform_admin', 'platform_support')` | Nível de privilégio global. |
| `status` | `TEXT` | `IN ('active', 'revoked')`, default `'active'` | Estado do privilégio. |
| `granted_by` | `UUID` | `NULL`, `FK -> profiles(id) ON DELETE SET NULL` | Auditoria de quem concedeu o papel. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamps com timezone. |

### 3.3 `public.stores`
| Coluna | Tipo | Regras | Descrição |
|---|---|---|---|
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Identificador único do estabelecimento (tenant). |
| `name` | `TEXT` | `NOT NULL`, 2–120 chars | Nome comercial da loja. |
| `slug` | `TEXT` | `UNIQUE`, minúsculo, 3–63 chars, formato URL, lista de slugs reservados bloqueada | Identificador amigável único (ex.: `burger-lab`). |
| `status` | `TEXT` | `IN ('trial', 'active', 'suspended', 'archived')`, default `'trial'` | Ciclo de vida do tenant. |
| `owner_id` | `UUID` | `NOT NULL`, `FK -> profiles(id) ON DELETE RESTRICT` | Responsável principal do estabelecimento. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamps com timezone. |

### 3.4 `public.store_members`
| Coluna | Tipo | Regras | Descrição |
|---|---|---|---|
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Identificador do vínculo. |
| `store_id` | `UUID` | `NOT NULL`, `FK -> stores(id) ON DELETE CASCADE`, **imutável** | Loja associada. |
| `user_id` | `UUID` | `NOT NULL`, `FK -> profiles(id) ON DELETE CASCADE` | Usuário associado. |
| `role` | `TEXT` | `IN ('owner', 'manager', 'staff')` | Papel restrito ao escopo da loja. |
| `status` | `TEXT` | `IN ('invited', 'active', 'suspended', 'removed')`, default `'active'` | Estado da associação. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamps com timezone. |
| **Constraint única** | `uq_store_members_store_user` | `UNIQUE (store_id, user_id)` | Impede associação duplicada do mesmo usuário à mesma loja. |

### 3.5 `public.store_settings`
| Coluna | Tipo | Regras | Descrição |
|---|---|---|---|
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Identificador do registro. |
| `store_id` | `UUID` | `NOT NULL`, `UNIQUE`, `FK -> stores(id) ON DELETE CASCADE`, **imutável** | Relação 1:1 com a loja. |
| `logo_url` | `TEXT` | `NULL`, `^https?://` | URL pública da logo (ex.: Supabase Storage). |
| `primary_color` | `TEXT` | `NOT NULL DEFAULT '#0012d5'`, hex `#RRGGBB` | Cor principal da vitrine. |
| `secondary_color` | `TEXT` | `NOT NULL DEFAULT '#111827'`, hex `#RRGGBB` | Cor secundária da vitrine. |
| `accent_color` | `TEXT` | `NOT NULL DEFAULT '#16a34a'`, hex `#RRGGBB` | Cor de destaque/CTA. |
| `font_family` | `TEXT` | `NOT NULL DEFAULT 'DM Sans'`, 2–80 chars | Tipografia da vitrine. |
| `appearance_config` | `JSONB` | `NOT NULL DEFAULT '{}'`, objeto JSON | Layout, estilo de cabeçalho, raio de cards, banner etc. |
| `general_config` | `JSONB` | `NOT NULL DEFAULT '{}'`, objeto JSON | WhatsApp, endereço, pedido mínimo, horários, moeda, fuso etc. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamps com timezone. |

### 3.6 `public.store_domains`
| Coluna | Tipo | Regras | Descrição |
|---|---|---|---|
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Identificador do domínio. |
| `store_id` | `UUID` | `NOT NULL`, `FK -> stores(id) ON DELETE CASCADE`, **imutável** | Loja dona do domínio. |
| `hostname` | `TEXT` | `UNIQUE`, minúsculo, 4–253 chars, FQDN válido | Host completo (ex.: `minhaloja.zapstore.com` ou `pedido.minhaloja.com.br`). |
| `domain_type` | `TEXT` | `IN ('subdomain', 'custom')`, default `'subdomain'` | Tipo do domínio. |
| `verification_status` | `TEXT` | `IN ('pending', 'verified', 'failed', 'disabled')`, default `'pending'` | Estado de verificação DNS/SSL. |
| `is_primary` | `BOOLEAN` | `NOT NULL DEFAULT false` (índice único parcial: máx. 1 por loja) | Domínio canônico da loja. |
| `verified_at` | `TIMESTAMPTZ` | Obrigatório quando `verification_status = 'verified'` | Momento da verificação. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamps com timezone. |

---

## 4. Garantias de Segurança (Defesa em Profundidade)

1. **Bloqueio de auto-promoção para `platform_owner`:**
   - `platform_roles` tem RLS ativa sem políticas de `INSERT`/`UPDATE`/`DELETE`.
   - Além disso, o trigger `trg_platform_roles_guard_mutation` lança erro `42501` para qualquer escrita vinda de `anon` ou `authenticated`.
   - Apenas o backend com `service_role` ou acesso administrativo SQL pode promover um `platform_owner`.
2. **Não confiar em `store_id` enviado pelo frontend:**
   - Todas as políticas RLS validam a identidade via `public.current_actor_id()` (claim `sub` do JWT do Supabase Auth) cruzada com `public.store_members` no banco.
   - O trigger `prevent_store_id_change()` impede alterar `store_id` em `UPDATE` para mover registros entre estabelecimentos.
3. **Sem senhas manuais:**
   - Toda autenticação passa pelo Supabase Auth (`auth.users`); o trigger `trg_auth_users_create_profile` cria automaticamente o registro em `public.profiles`.
4. **Bootstrap consistente de loja:**
   - Ao inserir em `public.stores`, o trigger `trg_stores_bootstrap_defaults` cria automaticamente o vínculo `owner` em `public.store_members` e o registro padrão em `public.store_settings`.

---

## 5. Migrations e Rollbacks

- **Aplicação forward (não destrutiva):**
  - `supabase/migrations/0003_saas_core_tenants.sql`
  - `supabase/migrations/0004_saas_core_triggers_and_rls.sql`
  - Comandos: `npm run db:status`, `npm run db:migrate`, `npm run test:schema`
- **Reversão controlada (somente manual em desenvolvimento/homologação, na ordem inversa):**
  1. `supabase/rollbacks/0004_saas_core_triggers_and_rls.down.sql`
  2. `supabase/rollbacks/0003_saas_core_tenants.down.sql`

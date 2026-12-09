# Modelagem do Banco de Dados (PostgreSQL + Supabase RLS)

O banco de dados utiliza migrations versionadas e reversíveis em `supabase/migrations/0001` a `0014` (com rollbacks correspondentes em `supabase/rollbacks/`).

> **Regra obrigatória:** **nunca** reescreva ou apague migrations já aplicadas (`0001`–`0014`). Qualquer nova alteração estrutural deve ser adicionada como migration `0015_+` com script de rollback.

---

## 1. Por que `store_id` + RLS são mantidos na Loja Única

Mesmo operando com **uma única loja fixa** por repositório/projeto Supabase, o schema preserva `store_id` e todas as políticas de **Row Level Security (`ENABLE` + `FORCE ROW LEVEL SECURITY`)** porque:
- Garante defesa em profundidade: mesmo que uma consulta ou token tente acessar dados sem vínculo ativo em `public.store_members`, o PostgreSQL bloqueia diretamente no motor do banco;
- Mantém compatibilidade integral com as 14 migrations já aplicadas e com os 5 papéis RBAC da equipe (`store_owner`, `store_admin`, `manager`, `attendant`, `cashier`);
- Impede acesso direto não autorizado da chave pública `anon` (migration `0009` revoga privilégios residuais em `public.*`).

---

## 2. Principais Tabelas Ativas

| Tabela | Migration | Finalidade |
|---|---|---|
| `public.schema_migrations` / `public.system_metadata` | `0001` | Controle transacional de migrations e metadados técnicos (RLS ativa). |
| `storage.buckets` (`store-assets`) | `0002` / `0008` | Bucket de mídia da loja com RLS por `stores/<store_id>/`. |
| `public.profiles` | `0003` | Perfil estendido 1:1 com `auth.users` (nenhuma senha em `public.*`). |
| `public.stores` | `0003` / `0007` | Registro da loja única (`id`, `name`, `commercial_name`, `slug`, `status`, `owner_id`). |
| `public.store_members` | `0003` / `0005` | Vínculo equipe ↔ loja com 5 papéis RBAC e proteção do último `store_owner`. |
| `public.store_settings` | `0003` / `0008` / `0014` | Identidade visual (logo, favicon, cores, tipografia incluindo `Jost`, `appearance_config`, `general_config`). |
| `public.store_builder_configs` / `public.store_builder_versions` | `0011` | Rascunho, publicação e histórico de versões do Visual Store Builder. |
| `public.push_subscriptions` / `public.push_notification_preferences` | `0012` | Assinaturas Web Push VAPID (lojista e cliente por pedido) e preferências de alerta. |
| `public.store_qr_codes` | `0013` | QR Codes estáticos e dinâmicos (`/q/:shortCode`), personalização visual e contagem de leituras. |

---

## 3. Garantias de Segurança no Schema

1. **Imutabilidade de `store_id`:** triggers bloqueiam qualquer `UPDATE` que tente alterar `store_id` em tabelas filhas.
2. **Escopo autenticado obrigatório:** o backend executa consultas autenticadas dentro de `withAuthenticatedRlsScope` (`SET LOCAL ROLE authenticated` + claims do JWT validado no Supabase Auth).
3. **Sem acesso direto anônimo:** `REVOKE ALL FROM anon` nas tabelas sensíveis (`store_builder_*`, `push_*`, `store_qr_codes`, etc.); leituras públicas passam exclusivamente por endpoints filtrados da API Express.

# supabase/migrations/

Migrations SQL versionadas, idempotentes e **não destrutivas** para o banco PostgreSQL do Supabase.

## Convenção de nomes

- Formato obrigatório: `NNNN_descricao_em_snake_case.sql` (ex.: `0001_core_infrastructure.sql`).
- O checksum SHA-256 de cada arquivo aplicado é gravado em `public.schema_migrations`. Nunca altere uma migration já aplicada em produção; crie sempre uma nova versão.
- O runner (`server/db/migrator.ts`) bloqueia automaticamente comandos destrutivos (`DROP TABLE`, `DROP SCHEMA`, `DROP DATABASE`, `TRUNCATE`).

## Migrations atuais (Etapa 2.1 — Núcleo de Infraestrutura)

1. `0001_core_infrastructure.sql` — extensão `pgcrypto`, tabela `public.schema_migrations` (com RLS), função `public.set_updated_at()` e tabela técnica `public.system_metadata` (com RLS).
2. `0002_storage_core_buckets.sql` — preparação idempotente do bucket `store-assets` no Supabase Storage (limite 5 MB, formatos `jpeg`/`png`/`webp`).

## Próximas etapas (ainda não criadas)

- Tabelas comerciais Multi-Tenant (`plans`, `profiles`, `stores`, `store_members`, `subscriptions`, `categories`, `products`, `banners`, `coupons`, `orders`, `order_items`, `reviews`, `customer_loyalty`) com isolamento por `store_id` e políticas RLS.

## Comandos

```bash
npm run db:status    # Lista migrations descobertas, aplicadas e pendentes
npm run db:migrate   # Aplica somente migrations pendentes dentro de transações
```

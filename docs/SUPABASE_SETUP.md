# Guia de Configuração — Supabase Dedicado por Loja

Cada estabelecimento utiliza **seu próprio projeto Supabase** (PostgreSQL + Auth + Storage), mantendo isolamento físico total entre lojas além da Row Level Security (RLS) no banco.

> **Segurança:** nunca coloque `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` ou `VAPID_PRIVATE_KEY` em variáveis `VITE_`, no código-fonte ou no controle de versão.

---

## 1. Configuração no Supabase Dashboard

1. **Chaves de API (`Project Settings` → `API`):**
   - **Project URL** → `SUPABASE_URL` e `VITE_SUPABASE_URL`
   - **Chave `anon` / `publishable`** → `SUPABASE_ANON_KEY` e `VITE_SUPABASE_ANON_KEY`
   - **Chave `service_role` / `secret`** → apenas `SUPABASE_SERVICE_ROLE_KEY` (server-side)
2. **Conexão PostgreSQL (`Project Settings` → `Database` → `Connection string` → `URI`):**
   - Use o **Session Pooler** (porta `5432`) para deploy serverless (Vercel/Cloud Run) e cole em `DATABASE_URL`.
3. **Autenticação (`Authentication` → `URL Configuration`):**
   - **Site URL:** URL pública oficial da loja (`APP_URL`, ex.: `https://minhaloja.com.br`)
   - **Redirect URLs:** cadastre `http://localhost:3000/admin/reset-password` (dev) e `https://minhaloja.com.br/admin/reset-password` (produção).
4. **Storage:**
   - A migration `0002_storage_core_buckets.sql` cria automaticamente o bucket `store-assets` (`5 MB`, `image/jpeg`, `image/png`, `image/webp`) e a migration `0008` aplica RLS isolada por `stores/<store_id>/`.

---

## 2. Provisionamento rápido da loja

Com o `.env` preenchido:

```bash
npm run setup:store
```

Em seguida:
1. Copie o `STORE_ID` exibido no terminal para `STORE_ID="..."` no `.env` e nas variáveis de ambiente da Vercel/provedor.
2. Caso o script tenha gerado novas chaves VAPID, salve `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`.
3. Valide a conexão completa com:

```bash
npm run db:check
```

---

## 3. Variáveis em produção (`NODE_ENV=production`)

- Defina `REQUIRE_SUPABASE="true"` e `REQUIRE_DATABASE="true"` para falhar cedo se faltar alguma credencial.
- Defina `APP_URL` e `CORS_ALLOWED_ORIGINS` com o domínio oficial da loja (nunca wildcard `*`).
- Configure o domínio próprio da loja diretamente no provedor de hospedagem (ex.: Vercel Domains + DNS A/CNAME).

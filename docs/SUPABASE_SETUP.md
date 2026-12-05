# Guia de Configuração — Supabase PostgreSQL, Auth e Storage

Este documento orienta a configuração real do **Supabase** (PostgreSQL, Auth e Storage) nos ambientes **local (`development`)** e **produção (`production`)** do **ZapStore SaaS**.

> **Regra de segurança inegociável:** nunca coloque `SUPABASE_SERVICE_ROLE_KEY` ou `DATABASE_URL` em variáveis com prefixo `VITE_`, no código-fonte ou em arquivos versionados. O cliente do navegador (`src/lib/supabase.ts`) bloqueia automaticamente qualquer chave `service_role`.

---

## 1. O que configurar no painel do Supabase

Acesse seu projeto no **Supabase Dashboard** e verifique os seguintes pontos:

1. **Chaves de API (`Project Settings` → `API`):**
   - Copie a **Project URL**.
   - Copie a chave pública (**`anon` / `publishable`**) para uso no frontend e em operações públicas do servidor.
   - Copie a chave secreta (**`service_role` / `secret`**) **exclusivamente** para o backend Express.

2. **Conexão PostgreSQL (`Project Settings` → `Database` → `Connection string` → `URI`):**
   - Para ambientes serverless/containers (como Cloud Run / AI Studio / Vercel) ou redes IPv4, prefira o **Session Pooler** (porta `5432`) ou **Direct Connection** (se IPv6 estiver disponível no host).
   - Substitua o marcador de senha pela senha do banco do seu projeto apenas no seu `.env` local ou no painel de Secrets de produção.

3. **Autenticação (`Authentication` → `URL Configuration`):**
   - **Site URL:**
     - Local: `http://localhost:3000`
     - Produção: URL pública oficial do seu app (mesmo valor de `APP_URL`).
   - **Redirect URLs:** cadastre `http://localhost:3000/**` (desenvolvimento) e a URL oficial de produção (`https://SEU-DOMINIO/**`).

4. **Storage (`Storage`):**
   - A migration `0002_storage_core_buckets.sql` cria automaticamente e de forma idempotente o bucket `store-assets` (limite `5 MB`, formatos `image/jpeg`, `image/png`, `image/webp`).

---

## 2. Variáveis de ambiente obrigatórias e opcionais

### A. Variáveis do Backend (estritamente server-side — NUNCA usar prefixo `VITE_`)

| Variável | Onde obter | Local (`development`) | Produção (`production`) | Finalidade |
|---|---|---|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL | Obrigatória quando integrar com Supabase | Obrigatória (`REQUIRE_SUPABASE=true`) | Endpoint base dos serviços Auth e Storage no servidor |
| `SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon/publishable key | Recomendada | Recomendada | Cliente server-side com escopo público/RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → service_role/secret key | Obrigatória para Auth Admin / Storage Admin | Obrigatória (`REQUIRE_SUPABASE=true`) | Operações administrativas no servidor |
| `DATABASE_URL` | Supabase → Project Settings → Database → Connection string (URI) | Obrigatória para migrations e pool `pg` | Obrigatória (`REQUIRE_DATABASE=true`) | Conexão direta/pooler com PostgreSQL |
| `DATABASE_SSL` | Configuração local | `true` (Supabase nuvem) ou `false` (Postgres local sem TLS) | `true` | Ativa TLS na conexão PostgreSQL |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | Configuração local | `false` (padrão compatível com pooler) ou `true` com CA configurada | Conforme certificado CA do provedor | Validação estrita do certificado TLS |
| `DATABASE_POOL_MAX` | Configuração local | `10` (padrão) | Ajustar conforme plano do Supabase (ex.: `10`) | Máximo de conexões simultâneas no pool |
| `DATABASE_STATEMENT_TIMEOUT_MS` | Configuração local | `10000` (10s) | `10000` | Timeout máximo por consulta SQL |
| `REQUIRE_SUPABASE` | Configuração local | `false` (ou `true` após configurar) | `true` | Falha na inicialização se faltar `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` |
| `REQUIRE_DATABASE` | Configuração local | `false` (ou `true` após configurar) | `true` | Falha na inicialização se faltar `DATABASE_URL` |

### B. Variáveis do Frontend (chaves públicas — prefixo obrigatório `VITE_`)

| Variável | Onde obter | Local (`development`) | Produção (`production`) | Finalidade |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API → Project URL | Mesma URL do projeto Supabase | Mesma URL do projeto Supabase | URL pública usada pelo SDK no navegador |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon/publishable key | Somente chave pública (`anon`) | Somente chave pública (`anon`) | Chave pública do navegador (protegida por RLS) |

---

## 3. Passo a passo para aplicar migrations e validar a conexão

1. Copie `.env.example` para `.env` e preencha as variáveis do seu projeto Supabase:
   ```bash
   cp .env.example .env
   ```

2. Consulte as migrations descobertas e o status atual:
   ```bash
   npm run db:status
   ```

3. Aplique as migrations iniciais do núcleo (não destrutivas e transacionais):
   ```bash
   npm run db:migrate
   ```
   Isso executa:
   - `0001_core_infrastructure.sql` (extensão `pgcrypto`, tabela `public.schema_migrations` com RLS, função `public.set_updated_at()`, tabela técnica `public.system_metadata` com RLS).
   - `0002_storage_core_buckets.sql` (criação idempotente do bucket `store-assets`).

4. Valide a conexão real com PostgreSQL, Supabase Auth e Supabase Storage:
   ```bash
   npm run db:check
   ```
   Ou via endpoint HTTP com o servidor rodando (`npm run dev`):
   ```bash
   curl -i http://127.0.0.1:3000/api/health/db
   ```

5. Execute os testes de integração e contratos:
   ```bash
   npm run test:db
   npm run test:health
   ```

---

## 4. Ambiente local com Supabase CLI (opcional)

O arquivo `supabase/config.toml` já está preparado caso deseje executar uma instância local via Supabase CLI (`supabase start`). Nesse caso, utilize as credenciais locais exibidas pelo comando `supabase status` no seu `.env` local e defina `DATABASE_SSL="false"`.

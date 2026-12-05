# Guia de Execução Local e Ambientes — ZapStore SaaS

Este guia explica como configurar os ambientes (`development`, `test` e `production`), iniciar o servidor Express integrado ao frontend Vite e validar o endpoint `/health`.

---

## 1. Pré-requisitos

- **Node.js 22+**
- **npm**

Instale as dependências uma única vez:

```bash
npm install
```

---

## 2. Configuração de variáveis de ambiente

Copie o arquivo modelo para `.env` na raiz do projeto:

```bash
cp .env.example .env
```

> **Segurança:**
> - **Nunca** versione o arquivo `.env` nem coloque credenciais reais no código.
> - Segredos do servidor (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) **nunca** devem usar prefixo `VITE_`.
> - O frontend lê exclusivamente variáveis com prefixo `VITE_` (`src/config/env.ts`).

### Regras de validação por ambiente (`server/config/env.ts`)

| Ambiente (`NODE_ENV`) | Comportamento | Variáveis obrigatórias |
|---|---|---|
| **`development`** (padrão) | Sobe Express + Vite middleware na porta `3000`, permite origens locais (`http://localhost:3000`, `http://127.0.0.1:3000`) e registra logs JSON no nível `info`. | `PORT` (1–65535), `API_BODY_LIMIT` (`b`/`kb`/`mb`), `LOG_LEVEL`. |
| **`test`** | Logs silenciados por padrão (`LOG_LEVEL=silent`), validação ativa e porta efêmera nos scripts de teste. | Mesmas validações de formato de `development`. |
| **`production`** | Serve o build estático de `dist/` junto à API Express e exige configuração explícita de segurança (nunca aceita CORS `*`). | `APP_URL` (HTTP/HTTPS válida), `CORS_ALLOWED_ORIGINS` (origens explícitas), `PORT`, `API_BODY_LIMIT`; além de `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` quando `REQUIRE_SUPABASE=true`. |

---

## 3. Scripts disponíveis (`package.json`)

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o servidor full-stack (`tsx server.ts`) na porta `3000` com Express (`/health`, `/api/*`) + frontend Vite. |
| `npm run dev:web` | Inicia apenas o servidor Vite na porta `3000` (sem rotas Express). |
| `npm run dev:api` | Inicia apenas a API Express (`API_ONLY=true tsx server.ts`), sem montar o middleware do Vite. |
| `npm run build` | Compila o bundle de produção do frontend em `dist/`. |
| `npm run start` | Executa o servidor de produção (`node server.ts`, recomenda-se `NODE_ENV=production` após `npm run build`). |
| `npm run preview` | Pré-visualiza localmente o build gerado em `dist/`. |
| `npm run lint` / `npm run typecheck` | Executa verificação completa de tipos TypeScript (`tsc --noEmit`). |
| `npm run test:health` | Sobe a API em ambiente `test` e valida `/health`, `/api/health`, CORS restritivo, 404, limite de payload e validação de `production`. |
| `npm run test:db` | Executa testes de contratos e integração do PostgreSQL, migrations não destrutivas e clientes Supabase. |
| `npm run db:status` | Lista migrations versionadas descobertas, aplicadas e pendentes. |
| `npm run db:migrate` | Aplica migrations SQL pendentes de forma transacional e não destrutiva (requer `DATABASE_URL`). |
| `npm run db:check` | Valida a conexão real com PostgreSQL, Supabase Auth e Supabase Storage. |

> Para configurar seu projeto **Supabase** (PostgreSQL, Auth e Storage), consulte o guia completo em `docs/SUPABASE_SETUP.md`.

---

## 4. Como iniciar e testar localmente

1. **Subir a aplicação completa (frontend + backend):**
   ```bash
   npm run dev
   ```
   - Vitrine: `http://localhost:3000/`
   - Painel Admin: `http://localhost:3000/#/admin/login`
   - Health check direto: `http://localhost:3000/health`
   - Health check via prefixo API: `http://localhost:3000/api/health`

2. **Testar o endpoint `/health` manualmente:**
   ```bash
   curl -i http://127.0.0.1:3000/health
   ```
   Resposta esperada (`200 OK`):
   ```json
   {
     "ok": true,
     "data": {
       "status": "ok",
       "service": "zapstore-api",
       "version": "0.1.0-beta",
       "environment": "development",
       "persistenceMode": "local",
       "uptimeSeconds": 2,
       "timestamp": "2026-12-04T00:00:00.000Z",
       "checks": {
         "envValidated": true,
         "supabaseConfigured": false
       }
     },
     "requestId": "..."
   }
   ```

3. **Rodar as verificações automatizadas:**
   ```bash
   npm run typecheck
   npm run build
   npm run test:health
   ```

4. **Simular execução em produção localmente:**
   ```bash
   npm run build
   NODE_ENV=production APP_URL="http://localhost:3000" CORS_ALLOWED_ORIGINS="http://localhost:3000" npm run start
   ```

# Guia de Execução Local e Provisionamento — Loja Única White-Label

Este guia explica como configurar um ambiente local (`development`), provisionar a loja única com `npm run setup:store` e executar build e testes.

---

## 1. Pré-requisitos

- **Node.js 22+** e **npm**
- Projeto **Supabase** dedicado para o estabelecimento (opcional para prévia local da vitrine; obrigatório para autenticação, PostgreSQL RLS, Storage e Web Push)

```bash
npm install
```

---

## 2. Variáveis de ambiente

Copie `.env.example` para `.env`:

```bash
cp .env.example .env
```

Preencha os dados da loja e do Supabase:

- **Identidade da loja:** `STORE_NAME`, `STORE_SLUG`, `STORE_WHATSAPP`, `OWNER_EMAIL`, `APP_BRAND_NAME` (opcional).
- **Servidor:** `NODE_ENV`, `PORT`, `APP_URL`, `CORS_ALLOWED_ORIGINS`.
- **Supabase & PostgreSQL (server-side, nunca `VITE_`):** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`.
- **Frontend (chaves públicas `VITE_`):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL="/api"`.
- **Web Push (VAPID):** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (server-side), `VAPID_SUBJECT`.

---

## 3. Provisionamento inicial idempotente

Com `DATABASE_URL` e os dados da loja configurados no `.env`, execute:

```bash
npm run setup:store
```

O comando executa 5 etapas idempotentes (pode ser rodado novamente sem duplicar registros):
1. Aplica todas as migrations SQL pendentes (`0001`–`0014`);
2. Localiza ou cria a conta `OWNER_EMAIL` no Supabase Auth + `public.profiles`;
3. Cria ou atualiza o registro da loja em `public.stores` (`status = 'active'`) e `public.store_settings` (com WhatsApp e e-mail);
4. Garante o vínculo `store_owner` em `public.store_members`;
5. Verifica/gera chaves VAPID para Web Push e exibe o `STORE_ID` gerado para você salvar no `.env`.

---

## 4. Comandos principais

| Comando | Descrição |
|---|---|
| `npm run dev` | Sobe Express + Vite na porta `3000` (vitrine em `/` e admin em `/admin/login`) |
| `npm run dev:web` / `dev:api` | Sobe apenas o frontend Vite ou apenas a API Express |
| `npm run build` | Compila produção + Service Worker PWA em `dist/` |
| `npm run start` | Executa o servidor de produção servindo `dist/` + API |
| `npm run lint` / `typecheck` | Verifica tipos TypeScript (`tsc --noEmit`) |
| `npm run setup:store` | Provisiona/atualiza a loja única no banco Supabase |
| `npm run db:status` / `db:migrate` / `db:check` | Status/execução de migrations e diagnóstico de banco/Auth/Storage |
| `npm run test:health` | Testa `/health`, `/api/health`, CORS, 404, payload limit e env |
| `npm run test:schema` | Valida migrations SQL, rollbacks, RLS e validadores |
| `npm run test:builder` | Valida 38 elementos, 14 templates e Visual Store Builder |
| `npm run test:qrcodes` | Valida 10 tipos de QR Code, PIX CRC16, 13 templates e segurança SVG |
| `npm run test:pwa` | Valida ícones PNG, `offline.html`, manifest e Web Push anti-SSRF |
| `npm run test:db` / `test:auth` / `test:tenant` / `test:branding` | Testes de integração contra PostgreSQL real |

---

## 5. URLs locais

- **Vitrine da loja:** `http://localhost:3000/`
- **Rastreio público:** `http://localhost:3000/pedido/<ID>`
- **Login administrativo:** `http://localhost:3000/admin/login`
- **Health checks:** `http://localhost:3000/health` e `http://localhost:3000/api/health/db`

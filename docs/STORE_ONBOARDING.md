# Cadastro Manual e Automático de Estabelecimentos — ZapStore SaaS (Etapa 3.2)

Este documento descreve os dois modelos oficiais de criação de estabelecimentos implementados na plataforma, os estados iniciais, a trava de recursos pagos e o fluxo seguro de convite e ativação do proprietário.

---

## 1. Modelos de Cadastro

### Modelo 1 — Cadastro Manual (`platform_owner`)
- **Interface:** `/admin/platform/stores` (`views/AdminPlatformStores.tsx`, visível na sidebar apenas para quem possui `platform:manage`).
- **API:** `POST /api/onboarding/manual` (protegida por `requireAuth` + `requirePlatformPermission('platform:manage')`).
- **Comportamento transacional no servidor:**
  1. Valida todos os campos (nome comercial, responsável, e-mail, telefone, CPF/CNPJ opcional com dígitos verificadores, segmento, nome da loja, slug e plano).
  2. Bloqueia duplicidade de `slug`, `business_document` (CPF/CNPJ entre lojas não canceladas) e nome comercial duplicado para o mesmo proprietário.
  3. **Se o cliente já possui conta no Supabase Auth:** associa imediatamente `owner_id` + `store_members` (`store_owner`, `active`) e cria `store_settings` iniciais.
  4. **Se o cliente ainda não possui conta:** cria a loja em `pending_setup` (`owner_id = NULL`, `owner_activation_status = 'pending_invite'`), cria `store_settings` iniciais e emite um convite seguro de uso único em `public.store_owner_invitations` (token de 256 bits retornado uma única vez para envio, armazenado no PostgreSQL apenas como hash SHA-256 com validade de 7 dias).

### Modelo 2 — Cadastro Automático (Self-Service)
- **Interface:** `/cadastrar-loja` (`views/StoreSignup.tsx`, também acessível pelo Login e pelo onboarding `NoStoreOnboarding` em `App.tsx`).
- **API:** `POST /api/onboarding/self-service` (protegida por `requireAuth`).
- **Comportamento transacional no servidor:**
  1. Cliente cria conta (ou entra) no Supabase Auth e preenche o formulário validado com verificação de slug em tempo real (`GET /api/onboarding/slug-availability`).
  2. O servidor ignora/rejeita qualquer tentativa de enviar `role`, `platformRole`, `ownerId`, `paidFeaturesEnabled: true` ou `initialStatus: 'active'`.
  3. Em uma única transação PostgreSQL: atualiza `public.profiles`, cria `public.stores` (`owner_id = req.auth.user.id`, `onboarding_source = 'self_service'`), associa `public.store_members` (`role = 'store_owner'`, `status = 'active'`) e inicializa `public.store_settings`.

---

## 2. Estados da Loja e Política de Recursos Pagos

- **Estados oficiais (`public.stores.status`):** `pending_setup`, `trial`, `active`, `suspended`, `canceled`.
- **Estados permitidos na criação:** `pending_setup` (configuração inicial) ou `trial` (avaliação gratuita de 14 dias).
- **Trava de recursos pagos (sem cobrança recorrente nesta etapa):**
  - `paid_features_enabled` nasce **sempre `false`**, com constraint no banco `CHECK (paid_features_enabled = false OR plan_activation_status = 'active_paid')`.
  - Planos pagos (`starter`, `pro`, `enterprise`) iniciam em `trial_limited` ou `pending_payment` até confirmação futura da assinatura.

---

## 3. Convite e Ativação Segura do Proprietário

- **Rota:** `/#/ativar-loja?token=<token>` (`views/ActivateStoreInvite.tsx`).
- **APIs:** `GET /api/onboarding/invitations/:token` (preview com e-mail mascarado) e `POST /api/onboarding/invitations/:token/accept` (requer autenticação).
- **Garantias:**
  - Token de 64 caracteres hex (256 bits) armazenado somente como hash SHA-256 (`token_hash`);
  - Validação estrita de correspondência entre o e-mail autenticado e `invited_email` (`403 INVITATION_EMAIL_MISMATCH`);
  - Uso único (`409 INVITATION_ALREADY_ACCEPTED`) e expiração (`410 INVITATION_EXPIRED`);
  - Transação atômica com `FOR UPDATE` vinculando `owner_id`, `store_members (store_owner)` e ativação operacional da loja.

---

## 4. Testes Automatizados

```bash
npm run db:migrate
npm run test:onboarding
```

A suíte `server/scripts/testStoreOnboarding.ts` executa 6 cenários reais contra Express + PostgreSQL + RLS com rollback automático ao final: disponibilidade de slug, cadastro automático, cadastro manual + convite seguro, bloqueio de duplicidades, bloqueio de permissões/escalação de privilégio e rollback atômico em falha intermediária.

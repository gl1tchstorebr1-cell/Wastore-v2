import crypto from 'node:crypto';
import webpush from 'web-push';
import { getServerEnv } from '../config/env.ts';
import { runPendingMigrations } from '../db/migrator.ts';
import { closePostgresPool, requirePostgresPool } from '../db/postgres.ts';
import { getSupabaseAdminClient } from '../integrations/supabaseAdmin.ts';

const RESERVED_SLUGS = new Set([
  'admin', 'api', 'app', 'assets', 'auth', 'billing', 'checkout',
  'dashboard', 'docs', 'health', 'help', 'login', 'logout', 'owner',
  'pedido', 'pedidos', 'platform', 'pricing', 'public', 'register',
  'root', 'settings', 'signup', 'static', 'status', 'store', 'stores',
  'superadmin', 'support', 'system', 'webhooks', 'www',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normalizeWhatsappDigits(raw: string): string {
  return raw.replace(/\D+/g, '');
}

function buildSafeOwnerName(ownerEmail: string, storeName: string): string {
  const localPart = ownerEmail.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || '';
  const candidate =
    localPart.length >= 2
      ? localPart
          .split(/\s+/)
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ')
      : `Responsável ${storeName}`;
  return candidate.slice(0, 120);
}

async function main() {
  console.log('\n============================================================');
  console.log('  Setup Inicial — Provisionamento de Loja Única (Idempotente)');
  console.log('============================================================\n');

  const env = getServerEnv({ forceReload: true });

  const validationErrors: string[] = [];
  if (!env.isPostgresConfigured) {
    validationErrors.push('DATABASE_URL não configurada no .env.');
  }
  if (!env.storeName || env.storeName.length < 2 || env.storeName.length > 120) {
    validationErrors.push('STORE_NAME deve ter entre 2 e 120 caracteres.');
  }
  if (
    !env.storeSlug ||
    env.storeSlug.length < 3 ||
    env.storeSlug.length > 63 ||
    !SLUG_REGEX.test(env.storeSlug) ||
    RESERVED_SLUGS.has(env.storeSlug)
  ) {
    validationErrors.push(
      'STORE_SLUG inválido ou reservado (use 3 a 63 caracteres: letras minúsculas, números e hífens; ex.: "padaria-central").'
    );
  }
  if (!env.ownerEmail || !EMAIL_REGEX.test(env.ownerEmail)) {
    validationErrors.push('OWNER_EMAIL é obrigatório e deve ser um e-mail válido.');
  }

  if (validationErrors.length > 0) {
    console.error('✗ Corrija as variáveis no .env antes de rodar npm run setup:store:\n');
    for (const issue of validationErrors) {
      console.error(`  - ${issue}`);
    }
    process.exit(1);
  }

  const normalizedWhatsapp = normalizeWhatsappDigits(env.storeWhatsapp);
  const ownerDisplayName = buildSafeOwnerName(env.ownerEmail, env.storeName);

  // 1. Executar migrations SQL pendentes (0001..0014)
  console.log('1/5 Aplicando migrations SQL pendentes...');
  const migrationResult = await runPendingMigrations({ env });
  console.log(
    `    ✓ Migrations sincronizadas (${migrationResult.appliedNow.length} aplicada(s) agora, ${migrationResult.alreadyAppliedCount} já aplicadas, ${migrationResult.totalDiscovered} no total).`
  );

  const pool = requirePostgresPool(env);

  // 2. Localizar ou criar o usuário proprietário no Supabase Auth
  console.log(`2/5 Verificando conta proprietária (${env.ownerEmail})...`);
  let ownerUserId: string | null = null;
  let ownerCreatedNow = false;

  const existingAuthUser = await pool.query<{ id: string }>(
    `SELECT id::text AS id
     FROM auth.users
     WHERE lower(email) = lower($1)
     ORDER BY created_at ASC
     LIMIT 1`,
    [env.ownerEmail]
  );

  if (existingAuthUser.rows[0]?.id) {
    ownerUserId = existingAuthUser.rows[0].id;
    console.log(`    ✓ Usuário já existe no Supabase Auth (id: ${ownerUserId}).`);
  } else {
    const supabaseAdmin = getSupabaseAdminClient(env);
    if (!supabaseAdmin) {
      throw new Error(
        `Usuário "${env.ownerEmail}" não encontrado em auth.users e SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY não estão configuradas para criá-lo automaticamente. Crie o usuário no painel do Supabase Auth ou configure SUPABASE_SERVICE_ROLE_KEY no .env e rode novamente.`
      );
    }

    const randomPassword = crypto.randomBytes(24).toString('base64url');
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: env.ownerEmail,
      password: randomPassword,
      email_confirm: true,
      user_metadata: {
        full_name: ownerDisplayName,
      },
    });

    if (error || !data.user) {
      throw new Error(
        `Não foi possível criar o usuário "${env.ownerEmail}" no Supabase Auth: ${
          error?.message || 'erro desconhecido'
        }`
      );
    }

    ownerUserId = data.user.id;
    ownerCreatedNow = true;
    console.log(
      `    ✓ Usuário criado no Supabase Auth (id: ${ownerUserId}). Defina a senha pelo fluxo "Esqueci minha senha" em /admin/login.`
    );
  }

  // Garante existência da linha correspondente em public.profiles
  await pool.query(
    `INSERT INTO public.profiles (id, full_name)
     VALUES ($1::uuid, $2)
     ON CONFLICT (id) DO UPDATE
       SET updated_at = now()`,
    [ownerUserId, ownerDisplayName]
  );

  // 3. Criar ou atualizar a loja única em public.stores + store_settings
  console.log(`3/5 Provisionando loja "${env.storeName}" (slug: ${env.storeSlug})...`);
  let storeId: string;
  let storeCreatedNow = false;

  const existingStore = env.storeId
    ? await pool.query<{ id: string; slug: string }>(
        `SELECT id::text AS id, slug
         FROM public.stores
         WHERE id = $1::uuid OR lower(slug) = lower($2)
         ORDER BY (id = $1::uuid) DESC
         LIMIT 1`,
        [env.storeId, env.storeSlug]
      )
    : await pool.query<{ id: string; slug: string }>(
        `SELECT id::text AS id, slug
         FROM public.stores
         WHERE lower(slug) = lower($1)
         LIMIT 1`,
        [env.storeSlug]
      );

  if (existingStore.rows[0]?.id) {
    storeId = existingStore.rows[0].id;
    await pool.query(
      `UPDATE public.stores
       SET name = $2,
           commercial_name = $2,
           slug = $3,
           status = 'active',
           owner_id = $4::uuid,
           contact_email = $5,
           contact_phone = COALESCE(NULLIF($6, ''), contact_phone),
           owner_activation_status = 'active',
           plan_activation_status = 'active',
           paid_features_enabled = true,
           updated_at = now()
       WHERE id = $1::uuid`,
      [storeId, env.storeName, env.storeSlug, ownerUserId, env.ownerEmail, normalizedWhatsapp]
    );
    console.log(`    ✓ Loja existente atualizada com sucesso (id: ${storeId}).`);
  } else {
    const insertStore = env.storeId
      ? await pool.query<{ id: string }>(
          `INSERT INTO public.stores (
             id, name, commercial_name, slug, status, owner_id,
             responsible_name, contact_email, contact_phone,
             segment, onboarding_source, selected_plan_code,
             plan_activation_status, paid_features_enabled, owner_activation_status
           )
           VALUES (
             $1::uuid, $2, $2, $3, 'active', $4::uuid,
             $5, $6, NULLIF($7, ''),
             'outros', 'manual', 'pro',
             'active', true, 'active'
           )
           RETURNING id::text AS id`,
          [
            env.storeId,
            env.storeName,
            env.storeSlug,
            ownerUserId,
            ownerDisplayName,
            env.ownerEmail,
            normalizedWhatsapp,
          ]
        )
      : await pool.query<{ id: string }>(
          `INSERT INTO public.stores (
             name, commercial_name, slug, status, owner_id,
             responsible_name, contact_email, contact_phone,
             segment, onboarding_source, selected_plan_code,
             plan_activation_status, paid_features_enabled, owner_activation_status
           )
           VALUES (
             $1, $1, $2, 'active', $3::uuid,
             $4, $5, NULLIF($6, ''),
             'outros', 'manual', 'pro',
             'active', true, 'active'
           )
           RETURNING id::text AS id`,
          [
            env.storeName,
            env.storeSlug,
            ownerUserId,
            ownerDisplayName,
            env.ownerEmail,
            normalizedWhatsapp,
          ]
        );

    storeId = insertStore.rows[0].id;
    storeCreatedNow = true;
    console.log(`    ✓ Loja criada com sucesso (id: ${storeId}).`);
  }

  // Garante store_settings e atualiza dados gerais básicos (WhatsApp + e-mail de contato)
  const generalPatch: Record<string, string> = {
    contactEmail: env.ownerEmail,
  };
  if (normalizedWhatsapp) {
    generalPatch.whatsapp = normalizedWhatsapp;
  }

  await pool.query(
    `INSERT INTO public.store_settings (store_id, general_config)
     VALUES ($1::uuid, $2::jsonb)
     ON CONFLICT (store_id) DO UPDATE
       SET general_config = COALESCE(public.store_settings.general_config, '{}'::jsonb) || $2::jsonb,
           updated_at = now()`,
    [storeId, JSON.stringify(generalPatch)]
  );

  // 4. Vincular proprietário como store_owner ativo em public.store_members
  console.log('4/5 Garantindo vínculo store_owner em public.store_members...');
  await pool.query(
    `INSERT INTO public.store_members (store_id, user_id, role, status)
     VALUES ($1::uuid, $2::uuid, 'store_owner', 'active')
     ON CONFLICT (store_id, user_id) DO UPDATE
       SET role = 'store_owner',
           status = 'active',
           updated_at = now()`,
    [storeId, ownerUserId]
  );
  console.log('    ✓ Permissão store_owner garantida.');

  // 5. Verificar chaves VAPID (Web Push)
  console.log('5/5 Verificando chaves VAPID (Web Push)...');
  let generatedVapid: { publicKey: string; privateKey: string } | null = null;
  if (env.isWebPushConfigured) {
    console.log('    ✓ Chaves VAPID já configuradas no ambiente.');
  } else {
    generatedVapid = webpush.generateVAPIDKeys();
    console.log('    ! VAPID não estava configurado. Par de chaves gerado para você salvar no .env / Vercel:');
  }

  // Resumo final seguro (sem expor DATABASE_URL ou SUPABASE_SERVICE_ROLE_KEY)
  console.log('\n============================================================');
  console.log('  Provisionamento concluído com sucesso!');
  console.log('============================================================');
  console.log(`  Loja:          ${env.storeName} (${storeCreatedNow ? 'criada agora' : 'atualizada'})`);
  console.log(`  STORE_SLUG:    ${env.storeSlug}`);
  console.log(`  STORE_ID:      ${storeId}`);
  console.log(`  Proprietário:  ${env.ownerEmail} (${ownerCreatedNow ? 'criado agora' : 'existente'})`);
  console.log(`  WhatsApp:      ${normalizedWhatsapp || '(não informado)'}`);

  if (generatedVapid) {
    console.log('\n  Adicione estas chaves Web Push ao seu .env e aos Secrets de produção:');
    console.log(`  VAPID_PUBLIC_KEY="${generatedVapid.publicKey}"`);
    console.log(`  VAPID_PRIVATE_KEY="${generatedVapid.privateKey}"`);
    console.log(`  VAPID_SUBJECT="mailto:${env.ownerEmail}"`);
  }

  console.log('\n  Próximos passos:');
  console.log(`  1. Salve STORE_ID="${storeId}" no .env (e nas variáveis de produção).`);
  console.log(`  2. No painel do Supabase Auth -> URL Configuration, adicione:`);
  console.log(`     - Site URL: ${env.appUrl}`);
  console.log(`     - Redirect URL: ${env.appUrl.replace(/\/$/, '')}/admin/reset-password`);
  if (ownerCreatedNow) {
    console.log(
      `  3. Acesse ${env.appUrl.replace(/\/$/, '')}/admin/login e clique em "Esqueci minha senha" para definir a senha de ${env.ownerEmail}.`
    );
  } else {
    console.log(
      `  3. Acesse ${env.appUrl.replace(/\/$/, '')}/admin/login com ${env.ownerEmail} para gerenciar a loja.`
    );
  }
  console.log('');
}

main()
  .catch((err) => {
    console.error('\n✗ Falha no setup da loja:', err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePostgresPool().catch(() => undefined);
  });

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../app.ts';
import { getServerEnv, validateServerEnv } from '../config/env.ts';
import { closePostgresPool, requirePostgresPool } from '../db/postgres.ts';
import type { VerifiedAuthUser } from '../services/authService.ts';
import type { BrandingStorageUploadInput } from '../services/storeBrandingService.ts';

interface TestActor {
  token: string;
  user: VerifiedAuthUser;
}

// PNG 1x1 válido (assinatura binária real)
const VALID_1X1_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

async function run(): Promise<void> {
  const runtimeEnv = getServerEnv({ forceReload: true });
  assert.ok(
    runtimeEnv.isPostgresConfigured,
    'DATABASE_URL precisa estar configurada para executar os testes reais de identidade visual e domínios.'
  );

  const pool = requirePostgresPool(runtimeEnv);
  const client = await pool.connect();

  const checksPassed: string[] = [];
  const uploadedObjects: BrandingStorageUploadInput[] = [];

  const makeActor = (label: string): TestActor => {
    const id = crypto.randomUUID();
    return {
      token: `branding-token-${label}-${id}`,
      user: {
        id,
        email: `${label}.${id.slice(0, 8)}@branding.zapstore.local`,
        fullName: `Proprietário ${label}`,
        phone: '(11) 98888-1111',
      },
    };
  };

  const ownerA = makeActor('ownerA');
  const ownerB = makeActor('ownerB');
  const actorsByToken = new Map<string, VerifiedAuthUser>([
    [ownerA.token, ownerA.user],
    [ownerB.token, ownerB.user],
  ]);

  const testEnv = validateServerEnv({
    NODE_ENV: 'test',
    PORT: '3000',
    APP_URL: 'http://localhost:3000',
    APP_ROOT_DOMAIN: 'zapstore.app',
    CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
    LOG_LEVEL: 'silent',
    DATABASE_URL: runtimeEnv.databaseUrl,
    DATABASE_SSL: String(runtimeEnv.databaseSsl),
  });

  const { app } = createApiApp({
    env: testEnv,
    db: client,
    tokenVerifier: async (token) => actorsByToken.get(token) ?? null,
    brandingOptions: {
      storageUploader: async (input) => {
        uploadedObjects.push(input);
        return {
          publicUrl: `https://storage.zapstore.test/object/public/${input.bucket}/${input.storagePath}`,
        };
      },
    },
  });

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const apiFetch = async (
    path: string,
    opts: { method?: string; token?: string; headers?: Record<string, string>; body?: unknown } = {}
  ) => {
    const headers: Record<string, string> = { ...(opts.headers ?? {}) };
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(`${baseUrl}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const json = (await response.json()) as {
      ok: boolean;
      data?: Record<string, unknown>;
      error?: { code: string; message: string };
    };
    return { status: response.status, json };
  };

  try {
    await client.query('BEGIN');

    // Provisiona dois usuários reais em auth.users + profiles dentro da transação de teste
    for (const actor of [ownerA, ownerB]) {
      await client.query(
        `INSERT INTO auth.users (id, email, raw_user_meta_data)
         VALUES ($1, $2, $3::jsonb)`,
        [actor.user.id, actor.user.email, JSON.stringify({ full_name: actor.user.fullName })]
      );
      await client.query(
        `INSERT INTO public.profiles (id, full_name, phone)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name`,
        [actor.user.id, actor.user.fullName, actor.user.phone]
      );
    }

    const suffix = crypto.randomBytes(3).toString('hex');
    const slugA = `mercado-silva-${suffix}`;
    const slugB = `padaria-central-${suffix}`;

    const insertStoreA = await client.query<{ id: string }>(
      `INSERT INTO public.stores (name, commercial_name, slug, status, owner_id)
       VALUES ($1, $1, $2, 'active', $3)
       RETURNING id`,
      ['Mercado Silva', slugA, ownerA.user.id]
    );
    const storeAId = insertStoreA.rows[0].id;

    const insertStoreB = await client.query<{ id: string }>(
      `INSERT INTO public.stores (name, commercial_name, slug, status, owner_id)
       VALUES ($1, $1, $2, 'active', $3)
       RETURNING id`,
      ['Padaria Central', slugB, ownerB.user.id]
    );
    const storeBId = insertStoreB.rows[0].id;

    // -------------------------------------------------------------------------
    // CENÁRIO 1: Identidades visuais independentes salvas no PostgreSQL e
    // carregadas dinamicamente por /api/public/stores/by-slug/:slug
    // -------------------------------------------------------------------------
    const patchA = await apiFetch(`/api/stores/${storeAId}/branding`, {
      method: 'PATCH',
      token: ownerA.token,
      body: {
        commercialName: 'Mercado Silva Express',
        primaryColor: '#E11D48',
        secondaryColor: '#0F172A',
        accentColor: '#16A34A',
        backgroundColor: '#FFF7ED',
        textColor: '#1C1917',
        fontFamily: 'Poppins',
        appearance: {
          headerStyle: 'solid',
          cardRadius: 'xl',
          buttonRadius: 'full',
          layoutType: 'list',
          showCategoryIcons: true,
          showStoreDescription: true,
          tagline: 'Hortifruti fresco em 30 minutos',
        },
      },
    });
    assert.equal(patchA.status, 200);
    assert.equal(patchA.json.ok, true);

    const patchB = await apiFetch(`/api/stores/${storeBId}/branding`, {
      method: 'PATCH',
      token: ownerB.token,
      body: {
        commercialName: 'Padaria Central Artesanal',
        primaryColor: '#2563EB',
        secondaryColor: '#1E1B4B',
        accentColor: '#F59E0B',
        backgroundColor: '#F8FAFC',
        textColor: '#0F172A',
        fontFamily: 'Montserrat',
        appearance: {
          headerStyle: 'minimal',
          cardRadius: 'sm',
          buttonRadius: 'sm',
          layoutType: 'grid',
          showCategoryIcons: false,
          showStoreDescription: true,
          tagline: 'Pão quentinho toda hora',
        },
      },
    });
    assert.equal(patchB.status, 200);
    assert.equal(patchB.json.ok, true);

    const publicA = await apiFetch(`/api/public/stores/by-slug/${slugA}`);
    const publicB = await apiFetch(`/api/public/stores/by-slug/${slugB}`);
    assert.equal(publicA.status, 200);
    assert.equal(publicB.status, 200);

    const idA = (publicA.json.data as { identity: Record<string, unknown> }).identity;
    const idB = (publicB.json.data as { identity: Record<string, unknown> }).identity;

    assert.equal(idA.commercialName, 'Mercado Silva Express');
    assert.equal(idA.primaryColor, '#E11D48');
    assert.equal(idA.backgroundColor, '#FFF7ED');
    assert.equal(idA.fontFamily, 'Poppins');

    assert.equal(idB.commercialName, 'Padaria Central Artesanal');
    assert.equal(idB.primaryColor, '#2563EB');
    assert.equal(idB.backgroundColor, '#F8FAFC');
    assert.equal(idB.fontFamily, 'Montserrat');

    // Garante que dados privados/PII não vazam no endpoint público
    assert.equal('owner_id' in idA, false);
    assert.equal('contact_email' in idA, false);
    assert.equal('business_document' in idA, false);
    checksPassed.push('1_two_stores_independent_visual_identities_persisted_and_resolved_by_slug');

    // -------------------------------------------------------------------------
    // CENÁRIO 2: Upload seguro de logo e favicon + bloqueio de SVG, spoofing e tamanho
    // -------------------------------------------------------------------------
    const logoUpload = await apiFetch(`/api/stores/${storeAId}/branding/assets`, {
      method: 'POST',
      token: ownerA.token,
      body: {
        kind: 'logo',
        mimeType: 'image/png',
        fileName: 'logo-silva.png',
        dataBase64: `data:image/png;base64,${VALID_1X1_PNG_BASE64}`,
      },
    });
    assert.equal(logoUpload.status, 201);
    const assetData = (logoUpload.json.data as { asset: Record<string, unknown> }).asset;
    assert.equal(assetData.bucket, 'store-assets');
    assert.match(
      String(assetData.storagePath),
      new RegExp(`^stores/${storeAId}/branding/logo-.*\\.png$`)
    );
    assert.equal(uploadedObjects.length, 1);

    // Confirma que a logo foi salva no banco e retornada na resolução pública da Loja A (sem afetar Loja B)
    const publicAAfterLogo = await apiFetch(`/api/public/stores/by-slug/${slugA}`);
    const publicBAfterLogo = await apiFetch(`/api/public/stores/by-slug/${slugB}`);
    assert.equal(
      (publicAAfterLogo.json.data as { identity: { logoUrl: string | null } }).identity.logoUrl,
      assetData.publicUrl
    );
    assert.equal(
      (publicBAfterLogo.json.data as { identity: { logoUrl: string | null } }).identity.logoUrl,
      null
    );

    // Bloqueio de SVG (risco de XSS)
    const svgUpload = await apiFetch(`/api/stores/${storeAId}/branding/assets`, {
      method: 'POST',
      token: ownerA.token,
      body: {
        kind: 'logo',
        mimeType: 'image/svg+xml',
        dataBase64: Buffer.from('<svg onload="alert(1)"></svg>').toString('base64'),
      },
    });
    assert.equal(svgUpload.status, 400);
    assert.equal(svgUpload.json.error?.code, 'INVALID_IMAGE_FORMAT');

    // Bloqueio de arquivo com magic bytes falsificados (alega PNG mas contém HTML)
    const spoofedPng = await apiFetch(`/api/stores/${storeAId}/branding/assets`, {
      method: 'POST',
      token: ownerA.token,
      body: {
        kind: 'logo',
        mimeType: 'image/png',
        dataBase64: Buffer.from('<html><script>alert(1)</script></html>').toString('base64'),
      },
    });
    assert.equal(spoofedPng.status, 400);
    assert.equal(spoofedPng.json.error?.code, 'INVALID_IMAGE_FORMAT');

    // Bloqueio de favicon acima de 512 KB
    const hugeBuffer = Buffer.alloc(600 * 1024, 0x41);
    hugeBuffer[0] = 0x89;
    hugeBuffer[1] = 0x50;
    hugeBuffer[2] = 0x4e;
    hugeBuffer[3] = 0x47;
    const hugeFavicon = await apiFetch(`/api/stores/${storeAId}/branding/assets`, {
      method: 'POST',
      token: ownerA.token,
      body: {
        kind: 'favicon',
        mimeType: 'image/png',
        dataBase64: hugeBuffer.toString('base64'),
      },
    });
    assert.equal(hugeFavicon.status, 400);
    assert.equal(hugeFavicon.json.error?.code, 'FILE_TOO_LARGE');
    checksPassed.push('2_logo_upload_scoped_and_malicious_or_oversized_images_blocked');

    // -------------------------------------------------------------------------
    // CENÁRIO 3: Bloqueio de JavaScript / HTML arbitrário e tipografia não permitida
    // -------------------------------------------------------------------------
    const xssName = await apiFetch(`/api/stores/${storeAId}/branding`, {
      method: 'PATCH',
      token: ownerA.token,
      body: { commercialName: 'Loja <script>alert(1)</script>' },
    });
    assert.equal(xssName.status, 400);
    assert.equal(xssName.json.error?.code, 'UNSAFE_VISUAL_CONTENT');

    const forbiddenKey = await apiFetch(`/api/stores/${storeAId}/branding`, {
      method: 'PATCH',
      token: ownerA.token,
      body: { customHtml: '<img src=x onerror=alert(1)>' },
    });
    assert.equal(forbiddenKey.status, 400);
    assert.equal(forbiddenKey.json.error?.code, 'UNSAFE_VISUAL_CONTENT');

    const jsUrl = await apiFetch(`/api/stores/${storeAId}/branding`, {
      method: 'PATCH',
      token: ownerA.token,
      body: { logoUrl: 'javascript:alert(1)' },
    });
    assert.equal(jsUrl.status, 400);
    assert.equal(jsUrl.json.error?.code, 'UNSAFE_VISUAL_CONTENT');

    const invalidFont = await apiFetch(`/api/stores/${storeAId}/branding`, {
      method: 'PATCH',
      token: ownerA.token,
      body: { fontFamily: 'Comic Sans MS' },
    });
    assert.equal(invalidFont.status, 400);
    assert.equal(invalidFont.json.error?.code, 'INVALID_FONT_FAMILY');
    checksPassed.push('3_arbitrary_html_js_and_unlisted_fonts_blocked');

    // -------------------------------------------------------------------------
    // CENÁRIO 4: Loja suspensa não resolve publicamente
    // -------------------------------------------------------------------------
    await client.query(`UPDATE public.stores SET status = 'suspended' WHERE id = $1`, [storeBId]);
    const suspendedSlug = await apiFetch(`/api/public/stores/by-slug/${slugB}`);
    assert.equal(suspendedSlug.status, 404);
    assert.equal(suspendedSlug.json.error?.code, 'STORE_INACTIVE');

    // Restaura Loja B para os testes seguintes de isolamento
    await client.query(`UPDATE public.stores SET status = 'active' WHERE id = $1`, [storeBId]);
    checksPassed.push('4_suspended_store_blocked_publicly');

    // -------------------------------------------------------------------------
    // CENÁRIO 5: Isolamento cross-tenant (API + PostgreSQL RLS + função Storage)
    // -------------------------------------------------------------------------
    const crossPatch = await apiFetch(`/api/stores/${storeBId}/branding`, {
      method: 'PATCH',
      token: ownerA.token,
      body: { primaryColor: '#000000', commercialName: 'Invadida' },
    });
    assert.equal(crossPatch.status, 403);

    const crossUpload = await apiFetch(`/api/stores/${storeBId}/branding/assets`, {
      method: 'POST',
      token: ownerA.token,
      body: {
        kind: 'logo',
        mimeType: 'image/png',
        dataBase64: VALID_1X1_PNG_BASE64,
      },
    });
    assert.equal(crossUpload.status, 403);

    // Prova direta no PostgreSQL com RLS ativa: Owner A não altera store_settings da Loja B
    await client.query('SAVEPOINT rls_branding_check');
    await client.query(`SET LOCAL ROLE authenticated`);
    await client.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [ownerA.user.id]);
    await client.query(`SELECT set_config('request.jwt.claim.role', 'authenticated', true)`);

    const rlsCrossUpdate = await client.query(
      `UPDATE public.store_settings
       SET primary_color = '#000000'
       WHERE store_id = $1
       RETURNING id`,
      [storeBId]
    );
    assert.equal(rlsCrossUpdate.rowCount, 0, 'RLS deve impedir Owner A de alterar store_settings da Loja B');

    // Valida função de isolamento de path do Storage (extract_storage_store_id)
    const storagePathValid = await client.query<{ extracted: string | null }>(
      `SELECT public.extract_storage_store_id($1)::text AS extracted`,
      [`stores/${storeAId}/branding/logo-123.png`]
    );
    assert.equal(storagePathValid.rows[0]?.extracted, storeAId);

    const storagePathTraversal = await client.query<{ extracted: string | null }>(
      `SELECT public.extract_storage_store_id($1)::text AS extracted`,
      [`../stores/${storeBId}/branding/evil.png`]
    );
    assert.equal(storagePathTraversal.rows[0]?.extracted, null);

    await client.query('ROLLBACK TO SAVEPOINT rls_branding_check');

    // Confirma que a identidade visual da Loja B permanece intacta
    const finalB = await apiFetch(`/api/public/stores/by-slug/${slugB}`);
    assert.equal(finalB.status, 200);
    assert.equal(
      (finalB.json.data as { identity: { primaryColor: string } }).identity.primaryColor,
      '#2563EB'
    );
    checksPassed.push('6_cross_tenant_branding_upload_rls_and_storage_path_isolation_verified');

    console.log(
      JSON.stringify(
        {
          ok: true,
          checksPassed,
          totalPassed: checksPassed.length,
        },
        null,
        2
      )
    );
  } finally {
    await client.query('ROLLBACK').catch(() => {});
    client.release();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await closePostgresPool();
  }
}

run().catch((err) => {
  console.error(
    JSON.stringify(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      null,
      2
    )
  );
  process.exit(1);
});

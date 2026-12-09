import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { QueryResult, QueryResultRow } from 'pg';
import { createApiApp } from '../app.ts';
import { validateServerEnv } from '../config/env.ts';
import {
  createPushNotificationService,
  validatePushSubscriptionPayload,
} from '../services/pushNotificationService.ts';
import type { SqlQueryable } from '../services/authService.ts';
import { enqueueSafeOfflineOperation } from '../../src/lib/pwa/offlineQueue.ts';

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  // Assinatura oficial PNG: 89 50 4E 47 0D 0A 1A 0A
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${filePath} deve ser um PNG válido`);
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', `${filePath} deve conter chunk IHDR`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

async function runTests() {
  const rootDir = process.cwd();

  // 1. Verificar ícones PNG reais, dimensões exatas, SVG e página offline
  const expectedIcons: Array<{ rel: string; w: number; h: number }> = [
    { rel: 'public/pwa-192x192.png', w: 192, h: 192 },
    { rel: 'public/pwa-512x512.png', w: 512, h: 512 },
    { rel: 'public/pwa-maskable-512x512.png', w: 512, h: 512 },
    { rel: 'public/apple-touch-icon.png', w: 180, h: 180 },
    { rel: 'public/favicon-32x32.png', w: 32, h: 32 },
  ];

  for (const icon of expectedIcons) {
    const abs = path.join(rootDir, icon.rel);
    assert.ok(fs.existsSync(abs), `Ícone obrigatório ausente: ${icon.rel}`);
    const dims = readPngDimensions(abs);
    assert.equal(dims.width, icon.w, `${icon.rel} largura esperada ${icon.w}`);
    assert.equal(dims.height, icon.h, `${icon.rel} altura esperada ${icon.h}`);
  }

  const offlineHtmlPath = path.join(rootDir, 'public/offline.html');
  assert.ok(fs.existsSync(offlineHtmlPath), 'public/offline.html deve existir');
  const offlineHtml = fs.readFileSync(offlineHtmlPath, 'utf8');
  assert.ok(offlineHtml.includes('Sem conexão'), 'offline.html deve exibir aviso de modo sem conexão');

  const iconSvgPath = path.join(rootDir, 'public/icon.svg');
  assert.ok(fs.existsSync(iconSvgPath), 'public/icon.svg deve existir');

  // 2. Verificar migration 0012 RLS + rollback
  const migrationPath = path.join(rootDir, 'supabase/migrations/0012_pwa_push_notifications.sql');
  const rollbackPath = path.join(rootDir, 'supabase/rollbacks/0012_pwa_push_notifications.down.sql');
  assert.ok(fs.existsSync(migrationPath), 'Migration 0012 deve existir');
  assert.ok(fs.existsSync(rollbackPath), 'Rollback 0012 deve existir');

  const migrationSql = fs.readFileSync(migrationPath, 'utf8');
  assert.match(migrationSql, /ENABLE ROW LEVEL SECURITY/i);
  assert.match(migrationSql, /FORCE ROW LEVEL SECURITY/i);
  assert.match(migrationSql, /REVOKE ALL ON public\.push_subscriptions FROM anon/i);
  assert.match(migrationSql, /REVOKE ALL ON public\.push_notification_preferences FROM anon/i);

  // 3. Validar proteção anti-SSRF e validação criptográfica em validatePushSubscriptionPayload
  const validSub = validatePushSubscriptionPayload({
    endpoint: 'https://fcm.googleapis.com/fcm/send/example-token-123456',
    keys: {
      p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
      auth: 'tBHItJI5svbpez7KI4CCXg',
    },
    deviceLabel: 'Chrome Android',
  });
  assert.equal(validSub.endpoint, 'https://fcm.googleapis.com/fcm/send/example-token-123456');
  assert.equal(validSub.deviceLabel, 'Chrome Android');

  const blockedEndpoints = [
    'http://fcm.googleapis.com/fcm/send/insecure',
    'https://localhost/push',
    'https://127.0.0.1/push',
    'https://169.254.169.254/latest/meta-data/',
    'https://10.0.0.12/internal-push',
    'https://192.168.1.50/push',
    'https://172.16.0.4/push',
    'https://service.internal/push',
    'javascript:alert(1)',
  ];

  for (const endpoint of blockedEndpoints) {
    assert.throws(
      () =>
        validatePushSubscriptionPayload({
          endpoint,
          keys: {
            p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
            auth: 'tBHItJI5svbpez7KI4CCXg',
          },
        }),
      /INVALID_PUSH_ENDPOINT|Endpoint push/i,
      `Endpoint perigoso deveria ter sido bloqueado: ${endpoint}`
    );
  }

  assert.throws(
    () =>
      validatePushSubscriptionPayload({
        endpoint: 'https://fcm.googleapis.com/fcm/send/valid',
        keys: { p256dh: 'curta', auth: 'invalida!' },
      }),
    /INVALID_PUSH_KEYS|Chaves criptográficas/i
  );

  // 4. Testar fila offline segura (bloqueio de ações financeiras/estoque)
  await assert.rejects(
    async () =>
      enqueueSafeOfflineOperation({
        type: 'create_order' as unknown as 'push_preferences_sync',
        tenantId: 'store-1',
        userId: 'user-1',
        payload: { total: 100 },
      }),
    /Operações financeiras/i
  );

  // 5. Testar serviço Push: entrega + desativação automática de inscrições expiradas (HTTP 410)
  const dbQueries: Array<{ text: string; values?: unknown[] }> = [];
  const fakeDb: SqlQueryable = {
    async query<R extends QueryResultRow = QueryResultRow>(
      text: string,
      values?: unknown[]
    ): Promise<QueryResult<R>> {
      dbQueries.push({ text, values });
      if (text.includes('SELECT s.id, s.endpoint')) {
        return {
          command: 'SELECT',
          oid: 0,
          fields: [],
          rows: [
            {
              id: 'sub-ok',
              endpoint: 'https://fcm.googleapis.com/fcm/send/ok-device',
              p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
              auth_secret: 'tBHItJI5svbpez7KI4CCXg',
            },
            {
              id: 'sub-gone',
              endpoint: 'https://fcm.googleapis.com/fcm/send/expired-device',
              p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
              auth_secret: 'tBHItJI5svbpez7KI4CCXg',
            },
          ] as unknown as R[],
          rowCount: 2,
        };
      }
      return { command: 'UPDATE', oid: 0, fields: [], rows: [] as R[], rowCount: 1 };
    },
  };

  const testEnv = validateServerEnv({
    NODE_ENV: 'test',
    VAPID_PUBLIC_KEY: 'BPublicTestVapidKey1234567890ABCDEFGHIJKLMNOPQRSTUVWX',
    VAPID_PRIVATE_KEY: 'SUPER_SECRET_VAPID_PRIVATE_KEY_NEVER_EXPOSE_TO_CLIENT',
    VAPID_SUBJECT: 'mailto:suporte@zapstore.app',
  });

  const pushService = createPushNotificationService({
    env: testEnv,
    db: fakeDb,
    pushDispatcher: async (subscription) => {
      if (subscription.endpoint.includes('expired-device')) {
        const err = new Error('Subscription expired') as Error & { statusCode?: number };
        err.statusCode = 410;
        throw err;
      }
    },
  });

  const summary = await pushService.sendStorePushNotification('11111111-1111-4111-8111-111111111111', {
    audience: 'merchant',
    eventType: 'new_order',
    title: 'Novo pedido #9981',
    body: 'Pedido recebido via WhatsApp',
    url: '/admin/orders',
  });

  assert.deepEqual(summary, { sent: 1, failed: 1, deactivated: 1 });
  const deactivatedUpdate = dbQueries.find(
    (q) => q.text.includes('SET is_active = FALSE') && q.values?.[0] === 'sub-gone'
  );
  assert.ok(deactivatedUpdate, 'Inscrição 410 deve ser desativada automaticamente no banco');

  await assert.rejects(
    async () =>
      pushService.sendStorePushNotification('11111111-1111-4111-8111-111111111111', {
        audience: 'customer',
        eventType: 'order_confirmed',
        title: 'Pedido confirmado',
        body: 'Seu pedido foi aceito',
      }),
    /ORDER_REFERENCE_REQUIRED|orderId/i
  );

  // 6. Testar rotas Express reais: VAPID pública (sem vazar privada), manifest dinâmico e auth 401
  const { app } = createApiApp({
    env: testEnv,
    db: fakeDb,
  });

  const server = app.listen(0);
  try {
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;

    // 6.1 GET /api/push/vapid-public-key
    const vapidRes = await fetch(`${baseUrl}/api/push/vapid-public-key`);
    assert.equal(vapidRes.status, 200);
    const vapidText = await vapidRes.text();
    assert.ok(
      !vapidText.includes('SUPER_SECRET_VAPID_PRIVATE_KEY'),
      'VAPID_PRIVATE_KEY NUNCA pode ser exposta na resposta HTTP'
    );
    const vapidJson = JSON.parse(vapidText);
    assert.equal(vapidJson.data.enabled, true);
    assert.equal(vapidJson.data.publicKey, testEnv.vapidPublicKey);

    // 6.2 GET /api/public/stores/manifest (fallback plataforma)
    const manifestRes = await fetch(`${baseUrl}/api/public/stores/manifest`);
    assert.equal(manifestRes.status, 200);
    assert.match(manifestRes.headers.get('content-type') || '', /application\/manifest\+json/i);
    const manifestJson = await manifestRes.json();
    assert.equal(manifestJson.display, 'standalone');
    assert.ok(typeof manifestJson.short_name === 'string' && manifestJson.short_name.length <= 12);
    assert.ok(Array.isArray(manifestJson.icons) && manifestJson.icons.length >= 3);
    assert.ok(manifestJson.icons.some((i: { sizes: string }) => i.sizes === '192x192'));
    assert.ok(manifestJson.icons.some((i: { sizes: string }) => i.sizes === '512x512'));
    assert.ok(
      manifestJson.icons.some((i: { purpose?: string }) => (i.purpose || '').includes('maskable'))
    );

    // 6.3 Rotas protegidas /api/stores/:storeId/push/* sem token -> 401
    const unauthSubs = await fetch(
      `${baseUrl}/api/stores/11111111-1111-4111-8111-111111111111/push/subscriptions`
    );
    assert.equal(unauthSubs.status, 401, 'Listagem de inscrições push deve exigir autenticação');

    const unauthSend = await fetch(
      `${baseUrl}/api/stores/11111111-1111-4111-8111-111111111111/push/send`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audience: 'merchant',
          eventType: 'new_order',
          title: 'Teste',
          body: 'Sem auth',
        }),
      }
    );
    assert.equal(unauthSend.status, 401, 'Disparo de push da loja deve exigir autenticação');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log('✓ Todos os testes PWA, Manifest, Web Push VAPID, SSRF e Isolamento passaram com sucesso!');
}

runTests().catch((err) => {
  console.error('✗ Falha nos testes PWA/Push:', err);
  process.exit(1);
});

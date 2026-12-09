/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const CACHE_VERSION = 'v1';
const PUBLIC_STORE_API_CACHE = `zapstore-public-store-api-${CACHE_VERSION}`;
const STATIC_IMAGES_CACHE = `zapstore-static-images-${CACHE_VERSION}`;
const GOOGLE_FONTS_STYLE_CACHE = `zapstore-google-fonts-css-${CACHE_VERSION}`;
const GOOGLE_FONTS_WEB_CACHE = `zapstore-google-fonts-files-${CACHE_VERSION}`;
const OFFLINE_FALLBACK_URL = '/offline.html';

// Mantém controle explícito de ativação (registerType: 'prompt') — não executa skipWaiting
// automaticamente para evitar interromper formulários ou causar ciclos de recarregamento.
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);

// Garante que a página offline fique disponível no cache desde a instalação do SW
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(`zapstore-offline-${CACHE_VERSION}`).then((cache) => cache.add(OFFLINE_FALLBACK_URL)).catch(() => undefined)
  );
});

// Remove caches antigos que não pertencem à versão atual
self.addEventListener('activate', (event) => {
  const validCaches = new Set([
    PUBLIC_STORE_API_CACHE,
    STATIC_IMAGES_CACHE,
    GOOGLE_FONTS_STYLE_CACHE,
    GOOGLE_FONTS_WEB_CACHE,
    `zapstore-offline-${CACHE_VERSION}`,
  ]);

  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('zapstore-') && !validCaches.has(key))
          .map((key) => caches.delete(key))
      )
    )
  );
});

// ---------------------------------------------------------------------------
// 1. SEGURANÇA MULTI-TENANT E ROTAS PRIVADAS: NUNCA ARMAZENAR EM CACHE
// ---------------------------------------------------------------------------
// Qualquer requisição autenticada (header Authorization), mutação ou endpoint
// privado (/api/auth, /api/stores, /api/super-admin, /api/onboarding, /api/push)
// vai estritamente para NetworkOnly.
registerRoute(
  ({ request, url }) => {
    if (request.method !== 'GET') return true;
    if (request.headers.has('authorization')) return true;
    if (url.pathname.startsWith('/api/auth')) return true;
    if (url.pathname.startsWith('/api/stores')) return true;
    if (url.pathname.startsWith('/api/super-admin')) return true;
    if (url.pathname.startsWith('/api/onboarding')) return true;
    if (url.pathname.startsWith('/api/push')) return true;
    if (url.pathname.startsWith('/health') || url.pathname.startsWith('/api/health')) return true;
    return false;
  },
  new NetworkOnly()
);

// ---------------------------------------------------------------------------
// 2. API PÚBLICA DE VITRINE (READ-ONLY) — NETWORK FIRST COM TTL CURTO
// ---------------------------------------------------------------------------
// Apenas endpoints públicos não-autenticados de leitura de loja (/api/public/stores/by-slug/* e /resolve).
// A chave inclui origem + path + query, e o cache é limpo ao trocar de tenant ou sair.
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    !request.headers.has('authorization') &&
    (url.pathname.startsWith('/api/public/stores/by-slug/') ||
      url.pathname === '/api/public/stores/resolve'),
  new NetworkFirst({
    cacheName: PUBLIC_STORE_API_CACHE,
    networkTimeoutSeconds: 4,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({
        maxEntries: 25,
        maxAgeSeconds: 60 * 15, // 15 minutos
      }),
    ],
  })
);

// ---------------------------------------------------------------------------
// 3. FONTES E IMAGENS ESTÁTICAS — CACHE FIRST / STALE-WHILE-REVALIDATE
// ---------------------------------------------------------------------------
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.cdnfonts.com',
  new StaleWhileRevalidate({
    cacheName: GOOGLE_FONTS_STYLE_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30 }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: GOOGLE_FONTS_WEB_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 }),
    ],
  })
);

registerRoute(
  ({ request, url }) =>
    request.destination === 'image' &&
    (url.origin === self.location.origin || url.protocol === 'https:'),
  new CacheFirst({
    cacheName: STATIC_IMAGES_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 14, // 14 dias
        purgeOnQuotaError: true,
      }),
    ],
  })
);

// ---------------------------------------------------------------------------
// 4. NAVEGAÇÃO SPA — NETWORK FIRST COM FALLBACK PARA APP SHELL / OFFLINE.HTML
// ---------------------------------------------------------------------------
const navigationStrategy = new NetworkFirst({
  cacheName: `zapstore-nav-${CACHE_VERSION}`,
  networkTimeoutSeconds: 4,
  plugins: [new CacheableResponsePlugin({ statuses: [200] })],
});

registerRoute(
  ({ request, url }) => {
    if (request.mode !== 'navigate') return false;
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/health')) return false;
    return true;
  },
  async ({ request, event, url }) => {
    try {
      // Rotas administrativas privadas não devem ser servidas de cache obsoleto se online,
      // mas se offline preservam o shell SPA já carregado (autenticação continua validada no app/servidor).
      const response = await navigationStrategy.handle({ request, event });
      if (response) return response;
    } catch {
      // Fall through to cached shell or offline fallback
    }

    // Tenta servir o shell SPA pré-cacheado apenas para navegação segura
    const cachedIndex = await caches.match('/index.html', { ignoreSearch: true });
    if (cachedIndex && !url.pathname.startsWith('/super-admin')) {
      return cachedIndex;
    }

    const offlinePage = await caches.match(OFFLINE_FALLBACK_URL, { ignoreSearch: true });
    return (
      offlinePage ||
      new Response('Você está offline. Reconecte-se para continuar navegando.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    );
  }
);

// ---------------------------------------------------------------------------
// 5. MENSAGENS CONTROLADAS (ATUALIZAÇÃO E LIMPEZA DE CACHES)
// ---------------------------------------------------------------------------
self.addEventListener('message', (event) => {
  const payload = event.data as { type?: string; tenantSlug?: string } | undefined;
  if (!payload || typeof payload.type !== 'string') return;

  if (payload.type === 'SKIP_WAITING') {
    void self.skipWaiting();
    return;
  }

  if (payload.type === 'CLEAR_PRIVATE_CACHES') {
    event.waitUntil(
      Promise.all([
        caches.delete(PUBLIC_STORE_API_CACHE),
        caches.delete(`zapstore-nav-${CACHE_VERSION}`),
      ]).then(() => undefined)
    );
    return;
  }

  if (payload.type === 'CLEAR_TENANT_CACHE') {
    event.waitUntil(caches.delete(PUBLIC_STORE_API_CACHE).then(() => undefined));
  }
});

// ---------------------------------------------------------------------------
// 6. WEB PUSH NOTIFICATIONS & DEEP-LINKING SEGURO
// ---------------------------------------------------------------------------
interface PushPayloadData {
  title?: string;
  body?: string;
  icon?: string;
  badge?: string;
  tag?: string;
  url?: string;
  storeSlug?: string;
  eventType?: string;
  orderId?: string;
}

function sanitizeNotificationTargetUrl(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '/';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.origin === self.location.origin) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // fallback seguro
  }
  return '/';
}

self.addEventListener('push', (event) => {
  let data: PushPayloadData = {};
  try {
    data = event.data ? (event.data.json() as PushPayloadData) : {};
  } catch {
    data = {
      title: 'Nova notificação',
      body: event.data?.text() || 'Você recebeu uma nova atualização.',
    };
  }

  const title = (data.title || 'Nova notificação').slice(0, 120);
  const body = (data.body || 'Confira os detalhes no aplicativo.').slice(0, 260);
  const targetUrl = sanitizeNotificationTargetUrl(data.url);

  const options: NotificationOptions = {
    body,
    icon: data.icon || '/pwa-192x192.png',
    badge: data.badge || '/pwa-192x192.png',
    tag: data.tag || data.eventType || 'zapstore-notification',
    data: {
      url: targetUrl,
      storeSlug: data.storeSlug || null,
      eventType: data.eventType || null,
      orderId: data.orderId || null,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const notifData = (event.notification.data || {}) as { url?: string };
  const targetPath = sanitizeNotificationTargetUrl(notifData.url);
  const targetAbsoluteUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus().then((focused) => {
            if (focused && 'navigate' in focused) {
              return (focused as WindowClient).navigate(targetAbsoluteUrl).catch(() => focused);
            }
            return focused;
          });
        }
      }
      return self.clients.openWindow(targetAbsoluteUrl);
    })
  );
});

/**
 * Ponte segura entre a aplicação React e o Service Worker do ZapStore.
 * Garante limpeza imediata de caches sensíveis/tenant ao sair da conta ou trocar de loja.
 */

const PRIVATE_OR_TENANT_CACHE_PREFIXES = [
  'zapstore-public-store-api-',
  'zapstore-nav-',
];

export async function clearPrivateServiceWorkerCaches(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_PRIVATE_CACHES' });
    }
  } catch {
    // fallback via Cache Storage API abaixo
  }

  if ('caches' in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((key) => PRIVATE_OR_TENANT_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix)))
          .map((key) => window.caches.delete(key))
      );
    } catch {
      // ignora erro em contextos restritivos
    }
  }
}

export async function clearTenantServiceWorkerCache(tenantSlug?: string): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'CLEAR_TENANT_CACHE',
        tenantSlug,
      });
    }
  } catch {
    // fallback abaixo
  }

  if ('caches' in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('zapstore-public-store-api-'))
          .map((key) => window.caches.delete(key))
      );
    } catch {
      // ignora erro
    }
  }
}

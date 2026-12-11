import { Router, type NextFunction, type Request, type Response } from 'express';
import { getServerEnv, type ServerEnvConfig } from '../../config/env.ts';
import { isDatabaseConnectivityOrAuthError } from '../../middleware/errorHandler.ts';
import type { PushNotificationService } from '../../services/pushNotificationService.ts';
import type { StoreBrandingService } from '../../services/storeBrandingService.ts';
import type { StoreCommerceService } from '../../services/storeCommerceService.ts';

export interface PublicStoresRouterDeps {
  env?: ServerEnvConfig;
  storeBrandingService: StoreBrandingService;
  pushNotificationService?: PushNotificationService;
  storeCommerceService?: StoreCommerceService;
}

function getParam(req: Request, key: string): string {
  const raw = req.params[key];
  return Array.isArray(raw) ? raw[0] : raw ?? '';
}

function getQueryString(req: Request, key: string): string | undefined {
  const raw = req.query[key];
  if (typeof raw === 'string') return raw.trim() || undefined;
  return undefined;
}

function buildShortName(name: string): string {
  const cleaned = name.trim() || 'Minha Loja';
  if (cleaned.length <= 12) return cleaned;
  return cleaned.slice(0, 12).trim();
}

/**
 * Rotas públicas da loja única: identidade visual, manifest PWA dinâmico
 * e inscrição push de acompanhamento de pedido para clientes.
 */
export function createPublicStoresRouter(deps: PublicStoresRouterDeps): Router {
  const router = Router();
  const env = deps.env ?? getServerEnv();

  const canUseLocalDevFallback = (error: unknown): boolean =>
    !env.isProduction &&
    !env.requireDatabase &&
    isDatabaseConnectivityOrAuthError(error).matched;

  // Endpoint principal da loja única configurada neste deploy
  router.get('/current', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resolved = await deps.storeBrandingService.resolveCurrentPublicStore();
      res.status(200).json({
        ok: true,
        data: resolved,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      if (canUseLocalDevFallback(error)) {
        res.status(200).json({
          ok: true,
          data: null,
          meta: { fallbackMode: 'local' },
          requestId: req.context?.requestId,
        });
        return;
      }
      next(error);
    }
  });

  router.get('/resolve', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = getQueryString(req, 'slug');
      const resolved = slug
        ? await deps.storeBrandingService.resolvePublicStore({ slug })
        : await deps.storeBrandingService.resolveCurrentPublicStore();

      res.status(200).json({
        ok: true,
        data: resolved,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      if (!getQueryString(req, 'slug') && canUseLocalDevFallback(error)) {
        res.status(200).json({
          ok: true,
          data: null,
          meta: { fallbackMode: 'local' },
          requestId: req.context?.requestId,
        });
        return;
      }
      next(error);
    }
  });

  // Manifest Web dinâmico da loja única (sempre na raiz /).
  router.get('/manifest', async (req: Request, res: Response) => {
    const slug = getQueryString(req, 'slug');
    const fallbackName = env.storeName || env.appBrandName || 'Minha Loja';

    const fallbackManifest = {
      id: '/',
      name: fallbackName,
      short_name: buildShortName(fallbackName),
      description: `Catálogo digital e pedidos online de ${fallbackName}.`,
      lang: 'pt-BR',
      display: 'standalone',
      orientation: 'any',
      start_url: '/',
      scope: '/',
      theme_color: '#1d4ed8',
      background_color: '#ffffff',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        {
          src: '/pwa-maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    };

    try {
      const resolved = slug
        ? await deps.storeBrandingService.resolvePublicStore({ slug })
        : await deps.storeBrandingService.resolveCurrentPublicStore();
      const id = resolved.identity;
      const storeDisplayName = id.commercialName || id.storeName || fallbackName;
      const manifest = {
        id: '/',
        name: storeDisplayName,
        short_name: buildShortName(storeDisplayName),
        description:
          id.appearance.tagline ||
          id.publicContact.description ||
          `Catálogo digital oficial de ${storeDisplayName}.`,
        lang: 'pt-BR',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        theme_color: id.primaryColor || '#1d4ed8',
        background_color: id.backgroundColor || '#ffffff',
        icons: fallbackManifest.icons,
      };

      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.status(200).send(JSON.stringify(manifest));
    } catch {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'private, max-age=60');
      res.status(200).send(JSON.stringify(fallbackManifest));
    }
  });

  router.get('/by-slug/:slug', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = getParam(req, 'slug');
      const resolved = await deps.storeBrandingService.resolvePublicStore({ slug });
      res.status(200).json({
        ok: true,
        data: resolved,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      next(error);
    }
  });

  // Inscrição pública de cliente na loja única (sem necessidade de slug na URL)
  router.post(
    '/push/customer-subscribe',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const resolved = await deps.storeBrandingService.resolveCurrentPublicStore();
        const result = await deps.pushNotificationService.registerCustomerOrderSubscription(
          resolved.identity.storeId,
          req.body,
          req.header('user-agent') || undefined
        );
        res.status(201).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/push/customer-unsubscribe',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const resolved = await deps.storeBrandingService.resolveCurrentPublicStore();
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const result = await deps.pushNotificationService.unregisterCustomerOrderSubscription(
          resolved.identity.storeId,
          typeof body.endpoint === 'string' ? body.endpoint : ''
        );
        res.status(200).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Aliases retrocompatíveis com :slug
  router.post(
    '/:slug/push/customer-subscribe',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const slug = getParam(req, 'slug');
        const resolved = await deps.storeBrandingService.resolvePublicStore({ slug });
        const result = await deps.pushNotificationService.registerCustomerOrderSubscription(
          resolved.identity.storeId,
          req.body,
          req.header('user-agent') || undefined
        );
        res.status(201).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:slug/push/customer-unsubscribe',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const slug = getParam(req, 'slug');
        const resolved = await deps.storeBrandingService.resolvePublicStore({ slug });
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const result = await deps.pushNotificationService.unregisterCustomerOrderSubscription(
          resolved.identity.storeId,
          typeof body.endpoint === 'string' ? body.endpoint : ''
        );
        res.status(200).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // =========================================================================
  // COMÉRCIO PÚBLICO (Catálogo, Pedidos, Rastreio e Avaliações no PostgreSQL)
  // =========================================================================
  router.get('/commerce', async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!deps.storeCommerceService) {
        res.status(200).json({
          ok: true,
          data: null,
          meta: { fallbackMode: 'local' },
          requestId: req.context?.requestId,
        });
        return;
      }
      const bundle = await deps.storeCommerceService.getPublicStoreCommerce();
      res.status(200).json({
        ok: true,
        data: bundle,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      if (canUseLocalDevFallback(error)) {
        res.status(200).json({
          ok: true,
          data: null,
          meta: { fallbackMode: 'local' },
          requestId: req.context?.requestId,
        });
        return;
      }
      next(error);
    }
  });

  router.post('/orders', async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!deps.storeCommerceService) {
        res.status(503).json({
          ok: false,
          error: { code: 'COMMERCE_UNAVAILABLE', message: 'Persistência de pedidos indisponível.' },
        });
        return;
      }
      const created = await deps.storeCommerceService.createPublicOrder(req.body);
      res.status(201).json({
        ok: true,
        data: created,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      if (canUseLocalDevFallback(error)) {
        res.status(200).json({
          ok: true,
          data: null,
          meta: { fallbackMode: 'local' },
          requestId: req.context?.requestId,
        });
        return;
      }
      next(error);
    }
  });

  router.get('/orders/:orderCode', async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!deps.storeCommerceService) {
        res.status(200).json({
          ok: true,
          data: null,
          meta: { fallbackMode: 'local' },
          requestId: req.context?.requestId,
        });
        return;
      }
      const order = await deps.storeCommerceService.getPublicOrderByCode(getParam(req, 'orderCode'));
      res.status(200).json({
        ok: true,
        data: order,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      if (canUseLocalDevFallback(error)) {
        res.status(200).json({
          ok: true,
          data: null,
          meta: { fallbackMode: 'local' },
          requestId: req.context?.requestId,
        });
        return;
      }
      next(error);
    }
  });

  router.post('/reviews', async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!deps.storeCommerceService) {
        res.status(503).json({
          ok: false,
          error: { code: 'COMMERCE_UNAVAILABLE', message: 'Serviço de avaliações indisponível.' },
        });
        return;
      }
      const saved = await deps.storeCommerceService.createPublicReview(req.body);
      res.status(201).json({
        ok: true,
        data: saved,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      if (canUseLocalDevFallback(error)) {
        res.status(200).json({
          ok: true,
          data: null,
          meta: { fallbackMode: 'local' },
          requestId: req.context?.requestId,
        });
        return;
      }
      next(error);
    }
  });

  return router;
}

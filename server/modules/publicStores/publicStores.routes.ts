import { Router, type NextFunction, type Request, type Response } from 'express';
import { getServerEnv, type ServerEnvConfig } from '../../config/env.ts';
import type { PushNotificationService } from '../../services/pushNotificationService.ts';
import type { StoreBrandingService } from '../../services/storeBrandingService.ts';

export interface PublicStoresRouterDeps {
  env?: ServerEnvConfig;
  storeBrandingService: StoreBrandingService;
  pushNotificationService?: PushNotificationService;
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
  const cleaned = name.trim() || 'ZapStore';
  if (cleaned.length <= 12) return cleaned;
  return cleaned.slice(0, 12).trim();
}

/**
 * Rotas públicas de resolução de estabelecimento, manifest PWA dinâmico por tenant
 * e inscrição push de acompanhamento de pedido para clientes.
 */
export function createPublicStoresRouter(deps: PublicStoresRouterDeps): Router {
  const router = Router();
  const env = deps.env ?? getServerEnv();

  router.get('/resolve', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = getQueryString(req, 'slug');
      const queryHostname = env.isProduction ? undefined : getQueryString(req, 'hostname');
      const forwardedHost = req.header('x-forwarded-host');
      const hostHeader = req.header('host');

      const effectiveHostname = forwardedHost || queryHostname || hostHeader || undefined;

      const resolved = await deps.storeBrandingService.resolvePublicStore({
        slug,
        hostname: slug ? undefined : effectiveHostname,
      });

      res.status(200).json({
        ok: true,
        data: resolved,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      next(error);
    }
  });

  // Manifest Web dinâmico adaptado ao tenant atual (por slug ou domínio próprio/subdomínio).
  // Em domínios próprios/subdomínios oferece instalação com identidade isolada por origem.
  router.get('/manifest', async (req: Request, res: Response) => {
    const slug = getQueryString(req, 'slug');
    const queryHostname = env.isProduction ? undefined : getQueryString(req, 'hostname');
    const forwardedHost = req.header('x-forwarded-host');
    const hostHeader = req.header('host');
    const effectiveHostname = forwardedHost || queryHostname || hostHeader || undefined;

    const fallbackManifest = {
      id: '/',
      name: 'ZapStore SaaS',
      short_name: 'ZapStore',
      description: 'Plataforma SaaS de catálogos digitais e pedidos via WhatsApp.',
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
      const resolved = await deps.storeBrandingService.resolvePublicStore({
        slug,
        hostname: slug ? undefined : effectiveHostname,
      });
      const id = resolved.identity;
      const startUrl = slug ? `/loja/${encodeURIComponent(id.slug)}` : '/';
      const manifest = {
        id: startUrl,
        name: id.commercialName || id.storeName || 'ZapStore',
        short_name: buildShortName(id.commercialName || id.storeName || 'ZapStore'),
        description:
          id.appearance.tagline ||
          id.publicContact.description ||
          `Catálogo digital oficial de ${id.commercialName || id.storeName}.`,
        lang: 'pt-BR',
        display: 'standalone',
        orientation: 'any',
        start_url: startUrl,
        scope: slug ? `/loja/${encodeURIComponent(id.slug)}` : '/',
        theme_color: id.primaryColor || '#1d4ed8',
        background_color: id.backgroundColor || '#ffffff',
        icons: fallbackManifest.icons,
      };

      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.setHeader('Vary', 'Host, X-Forwarded-Host');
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

  // Inscrição pública de cliente vinculada estritamente à loja + orderId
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

  return router;
}

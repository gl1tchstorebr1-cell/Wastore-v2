import { Router, type NextFunction, type Request, type Response } from 'express';
import { getServerEnv, type ServerEnvConfig } from '../../config/env.ts';
import type { StoreBrandingService } from '../../services/storeBrandingService.ts';

export interface PublicStoresRouterDeps {
  env?: ServerEnvConfig;
  storeBrandingService: StoreBrandingService;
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

/**
 * Rotas públicas de resolução de estabelecimento e identidade visual.
 *
 * Métodos suportados:
 * - GET /api/public/stores/by-slug/:slug
 * - GET /api/public/stores/resolve (em produção confia exclusivamente em X-Forwarded-Host / Host no servidor)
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

      // Em produção, ?hostname= é ignorado: o servidor valida apenas X-Forwarded-Host / Host.
      // Fora de produção, X-Forwarded-Host tem precedência sobre ?hostname=, que atua apenas em testes locais.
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

  return router;
}

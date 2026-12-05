import type { NextFunction, Request, Response } from 'express';
import type { ServerEnvConfig } from '../config/env.ts';
import { HttpError } from './errorHandler.ts';

function isSameOrigin(origin: string, req: Request): boolean {
  try {
    const parsedOrigin = new URL(origin);
    const forwardedHost = (req.header('x-forwarded-host') || '').split(',')[0]?.trim();
    const requestHost = (forwardedHost || req.header('host') || '').trim().toLowerCase();
    return Boolean(requestHost && parsedOrigin.host.toLowerCase() === requestHost);
  } catch {
    return false;
  }
}

export function createCorsMiddleware(env: Pick<ServerEnvConfig, 'corsAllowedOrigins'>) {
  const allowedSet = new Set(env.corsAllowedOrigins);

  return function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
    const origin = (req.header('origin') || '').trim();
    res.setHeader('Vary', 'Origin');

    if (!origin) {
      next();
      return;
    }

    const allowed = allowedSet.has(origin) || isSameOrigin(origin, req);

    if (!allowed) {
      next(
        new HttpError(
          403,
          'CORS_ORIGIN_NOT_ALLOWED',
          'Origem não autorizada pela política de CORS deste ambiente.'
        )
      );
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type,Authorization,X-Request-Id,X-Store-Slug'
    );
    res.setHeader('Access-Control-Expose-Headers', 'X-Request-Id');
    res.setHeader('Access-Control-Max-Age', '600');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}

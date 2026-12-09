import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { TenantSummary } from '../../packages/shared-types/saas.ts';
import type { Logger } from '../lib/logger.ts';

const SAFE_REQUEST_ID_REGEX = /^[a-zA-Z0-9._-]{1,64}$/;
const SAFE_SLUG_REGEX = /^[a-z0-9-]{1,64}$/;

export interface RequestContextData {
  requestId: string;
  startedAt: number;
  storeSlug?: string;
  tenant?: TenantSummary;
}

declare global {
  namespace Express {
    interface Request {
      context?: RequestContextData;
    }
  }
}

export function createRequestContextMiddleware(logger: Logger) {
  return function requestContextMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const rawRequestId = (req.header('x-request-id') || '').trim();
    const requestId = SAFE_REQUEST_ID_REGEX.test(rawRequestId)
      ? rawRequestId
      : crypto.randomUUID();

    const rawSlug = (req.header('x-store-slug') || '').trim().toLowerCase();
    const storeSlug = SAFE_SLUG_REGEX.test(rawSlug) ? rawSlug : undefined;
    const startedAt = Date.now();

    req.context = {
      requestId,
      startedAt,
      storeSlug,
    };

    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const durationMs = Date.now() - startedAt;
      const isApiOrHealth = req.path === '/health' || req.path.startsWith('/api');
      if (!isApiOrHealth && res.statusCode < 400) return;

      const meta = {
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs,
        storeSlug,
      };

      if (res.statusCode === 503) {
        logger.warn('HTTP request completed with service unavailable', meta);
      } else if (res.statusCode >= 500) {
        logger.error('HTTP request failed', meta);
      } else if (res.statusCode >= 400) {
        logger.warn('HTTP request completed with client error', meta);
      } else {
        logger.info('HTTP request completed', meta);
      }
    });

    next();
  };
}

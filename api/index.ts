import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Express } from 'express';
import { createApiApp } from '../server/app.ts';
import { EnvValidationError, getServerEnv } from '../server/config/env.ts';

let cachedApp: Express | null = null;

function getOrCreateApp(): { app: Express | null; error: unknown } {
  if (cachedApp) {
    return { app: cachedApp, error: null };
  }

  try {
    const env = getServerEnv();
    const { app } = createApiApp({ env });
    cachedApp = app;
    return { app: cachedApp, error: null };
  } catch (error) {
    return { app: null, error };
  }
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const { app, error } = getOrCreateApp();

  if (!app) {
    const isEnvError = error instanceof EnvValidationError;
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        status: 'error',
        error: {
          code: isEnvError ? 'SERVER_CONFIG_ERROR' : 'SERVER_BOOTSTRAP_ERROR',
          message: isEnvError
            ? 'Configuração de variáveis de ambiente inválida no servidor.'
            : 'Falha ao inicializar a API no ambiente serverless.',
          issues: isEnvError ? error.issues : undefined,
        },
      })
    );
    return;
  }

  app(req as Parameters<Express>[0], res as Parameters<Express>[1]);
}


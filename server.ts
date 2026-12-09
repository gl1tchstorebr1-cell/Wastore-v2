import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApiApp } from './server/app.ts';
import { EnvValidationError, getServerEnv } from './server/config/env.ts';
import { closePostgresPool } from './server/db/postgres.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function bootstrap(): Promise<void> {
  const env = getServerEnv();
  const apiOnly = process.env.API_ONLY === 'true';

  const { app, logger, errorHandler } = createApiApp({
    env,
    attachErrorHandler: false,
  });

  const server = http.createServer(app);

  if (!apiOnly) {
    if (env.isDevelopment) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: process.env.DISABLE_HMR === 'true' ? false : true,
          ws: { server },
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else if (env.isProduction) {
      const distDir = path.resolve(__dirname, 'dist');
      const indexHtmlPath = path.join(distDir, 'index.html');

      if (fs.existsSync(distDir) && fs.existsSync(indexHtmlPath)) {
        app.use(express.static(distDir));
        app.get(/^(?!\/api(?:\/|$)|\/health(?:\/|$)).*/, (_req, res) => {
          res.sendFile(indexHtmlPath);
        });
      } else {
        logger.warn('Build de produção (dist/) não encontrado. Apenas rotas de API serão servidas.');
      }
    }
  }

  app.use(errorHandler);

  server.listen(env.port, '0.0.0.0', () => {
    logger.info('Store server initialized', {
      port: env.port,
      environment: env.nodeEnv,
      apiOnly,
      persistenceMode: env.isSupabaseAdminConfigured ? 'supabase' : 'local',
      postgresConfigured: env.isPostgresConfigured,
      bodyLimit: env.bodyLimit,
      corsAllowedOriginsCount: env.corsAllowedOrigins.length,
    });
  });

  const shutdown = (signal: string) => {
    logger.info('Shutting down store server', { signal });
    server.close(async () => {
      await closePostgresPool().catch(() => undefined);
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((error: unknown) => {
  if (error instanceof EnvValidationError) {
    console.error(error.message);
  } else {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        service: 'zapstore-api',
        message: 'Falha fatal ao iniciar o servidor.',
        errorMessage: error instanceof Error ? error.message : String(error),
      })
    );
  }
  process.exit(1);
});

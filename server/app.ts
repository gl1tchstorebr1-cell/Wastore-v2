import express, { type Express } from 'express';
import { getServerEnv, type ServerEnvConfig } from './config/env.ts';
import { createLogger, type Logger } from './lib/logger.ts';
import { createCorsMiddleware } from './middleware/cors.ts';
import { createErrorHandlerMiddleware, notFoundHandler } from './middleware/errorHandler.ts';
import { createRequestContextMiddleware } from './middleware/requestContext.ts';
import { createAuthRouter } from './modules/auth/auth.routes.ts';
import { createHealthRouter } from './modules/health/health.routes.ts';
import { createOnboardingRouter } from './modules/onboarding/onboarding.routes.ts';
import { createPublicStoresRouter } from './modules/publicStores/publicStores.routes.ts';
import { createPushRouter } from './modules/push/push.routes.ts';
import { createPublicQrRouter } from './modules/qrcodes/publicQr.routes.ts';
import { createStoresRouter } from './modules/stores/stores.routes.ts';
import { createSuperAdminRouter } from './modules/superAdmin/superAdmin.routes.ts';
import {
  createAuthService,
  type AccessTokenVerifier,
  type SqlQueryable,
} from './services/authService.ts';
import { createAuthorizationService } from './services/authorizationService.ts';
import {
  createStoreBrandingService,
  type StoreBrandingServiceOptions,
} from './services/storeBrandingService.ts';
import { createStoreBuilderService } from './services/storeBuilderService.ts';
import {
  createStoreOnboardingService,
  type StoreOnboardingServiceOptions,
} from './services/storeOnboardingService.ts';
import {
  createPushNotificationService,
  type PushNotificationServiceOptions,
} from './services/pushNotificationService.ts';
import { createQrCodeService } from './services/qrCodeService.ts';
import { createStoreResolverService } from './services/storeResolverService.ts';
import { createSuperAdminService } from './services/superAdminService.ts';

export interface CreateApiAppOptions {
  env?: ServerEnvConfig;
  logger?: Logger;
  attachErrorHandler?: boolean;
  db?: SqlQueryable;
  tokenVerifier?: AccessTokenVerifier;
  onboardingOptions?: Pick<StoreOnboardingServiceOptions, 'onAfterStoreInsert'>;
  brandingOptions?: Pick<StoreBrandingServiceOptions, 'storageUploader' | 'dnsTxtResolver'>;
  pushOptions?: Pick<PushNotificationServiceOptions, 'pushDispatcher'>;
}

export interface ApiAppBundle {
  app: Express;
  env: ServerEnvConfig;
  logger: Logger;
  errorHandler: ReturnType<typeof createErrorHandlerMiddleware>;
}

/**
 * Fábrica organizada da aplicação Express.
 * Configura identificação de requisição, logs estruturados, CORS restritivo por ambiente,
 * limite de payload, rotas /health, /api/auth, /api/stores, /api/public/stores, /api/onboarding
 * e tratamento padronizado de erros.
 */
export function createApiApp(options: CreateApiAppOptions = {}): ApiAppBundle {
  const env = options.env ?? getServerEnv();
  const logger =
    options.logger ??
    createLogger({
      environment: env.nodeEnv,
      level: env.logLevel,
    });

  const app = express();
  const corsMiddleware = createCorsMiddleware(env);
  const errorHandler = createErrorHandlerMiddleware({
    environment: env.nodeEnv,
    logger,
  });

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(createRequestContextMiddleware(logger));

  const defaultJsonParser = express.json({ limit: env.bodyLimit });
  const brandingAssetJsonParser = express.json({ limit: '4mb' });
  const builderJsonParser = express.json({ limit: '1mb' });
  const defaultUrlEncodedParser = express.urlencoded({ extended: false, limit: env.bodyLimit });

  const apiMiddlewareStack = [corsMiddleware, defaultJsonParser, defaultUrlEncodedParser];

  const storesMiddlewareStack: express.RequestHandler[] = [
    corsMiddleware,
    (req, res, next) => {
      if (
        (req.method === 'POST' && /^\/[^/]+\/branding\/assets\/?$/.test(req.path)) ||
        /^\/[^/]+\/qrcodes(\/.*)?$/.test(req.path)
      ) {
        return brandingAssetJsonParser(req, res, next);
      }
      if (/^\/[^/]+\/builder(\/.*)?$/.test(req.path)) {
        return builderJsonParser(req, res, next);
      }
      return defaultJsonParser(req, res, next);
    },
    defaultUrlEncodedParser,
  ];

  const authService = createAuthService({
    env,
    db: options.db,
    tokenVerifier: options.tokenVerifier,
  });
  const authorizationService = createAuthorizationService({
    env,
    db: options.db,
  });
  const storeResolverService = createStoreResolverService({
    env,
    db: options.db,
  });
  const storeBrandingService = createStoreBrandingService({
    env,
    db: options.db,
    storageUploader: options.brandingOptions?.storageUploader,
    dnsTxtResolver: options.brandingOptions?.dnsTxtResolver,
  });
  const storeBuilderService = createStoreBuilderService({
    env,
    db: options.db,
  });
  const storeOnboardingService = createStoreOnboardingService({
    env,
    db: options.db,
    onAfterStoreInsert: options.onboardingOptions?.onAfterStoreInsert,
  });
  const superAdminService = createSuperAdminService({
    env,
    db: options.db,
    storeOnboardingService,
  });
  const pushNotificationService = createPushNotificationService({
    env,
    db: options.db,
    pushDispatcher: options.pushOptions?.pushDispatcher,
  });
  const qrCodeService = createQrCodeService({
    env,
    db: options.db,
  });

  const healthRouter = createHealthRouter(env);
  const authRouter = createAuthRouter({ authService, authorizationService });
  const pushRouter = createPushRouter({ pushNotificationService });
  const publicQrRouter = createPublicQrRouter({ qrCodeService });
  const storesRouter = createStoresRouter({
    authService,
    authorizationService,
    storeResolverService,
    storeBrandingService,
    storeBuilderService,
    pushNotificationService,
    qrCodeService,
  });
  const publicStoresRouter = createPublicStoresRouter({
    env,
    storeBrandingService,
    pushNotificationService,
  });
  const onboardingRouter = createOnboardingRouter({
    authService,
    authorizationService,
    storeOnboardingService,
  });
  const superAdminRouter = createSuperAdminRouter({
    authService,
    authorizationService,
    superAdminService,
  });

  app.use('/health', ...apiMiddlewareStack, healthRouter);
  app.use('/api/health', ...apiMiddlewareStack, healthRouter);
  app.use('/api/auth', ...apiMiddlewareStack, authRouter);
  app.use('/api/push', ...apiMiddlewareStack, pushRouter);
  app.use('/api/public/qrcodes', ...apiMiddlewareStack, publicQrRouter);
  app.use('/api/public/stores', ...apiMiddlewareStack, publicStoresRouter);
  app.use('/api/stores', ...storesMiddlewareStack, storesRouter);
  app.use('/api/onboarding', ...apiMiddlewareStack, onboardingRouter);
  app.use('/api/super-admin', ...apiMiddlewareStack, superAdminRouter);
  app.use('/api', ...apiMiddlewareStack, notFoundHandler);

  if (options.attachErrorHandler !== false) {
    app.use(errorHandler);
  }

  return { app, env, logger, errorHandler };
}

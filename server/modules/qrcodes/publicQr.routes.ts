import { Router, type NextFunction, type Request, type Response } from 'express';
import { isSafeHttpUrl, type QrCodeService } from '../../services/qrCodeService.ts';

export interface PublicQrRouterDeps {
  qrCodeService: QrCodeService;
}

function getParam(req: Request, key: string): string {
  const raw = req.params[key];
  return Array.isArray(raw) ? raw[0] : raw ?? '';
}

export function createPublicQrRouter(deps: PublicQrRouterDeps): Router {
  const router = Router();

  // Resolve QR Code dinâmico por shortCode (retorna JSON para SPA ou 302 com ?redirect=1)
  router.get('/:shortCode', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const shortCode = getParam(req, 'shortCode');
      const resolved = await deps.qrCodeService.resolvePublicDynamicQr(shortCode);

      if (req.query.redirect === '1' && isSafeHttpUrl(resolved.targetUrl)) {
        res.redirect(302, resolved.targetUrl);
        return;
      }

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

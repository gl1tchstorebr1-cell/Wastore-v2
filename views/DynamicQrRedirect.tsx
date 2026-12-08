import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ExternalLink, Loader2, QrCode } from 'lucide-react';
import { resolvePublicDynamicQr } from '../src/services/qrcodes/qrCodeService';

function isSafeRedirectUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const DynamicQrRedirect: React.FC = () => {
  const { shortCode } = useParams<{ shortCode: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'redirecting' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [fallbackTarget, setFallbackTarget] = useState<{ url: string; storeName: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    const code = (shortCode || '').trim();
    if (!code) {
      setStatus('error');
      setErrorMessage('Código do QR não informado.');
      return;
    }

    (async () => {
      try {
        const resolved = await resolvePublicDynamicQr(code);
        if (!active) return;

        if (!isSafeRedirectUrl(resolved.targetUrl)) {
          setStatus('error');
          setErrorMessage('O destino deste QR Code não é válido.');
          return;
        }

        setFallbackTarget({ url: resolved.targetUrl, storeName: resolved.storeName });
        setStatus('redirecting');

        // Navegação SPA se mesmo origin, ou redirect seguro para domínios próprios / WhatsApp / Instagram
        try {
          const parsed = new URL(resolved.targetUrl, window.location.origin);
          if (parsed.origin === window.location.origin) {
            navigate(`${parsed.pathname}${parsed.search}${parsed.hash}`, { replace: true });
            return;
          }
        } catch {
          // Segue para location.replace
        }

        window.location.replace(resolved.targetUrl);
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setErrorMessage(
          err instanceof Error && err.message
            ? err.message
            : 'Este QR Code foi pausado, expirou ou não está disponível no momento.'
        );
      }
    })();

    return () => {
      active = false;
    };
  }, [shortCode, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center shadow-sm space-y-4">
        {status === 'error' ? (
          <>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
                QR Code indisponível
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">{errorMessage}</p>
            </div>
            <div className="pt-2">
              <Link
                to="/"
                className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-5 py-2.5 transition-colors"
              >
                Voltar à página inicial
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 flex items-center justify-center mx-auto">
              {status === 'loading' ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <QrCode className="w-6 h-6" />
              )}
            </div>
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-slate-900 dark:text-white">
                {status === 'loading'
                  ? 'Validando QR Code...'
                  : `Redirecionando para ${fallbackTarget?.storeName || 'a loja'}...`}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aguarde um instante enquanto abrimos o conteúdo com segurança.
              </p>
            </div>
            {fallbackTarget && (
              <div className="pt-2">
                <a
                  href={fallbackTarget.url}
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-5 py-2.5 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  Abrir destino agora
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DynamicQrRedirect;

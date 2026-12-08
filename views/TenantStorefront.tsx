import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Globe, Home, Store } from 'lucide-react';
import type { PublicStoreResolutionResult } from '@shared';
import { sanitizeStoreLogoUrl, useAppContext } from '../store';
import type { StoreSettings } from '../types';
import { Storefront } from './Storefront';
import { BuilderRenderer } from '../components/builder/BuilderRenderer';
import { frontendBrandingService } from '../src/services/branding/brandingService';
import { ApiClientError } from '../src/services/api/errors';
import { applyStoreVisualIdentityToDocument } from '../src/lib/applyStoreBranding';
import { useViewportDevice } from '../src/lib/useViewportDevice';
import { InstallAppButton } from '../components/pwa';

interface TenantStorefrontProps {
  mode?: 'slug' | 'host';
}

const RESOLUTION_LABELS: Record<PublicStoreResolutionResult['resolvedBy'], string> = {
  route_slug: 'Via rota /loja',
  subdomain: 'Via subdomínio',
  verified_domain: 'Via domínio próprio',
};

export const TenantStorefront: React.FC<TenantStorefrontProps> = ({
  mode = 'slug',
}) => {
  const { slug } = useParams<{ slug: string }>();
  const { settings: baseSettings } = useAppContext();
  const viewportDevice = useViewportDevice();

  const [loading, setLoading] = useState(true);
  const [resolution, setResolution] = useState<PublicStoreResolutionResult | null>(null);
  const [errorInfo, setErrorInfo] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorInfo(null);

    const run = async () => {
      try {
        const result =
          mode === 'host'
            ? await frontendBrandingService.resolvePublicStoreByHost()
            : await frontendBrandingService.resolvePublicStoreBySlug(slug || '');
        if (!active) return;
        setResolution(result);
      } catch (err) {
        if (!active) return;
        setResolution(null);
        if (err instanceof ApiClientError) {
          setErrorInfo({ code: err.code, message: err.message });
        } else {
          setErrorInfo({
            code: 'STORE_RESOLUTION_ERROR',
            message: 'Não foi possível carregar este estabelecimento.',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void run();

    return () => {
      active = false;
    };
  }, [mode, slug]);

  useEffect(() => {
    if (!resolution?.identity) return;
    return applyStoreVisualIdentityToDocument(resolution.identity);
  }, [resolution]);

  const mappedSettings = useMemo<StoreSettings | null>(() => {
    if (!resolution?.identity) return null;
    const id = resolution.identity;
    return {
      ...baseSettings,
      name: id.commercialName || id.storeName,
      description: id.appearance.tagline || id.publicContact.description || '',
      logoUrl: sanitizeStoreLogoUrl(id.logoUrl),
      coverImageUrl: '',
      contactEmail: '',
      primaryColor: id.primaryColor,
      secondaryColor: id.secondaryColor,
      layoutType: id.appearance.layoutType,
      whatsapp: id.publicContact.whatsapp || baseSettings.whatsapp,
    };
  }, [baseSettings, resolution]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-9 h-9 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">
            Carregando identidade do estabelecimento...
          </p>
        </div>
      </div>
    );
  }

  if (errorInfo || !resolution || !mappedSettings) {
    const isServiceUnavailable =
      errorInfo?.code === 'SERVICE_UNAVAILABLE' ||
      errorInfo?.code === 'NETWORK_ERROR' ||
      errorInfo?.code === 'INTERNAL_SERVER_ERROR';

    // Em desenvolvimento/preview, se o banco PostgreSQL estiver indisponível ou com credencial local desatualizada,
    // renderiza a vitrine local (incluindo o layout publicado do Editor Visual) para não travar o preview da loja.
    if (import.meta.env.DEV && mode === 'slug' && isServiceUnavailable) {
      return <Storefront storeSlug={slug || baseSettings.subdomain} />;
    }

    const isInactive = errorInfo?.code === 'STORE_INACTIVE';

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            {isServiceUnavailable
              ? 'Serviço temporariamente indisponível'
              : isInactive
                ? 'Estabelecimento indisponível'
                : 'Estabelecimento não encontrado'}
          </h1>
          <p className="text-sm text-slate-600">
            {errorInfo?.message ||
              'Verifique o endereço digitado ou confirme se o domínio foi verificado.'}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
            {isServiceUnavailable ? (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                Tentar novamente
              </button>
            ) : (
              <>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  <Home className="w-4 h-4" />
                  Acessar painel
                </Link>
                <Link
                  to="/cadastrar-loja"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  <Store className="w-4 h-4" />
                  Criar minha loja
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const { identity, publishedBuilderConfig } = resolution;

  // Se o lojista publicou um layout no Visual Store Builder, renderiza a versão publicada ao vivo
  if (publishedBuilderConfig && publishedBuilderConfig.pages?.length > 0) {
    return (
      <div className="min-h-screen transition-colors">
        <BuilderRenderer
          document={publishedBuilderConfig}
          storeOverride={mappedSettings}
          storeSlug={identity.slug}
          mode="public"
          device={viewportDevice}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: identity.backgroundColor,
        color: identity.textColor,
        fontFamily: `'${identity.fontFamily}', sans-serif`,
      }}
      className="min-h-screen transition-colors"
    >
      <div
        style={{
          backgroundColor:
            identity.appearance.headerStyle === 'minimal'
              ? identity.backgroundColor
              : identity.secondaryColor,
          color:
            identity.appearance.headerStyle === 'minimal' ? identity.textColor : '#FFFFFF',
          borderBottom: `2px solid ${identity.primaryColor}`,
        }}
        className="px-4 py-2.5 text-xs"
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {identity.logoUrl ? (
              <img
                src={identity.logoUrl}
                alt={identity.commercialName}
                className="w-7 h-7 rounded-lg object-cover bg-white/90 shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: identity.primaryColor }}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
              >
                <Store className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold truncate">{identity.commercialName}</p>
              {identity.appearance.tagline && identity.appearance.showStoreDescription && (
                <p className="opacity-80 truncate text-[11px]">{identity.appearance.tagline}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <InstallAppButton variant="compact" label="Instalar" />
            <span
              style={{ backgroundColor: identity.accentColor }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold text-white"
            >
              <Globe className="w-3 h-3" />
              {RESOLUTION_LABELS[resolution.resolvedBy]}
            </span>
          </div>
        </div>
      </div>

      <Storefront previewSettings={mappedSettings} storeSlug={identity.slug} />
    </div>
  );
};

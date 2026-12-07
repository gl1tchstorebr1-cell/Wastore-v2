import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Palette,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Store,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import type {
  AllowedStoreFont,
  StoreAssetKind,
  StoreDomainRecord,
  StoreDomainType,
  StoreVisualIdentity,
} from '@shared';
import {
  ALLOWED_STORE_FONTS,
  BRANDING_IMAGE_ALLOWED_MIMES,
  BRANDING_IMAGE_MAX_BYTES,
  containsUnsafeHtmlOrJs,
  isValidHexColor,
} from '@validation';
import { Badge, Button, Card, Input, PageHeader, Select } from '../components/admin/AdminUI';
import { useAuth } from '../src/contexts/AuthContext';
import { useStoreContext } from '../src/contexts/StoreContext';
import { frontendBrandingService } from '../src/services/branding/brandingService';
import { ApiClientError } from '../src/services/api/errors';
import { ensureAllowedStoreFontLoaded } from '../src/lib/applyStoreBranding';

const CARD_RADIUS_CLASS: Record<StoreVisualIdentity['appearance']['cardRadius'], string> = {
  sm: 'rounded-md',
  md: 'rounded-lg',
  lg: 'rounded-xl',
  xl: 'rounded-2xl',
};

const BUTTON_RADIUS_CLASS: Record<StoreVisualIdentity['appearance']['buttonRadius'], string> = {
  sm: 'rounded-md',
  md: 'rounded-lg',
  lg: 'rounded-xl',
  full: 'rounded-full',
};

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Não foi possível ler o arquivo selecionado.'));
      }
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
    reader.readAsDataURL(file);
  });
}

const DOMAIN_STATUS_BADGE: Record<
  StoreDomainRecord['verification_status'],
  { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  verified: { label: 'Verificado', tone: 'success' },
  pending: { label: 'Pendente DNS', tone: 'warning' },
  failed: { label: 'Falhou', tone: 'danger' },
  disabled: { label: 'Desativado', tone: 'neutral' },
};

export const AdminBranding: React.FC = () => {
  const { accessToken, authMode, hasPermission } = useAuth();
  const { activeStore, refreshStoreContext } = useStoreContext();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<StoreAssetKind | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [identity, setIdentity] = useState<StoreVisualIdentity | null>(null);
  const [domains, setDomains] = useState<StoreDomainRecord[]>([]);

  const [newHostname, setNewHostname] = useState('');
  const [newDomainType, setNewDomainType] = useState<StoreDomainType>('custom');
  const [domainBusy, setDomainBusy] = useState(false);

  const canManageDomains = hasPermission('store:domains:manage');

  const loadData = useCallback(async () => {
    if (authMode !== 'supabase' || !accessToken || !activeStore) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const [brandingData, domainsData] = await Promise.all([
        frontendBrandingService.getStoreBranding(accessToken, activeStore.id),
        frontendBrandingService.listStoreDomains(accessToken, activeStore.id),
      ]);
      setIdentity(brandingData);
      setDomains(domainsData);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível carregar a identidade visual do estabelecimento.'
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, activeStore, authMode]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (identity?.fontFamily) {
      ensureAllowedStoreFontLoaded(identity.fontFamily);
    }
  }, [identity?.fontFamily]);

  const handleFieldChange = <K extends keyof StoreVisualIdentity>(
    key: K,
    value: StoreVisualIdentity[K]
  ) => {
    setSuccessMessage(null);
    setIdentity((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleAppearanceChange = <K extends keyof StoreVisualIdentity['appearance']>(
    key: K,
    value: StoreVisualIdentity['appearance'][K]
  ) => {
    setSuccessMessage(null);
    setIdentity((prev) =>
      prev ? { ...prev, appearance: { ...prev.appearance, [key]: value } } : prev
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity || !accessToken || !activeStore) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    if (
      containsUnsafeHtmlOrJs(identity.commercialName) ||
      containsUnsafeHtmlOrJs(identity.appearance.tagline)
    ) {
      setErrorMessage('Conteúdo HTML ou JavaScript não é permitido nas configurações visuais.');
      return;
    }

    const colorFields = [
      identity.primaryColor,
      identity.secondaryColor,
      identity.accentColor,
      identity.backgroundColor,
      identity.textColor,
    ];
    if (colorFields.some((c) => !isValidHexColor(c))) {
      setErrorMessage('Todas as cores devem estar no formato hexadecimal #RRGGBB.');
      return;
    }

    setSaving(true);
    try {
      const updated = await frontendBrandingService.updateStoreBranding(
        accessToken,
        activeStore.id,
        {
          commercialName: identity.commercialName,
          logoUrl: identity.logoUrl,
          faviconUrl: identity.faviconUrl,
          primaryColor: identity.primaryColor,
          secondaryColor: identity.secondaryColor,
          accentColor: identity.accentColor,
          backgroundColor: identity.backgroundColor,
          textColor: identity.textColor,
          fontFamily: identity.fontFamily,
          appearance: identity.appearance,
        }
      );
      setIdentity(updated);
      setSuccessMessage('Identidade visual salva com sucesso no banco de dados.');
      await refreshStoreContext();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Erro ao salvar identidade visual.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAsset = async (kind: StoreAssetKind, file: File | null) => {
    if (!file || !accessToken || !activeStore) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const allowed = BRANDING_IMAGE_ALLOWED_MIMES[kind];
    if (file.type === 'image/svg+xml' || !allowed.includes(file.type)) {
      setErrorMessage(
        kind === 'logo'
          ? 'Formato não permitido para logo. Envie PNG, JPEG ou WebP (SVG bloqueado por segurança).'
          : 'Formato não permitido para favicon. Envie PNG, WebP ou ICO.'
      );
      return;
    }

    if (file.size > BRANDING_IMAGE_MAX_BYTES[kind]) {
      setErrorMessage(
        kind === 'logo'
          ? 'O arquivo da logo excede o limite de 2 MB.'
          : 'O arquivo do favicon excede o limite de 512 KB.'
      );
      return;
    }

    setUploadingKind(kind);
    try {
      const dataBase64 = await readFileAsBase64(file);
      const res = await frontendBrandingService.uploadStoreBrandingAsset(
        accessToken,
        activeStore.id,
        {
          kind,
          mimeType: file.type,
          fileName: file.name,
          dataBase64,
        }
      );
      setIdentity(res.identity);
      setSuccessMessage(
        kind === 'logo'
          ? 'Logo enviada ao Supabase Storage e aplicada ao estabelecimento.'
          : 'Favicon enviado ao Supabase Storage e aplicado ao estabelecimento.'
      );
      await refreshStoreContext();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Falha ao enviar imagem para o Supabase Storage.'
      );
    } finally {
      setUploadingKind(null);
    }
  };

  const handleRegisterDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeStore || !newHostname.trim()) return;

    setDomainBusy(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const created = await frontendBrandingService.registerStoreDomain(
        accessToken,
        activeStore.id,
        {
          hostname: newHostname.trim(),
          domainType: newDomainType,
        }
      );
      setDomains((prev) => [...prev, created]);
      setNewHostname('');
      setSuccessMessage(`Domínio "${created.hostname}" registrado com sucesso.`);
      await refreshStoreContext();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Não foi possível registrar o domínio.'
      );
    } finally {
      setDomainBusy(false);
    }
  };

  const handleVerifyDomain = async (domainId: string) => {
    if (!accessToken || !activeStore) return;
    setDomainBusy(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const verified = await frontendBrandingService.verifyStoreDomain(
        accessToken,
        activeStore.id,
        domainId
      );
      setDomains((prev) => prev.map((d) => (d.id === domainId ? verified : d)));
      setSuccessMessage(`Domínio "${verified.hostname}" verificado com sucesso via DNS TXT.`);
      await refreshStoreContext();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível verificar o registro TXT DNS deste domínio.'
      );
    } finally {
      setDomainBusy(false);
    }
  };

  const handleDeleteDomain = async (domainId: string) => {
    if (!accessToken || !activeStore) return;
    setDomainBusy(true);
    setErrorMessage(null);
    try {
      await frontendBrandingService.deleteStoreDomain(accessToken, activeStore.id, domainId);
      setDomains((prev) => prev.filter((d) => d.id !== domainId));
      setSuccessMessage('Domínio removido do estabelecimento.');
      await refreshStoreContext();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Não foi possível remover o domínio.'
      );
    } finally {
      setDomainBusy(false);
    }
  };

  if (authMode !== 'supabase' || !activeStore) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Card className="p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">
            Autenticação Multi-Tenant necessária
          </h2>
          <p className="text-sm text-gray-600">
            Entre com sua conta Supabase associada a um estabelecimento para personalizar a
            identidade visual e os domínios da loja.
          </p>
        </Card>
      </div>
    );
  }

  if (loading || !identity) {
    return (
      <div className="p-6 max-w-6xl mx-auto flex items-center justify-center min-h-[320px]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-gray-500">Carregando identidade visual da loja...</p>
        </div>
      </div>
    );
  }

  const publicSlugPath = `/loja/${identity.slug}`;
  const managedSubdomainSuggestion = `${identity.slug}.zapstore.app`;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        title="Identidade Visual e Domínios"
        description={`Personalize marca, cores, tipografia e endereços exclusivos de ${identity.commercialName}.`}
        icon={<Palette className="w-5 h-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="secondary"
              onClick={() => void loadData()}
              disabled={loading || saving}
              className="flex-1 sm:flex-none"
            >
              <RefreshCw className="w-4 h-4" />
              Recarregar
            </Button>
            <a
              href={publicSlugPath}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] sm:min-h-[40px] rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Abrir loja (/loja/{identity.slug})</span>
            </a>
          </div>
        }
      />

      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Coluna de edição */}
        <form onSubmit={handleSave} className="xl:col-span-7 space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Store className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-gray-900">Marca e Identificação</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Nome comercial
                </label>
                <Input
                  value={identity.commercialName}
                  onChange={(e) => handleFieldChange('commercialName', e.target.value)}
                  maxLength={140}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Subtítulo / Tagline (opcional)
                </label>
                <Input
                  value={identity.appearance.tagline}
                  onChange={(e) => handleAppearanceChange('tagline', e.target.value)}
                  placeholder="Ex.: Entrega rápida todos os dias"
                  maxLength={160}
                />
              </div>
            </div>

            {/* Uploads para Supabase Storage */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-gray-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    Logo da Loja
                  </span>
                  <span className="text-[11px] text-gray-400">PNG/JPG/WebP • máx 2 MB</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
                    {identity.logoUrl ? (
                      <img
                        src={identity.logoUrl}
                        alt="Logo atual"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Store className="w-6 h-6 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingKind === 'logo' ? 'Enviando...' : 'Enviar logo'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        disabled={uploadingKind !== null}
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          e.target.value = '';
                          void handleUploadAsset('logo', file);
                        }}
                      />
                    </label>
                    {identity.logoUrl && (
                      <button
                        type="button"
                        onClick={() => handleFieldChange('logoUrl', null)}
                        className="block text-[11px] font-semibold text-red-600 hover:text-red-700"
                      >
                        Remover logo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    Favicon (aba do navegador)
                  </span>
                  <span className="text-[11px] text-gray-400">PNG/WebP/ICO • máx 512 KB</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
                    {identity.faviconUrl ? (
                      <img
                        src={identity.faviconUrl}
                        alt="Favicon atual"
                        className="w-8 h-8 object-contain"
                      />
                    ) : (
                      <Globe className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingKind === 'favicon' ? 'Enviando...' : 'Enviar favicon'}
                      <input
                        type="file"
                        accept="image/png,image/webp,image/x-icon"
                        className="hidden"
                        disabled={uploadingKind !== null}
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          e.target.value = '';
                          void handleUploadAsset('favicon', file);
                        }}
                      />
                    </label>
                    {identity.faviconUrl && (
                      <button
                        type="button"
                        onClick={() => handleFieldChange('faviconUrl', null)}
                        className="block text-[11px] font-semibold text-red-600 hover:text-red-700"
                      >
                        Remover favicon
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Palette className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-gray-900">Paleta de Cores</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(
                [
                  ['primaryColor', 'Cor primária'],
                  ['secondaryColor', 'Cor secundária'],
                  ['accentColor', 'Cor de destaque'],
                  ['backgroundColor', 'Cor de fundo'],
                  ['textColor', 'Cor dos textos'],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <label className="block text-xs font-semibold text-gray-700">{label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={isValidHexColor(identity[field]) ? identity[field] : '#000000'}
                      onChange={(e) => handleFieldChange(field, e.target.value.toUpperCase())}
                      className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer p-0.5 bg-white shrink-0"
                    />
                    <Input
                      value={identity[field]}
                      onChange={(e) => handleFieldChange(field, e.target.value.toUpperCase())}
                      maxLength={7}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Type className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-gray-900">Tipografia e Aparência</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Fonte permitida
                </label>
                <Select
                  value={identity.fontFamily}
                  onChange={(e) =>
                    handleFieldChange('fontFamily', e.target.value as AllowedStoreFont)
                  }
                >
                  {ALLOWED_STORE_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Estilo do cabeçalho
                </label>
                <Select
                  value={identity.appearance.headerStyle}
                  onChange={(e) =>
                    handleAppearanceChange(
                      'headerStyle',
                      e.target.value as StoreVisualIdentity['appearance']['headerStyle']
                    )
                  }
                >
                  <option value="solid">Sólido (cor secundária)</option>
                  <option value="minimal">Minimalista (cor de fundo)</option>
                  <option value="banner">Destaque com barra</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Arredondamento dos cartões
                </label>
                <Select
                  value={identity.appearance.cardRadius}
                  onChange={(e) =>
                    handleAppearanceChange(
                      'cardRadius',
                      e.target.value as StoreVisualIdentity['appearance']['cardRadius']
                    )
                  }
                >
                  <option value="sm">Suave (sm)</option>
                  <option value="md">Médio (md)</option>
                  <option value="lg">Arredondado (lg)</option>
                  <option value="xl">Extra arredondado (xl)</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Formato dos botões
                </label>
                <Select
                  value={identity.appearance.buttonRadius}
                  onChange={(e) =>
                    handleAppearanceChange(
                      'buttonRadius',
                      e.target.value as StoreVisualIdentity['appearance']['buttonRadius']
                    )
                  }
                >
                  <option value="sm">Reto suave (sm)</option>
                  <option value="md">Médio (md)</option>
                  <option value="lg">Arredondado (lg)</option>
                  <option value="full">Totalmente arredondado</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Layout do catálogo
                </label>
                <Select
                  value={identity.appearance.layoutType}
                  onChange={(e) =>
                    handleAppearanceChange(
                      'layoutType',
                      e.target.value as StoreVisualIdentity['appearance']['layoutType']
                    )
                  }
                >
                  <option value="grid">Grade (Grid)</option>
                  <option value="list">Lista compacta</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={identity.appearance.showCategoryIcons}
                  onChange={(e) =>
                    handleAppearanceChange('showCategoryIcons', e.target.checked)
                  }
                  className="rounded border-gray-300"
                />
                Exibir ícones de categoria
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={identity.appearance.showStoreDescription}
                  onChange={(e) =>
                    handleAppearanceChange('showStoreDescription', e.target.checked)
                  }
                  className="rounded border-gray-300"
                />
                Exibir subtítulo/descrição no topo
              </label>
            </div>

            <div className="pt-3 border-t border-gray-100 flex justify-end">
              <Button type="submit" disabled={saving}>
                <Save className="w-4 h-4" />
                {saving ? 'Salvando...' : 'Salvar identidade visual'}
              </Button>
            </div>
          </Card>
        </form>

        {/* Coluna de Preview em tempo real + Domínios */}
        <div className="xl:col-span-5 space-y-6 min-w-0">
          <Card className="p-4 sm:p-5 space-y-4 xl:sticky xl:top-20">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-sm font-bold text-gray-900">Preview em Tempo Real</h2>
              <Badge tone="info">{identity.fontFamily}</Badge>
            </div>

            {/* Simulação de aba do navegador */}
            <div className="rounded-xl border border-gray-200 overflow-hidden shadow-sm">
              <div className="bg-gray-100 px-3 py-2 flex items-center gap-2 border-b border-gray-200">
                <div className="flex gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>
                <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-md text-[11px] text-gray-700 font-medium border border-gray-200 max-w-[200px] truncate">
                  {identity.faviconUrl ? (
                    <img src={identity.faviconUrl} alt="" className="w-3.5 h-3.5 object-contain" />
                  ) : (
                    <Store className="w-3 h-3 text-gray-400" />
                  )}
                  <span className="truncate">{identity.commercialName}</span>
                </div>
                <span className="text-[10px] font-mono text-gray-400 truncate flex-1 text-right">
                  /loja/{identity.slug}
                </span>
              </div>

              {/* Corpo do preview com estilos dinâmicos da loja */}
              <div
                style={{
                  backgroundColor: identity.backgroundColor,
                  color: identity.textColor,
                  fontFamily: `'${identity.fontFamily}', sans-serif`,
                }}
                className="p-4 space-y-4 transition-all"
              >
                <div
                  style={{
                    backgroundColor:
                      identity.appearance.headerStyle === 'minimal'
                        ? identity.backgroundColor
                        : identity.secondaryColor,
                    color:
                      identity.appearance.headerStyle === 'minimal'
                        ? identity.textColor
                        : '#FFFFFF',
                    borderBottom: `3px solid ${identity.primaryColor}`,
                  }}
                  className={`${CARD_RADIUS_CLASS[identity.appearance.cardRadius]} p-4 flex items-center gap-3`}
                >
                  {identity.logoUrl ? (
                    <img
                      src={identity.logoUrl}
                      alt="Preview Logo"
                      className="w-11 h-11 rounded-lg object-cover bg-white shrink-0"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: identity.primaryColor }}
                      className="w-11 h-11 rounded-lg flex items-center justify-center text-white shrink-0"
                    >
                      <Store className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm truncate">{identity.commercialName}</p>
                    {identity.appearance.showStoreDescription && (
                      <p className="text-xs opacity-80 truncate">
                        {identity.appearance.tagline || 'Catálogo digital personalizado'}
                      </p>
                    )}
                  </div>
                  <span
                    style={{ backgroundColor: identity.accentColor }}
                    className="px-2 py-0.5 rounded text-[10px] font-bold text-white shrink-0"
                  >
                    Aberto
                  </span>
                </div>

                {/* Card de produto simulado */}
                <div
                  className={`grid ${identity.appearance.layoutType === 'grid' ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}
                >
                  {[
                    { title: 'Produto Destaque', price: 'R$ 34,90' },
                    { title: 'Combo Especial', price: 'R$ 59,90' },
                  ].map((item) => (
                    <div
                      key={item.title}
                      style={{
                        borderColor: `${identity.secondaryColor}22`,
                      }}
                      className={`${CARD_RADIUS_CLASS[identity.appearance.cardRadius]} border p-3 space-y-2`}
                    >
                      <div
                        style={{ backgroundColor: `${identity.primaryColor}18` }}
                        className="h-14 rounded-lg flex items-center justify-center text-[11px] font-semibold"
                      >
                        <span style={{ color: identity.primaryColor }}>Foto do item</span>
                      </div>
                      <p className="font-bold text-xs truncate">{item.title}</p>
                      <div className="flex items-center justify-between gap-2">
                        <span style={{ color: identity.primaryColor }} className="font-bold text-xs">
                          {item.price}
                        </span>
                        <span
                          style={{ backgroundColor: identity.primaryColor }}
                          className={`${BUTTON_RADIUS_CLASS[identity.appearance.buttonRadius]} px-2.5 py-1 text-[10px] font-bold text-white`}
                        >
                          Adicionar
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Domínios da loja */}
            <div className="pt-3 border-t border-gray-100 space-y-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-gray-900">Endereços e Domínios</h3>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <p className="text-slate-500">Endereço ativo por slug:</p>
                <p className="font-mono font-semibold text-slate-900 break-all">
                  /loja/{identity.slug}
                </p>
                <p className="text-slate-500 pt-1">Subdomínio gerenciado sugerido:</p>
                <p className="font-mono text-slate-700 break-all">{managedSubdomainSuggestion}</p>
              </div>

              {domains.length > 0 && (
                <div className="space-y-2">
                  {domains.map((dom) => {
                    const badge = DOMAIN_STATUS_BADGE[dom.verification_status];
                    return (
                      <div
                        key={dom.id}
                        className="rounded-lg border border-gray-200 p-3 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-semibold text-gray-900 break-all">
                              {dom.hostname}
                            </span>
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                          </div>
                          <p className="text-[11px] text-gray-500">
                            Tipo: {dom.domain_type === 'subdomain' ? 'Subdomínio' : 'Domínio próprio'}
                          </p>
                          {dom.verification_status === 'pending' && dom.verification_token && (
                            <p className="text-[10px] font-mono bg-amber-50 text-amber-800 px-2 py-1 rounded break-all">
                              TXT DNS: {dom.verification_token}
                            </p>
                          )}
                        </div>
                        {canManageDomains && (
                          <div className="flex items-center gap-1 shrink-0">
                            {dom.domain_type === 'custom' &&
                              dom.verification_status !== 'verified' && (
                                <button
                                  type="button"
                                  disabled={domainBusy}
                                  onClick={() => void handleVerifyDomain(dom.id)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                                  title="Verificar registro TXT no DNS"
                                >
                                  Verificar DNS
                                </button>
                              )}
                            <button
                              type="button"
                              disabled={domainBusy}
                              onClick={() => void handleDeleteDomain(dom.id)}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                              title="Remover domínio"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {canManageDomains && (
                <form onSubmit={handleRegisterDomain} className="space-y-2 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <Select
                      value={newDomainType}
                      onChange={(e) => {
                        const next = e.target.value as StoreDomainType;
                        setNewDomainType(next);
                        if (next === 'subdomain' && !newHostname) {
                          setNewHostname(managedSubdomainSuggestion);
                        }
                      }}
                    >
                      <option value="custom">Domínio próprio</option>
                      <option value="subdomain">Subdomínio</option>
                    </Select>
                    <div className="sm:col-span-2">
                      <Input
                        value={newHostname}
                        onChange={(e) => setNewHostname(e.target.value)}
                        placeholder={
                          newDomainType === 'subdomain'
                            ? managedSubdomainSuggestion
                            : 'pedidos.minhaloja.com.br'
                        }
                        required
                      />
                    </div>
                  </div>
                  <Button type="submit" variant="secondary" disabled={domainBusy} className="w-full">
                    <Plus className="w-4 h-4" />
                    {domainBusy ? 'Registrando...' : 'Vincular domínio'}
                  </Button>
                </form>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

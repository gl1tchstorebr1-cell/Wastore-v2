import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Link2,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { StoreOnboardingInput, StoreOnboardingResult, TenantStatus } from '@shared';
import { Badge, Button, Card, PageHeader } from '../components/admin/AdminUI';
import { StoreOnboardingForm } from '../components/onboarding/StoreOnboardingForm';
import { useAuth } from '../src/contexts/AuthContext';
import {
  frontendOnboardingService,
  type PlatformOnboardingStoreItem,
} from '../src/services/onboarding/onboardingService';

const STATUS_BADGE_MAP: Record<
  TenantStatus,
  { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }
> = {
  pending_setup: { label: 'Configuração pendente', tone: 'warning' },
  trial: { label: 'Avaliação (Trial)', tone: 'info' },
  active: { label: 'Ativa', tone: 'success' },
  suspended: { label: 'Suspensa', tone: 'danger' },
  canceled: { label: 'Cancelada', tone: 'neutral' },
};

/**
 * MODELO 1 — CADASTRO MANUAL DE ESTABELECIMENTOS (exclusivo para platform_owner).
 * Permite ao proprietário da plataforma cadastrar uma loja para um cliente e gerar
 * link seguro de convite/ativação caso o cliente ainda não possua conta.
 */
export const AdminPlatformStores: React.FC = () => {
  const { accessToken, platformRole, refreshAccessContext } = useAuth();
  const [stores, setStores] = useState<PlatformOnboardingStoreItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [lastCreated, setLastCreated] = useState<StoreOnboardingResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadStores = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setLoadError(null);
    try {
      const list = await frontendOnboardingService.listPlatformStores(accessToken);
      setStores(list);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Não foi possível carregar estabelecimentos.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  const handleCreateManual = async (payload: StoreOnboardingInput) => {
    if (!accessToken) {
      throw new Error('Sessão Supabase Auth necessária para cadastro manual.');
    }
    const result = await frontendOnboardingService.createStoreManual(accessToken, {
      ...payload,
      generateInviteIfUnregistered: true,
    });
    setLastCreated(result);
    setShowForm(false);
    setCopiedLink(false);
    await Promise.all([loadStores(), refreshAccessContext()]);
  };

  const fullActivationUrl = lastCreated?.invitation
    ? `${window.location.origin}${lastCreated.invitation.activationPath}`
    : null;

  const handleCopyInvite = async () => {
    if (!fullActivationUrl) return;
    try {
      await navigator.clipboard.writeText(fullActivationUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // fallback silencioso
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Estabelecimentos da Plataforma"
        description="Modelo 1 (Cadastro Manual) — Cadastre lojas para clientes com convite seguro de ativação."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => void loadStores()}
              disabled={loading}
              className="inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            {platformRole === 'platform_owner' && (
              <Button
                onClick={() => {
                  setShowForm((v) => !v);
                  setLastCreated(null);
                }}
                className="inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {showForm ? 'Fechar formulário' : 'Cadastrar loja manual'}
              </Button>
            )}
          </div>
        }
      />

      {lastCreated && (
        <Card className="p-5 border-emerald-200 bg-emerald-50/50 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-900">
                Loja {lastCreated.store.name} (/{lastCreated.store.slug}) criada com sucesso!
              </p>
              <p className="text-xs text-gray-600">{lastCreated.planNotice}</p>
              {lastCreated.ownerLinked ? (
                <p className="text-xs font-semibold text-emerald-700">
                  Proprietário já possuía conta e foi vinculado automaticamente como store_owner.
                </p>
              ) : (
                lastCreated.invitation &&
                fullActivationUrl && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-white p-3.5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                      <Link2 className="w-4 h-4 shrink-0" />
                      <span>
                        Convite seguro de ativação (uso único — válido até{' '}
                        {new Date(lastCreated.invitation.expiresAt).toLocaleDateString('pt-BR')}):
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500">
                      Envie este link exclusivamente para{' '}
                      <strong>{lastCreated.invitation.invitedEmail}</strong>. O token é exibido uma
                      única vez; no banco fica salvo somente o hash SHA-256.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        readOnly
                        value={fullActivationUrl}
                        className="flex-1 text-xs font-mono bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-700"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => void handleCopyInvite()}
                        className="inline-flex items-center gap-1.5 shrink-0"
                      >
                        {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        {copiedLink ? 'Copiado' : 'Copiar link'}
                      </Button>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </Card>
      )}

      {showForm && platformRole === 'platform_owner' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <ShieldCheck className="w-5 h-5 text-blue-700" />
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Novo estabelecimento (Cadastro Manual)
              </h2>
              <p className="text-xs text-gray-500">
                Operação transacional no servidor: cria loja, configurações iniciais e associa o
                proprietário (ou emite convite seguro de ativação).
              </p>
            </div>
          </div>
          <StoreOnboardingForm
            mode="manual"
            submitLabel="Criar loja e vincular/convidar proprietário"
            onSubmit={handleCreateManual}
          />
        </Card>
      )}

      {loadError && (
        <Card className="p-4 border-red-200 bg-red-50 text-xs text-red-700">{loadError}</Card>
      )}

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-gray-500" />
            <h2 className="text-sm font-bold text-gray-900">
              Lojas cadastradas ({stores.length})
            </h2>
          </div>
        </div>

        {stores.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            {loading
              ? 'Carregando estabelecimentos...'
              : 'Nenhum estabelecimento cadastrado ainda.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Estabelecimento</th>
                  <th className="py-3 px-4">Responsável / Contato</th>
                  <th className="py-3 px-4">Origem</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Plano / Recursos pagos</th>
                  <th className="py-3 px-4">Ativação do dono</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {stores.map(({ store, latestInvitation }) => {
                  const statusMeta = STATUS_BADGE_MAP[store.status] || STATUS_BADGE_MAP.pending_setup;
                  return (
                    <tr key={store.id} className="hover:bg-gray-50/60">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-gray-900">{store.name}</p>
                        <p className="text-[11px] text-gray-500 font-mono">/{store.slug}</p>
                        {store.commercial_name && store.commercial_name !== store.name && (
                          <p className="text-[11px] text-gray-400 truncate max-w-[220px]">
                            {store.commercial_name}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-gray-800">
                          {store.responsible_name || '—'}
                        </p>
                        <p className="text-[11px] text-gray-500">{store.contact_email || '—'}</p>
                        {store.contact_phone && (
                          <p className="text-[11px] text-gray-400">{store.contact_phone}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={store.onboarding_source === 'manual' ? 'info' : 'neutral'}>
                          {store.onboarding_source === 'manual' ? 'Manual' : 'Automático'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold uppercase text-gray-800">
                          {store.selected_plan_code || 'starter'}
                        </p>
                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-500">
                          <Lock className="w-3 h-3" />
                          {store.paid_features_enabled ? 'Pago ativo' : 'Pago bloqueado'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {store.owner_activation_status === 'active' ? (
                          <Badge tone="success">Proprietário ativo</Badge>
                        ) : (
                          <div className="space-y-0.5">
                            <Badge tone="warning">Convite pendente</Badge>
                            {latestInvitation && (
                              <p className="text-[10px] text-gray-400">
                                Expira em{' '}
                                {new Date(latestInvitation.expiresAt).toLocaleDateString('pt-BR')}
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

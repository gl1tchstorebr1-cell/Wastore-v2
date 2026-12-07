import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type {
  StoreOnboardingResult,
  SuperAdminStoreListItem,
  SuperAdminStoreStatusAction,
} from '@shared';
import { STORE_SEGMENTS, STORE_SEGMENT_LABELS } from '@validation';
import { useAuth } from '../../src/contexts/AuthContext';
import { frontendSuperAdminService } from '../../src/services/superAdmin/superAdminService';
import { Badge, Button, Card, Input, PageHeader, Select } from '../../components/admin/AdminUI';
import { ResponsiveModal } from '../../components/ui/ResponsiveModal';
import { StoreOnboardingForm } from '../../components/onboarding/StoreOnboardingForm';
import {
  PLAN_ACTIVATION_META,
  PLAN_CODE_LABELS,
  STORE_STATUS_META,
  formatDateBr,
} from '../../components/super-admin/superAdminHelpers';

export const SuperAdminStores: React.FC = () => {
  const { accessToken } = useAuth();
  const [stores, setStores] = useState<SuperAdminStoreListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createdResult, setCreatedResult] = useState<StoreOnboardingResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [busyStoreId, setBusyStoreId] = useState<string | null>(null);

  const loadStores = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await frontendSuperAdminService.listStores(accessToken, {
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        plan: planFilter || undefined,
        segment: segmentFilter || undefined,
      });
      setStores(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível listar os estabelecimentos.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, search, statusFilter, planFilter, segmentFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadStores();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [loadStores]);

  const handleStatusAction = async (
    store: SuperAdminStoreListItem,
    action: SuperAdminStoreStatusAction
  ) => {
    if (!accessToken) return;
    setBusyStoreId(store.id);
    setError(null);
    setFeedback(null);
    try {
      const updated = await frontendSuperAdminService.changeStoreStatus(
        accessToken,
        store.id,
        action
      );
      setStores((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback(
        `Status da loja "${updated.name}" atualizado para ${STORE_STATUS_META[updated.status].label}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao atualizar status do estabelecimento.');
    } finally {
      setBusyStoreId(null);
    }
  };

  const getActivationUrl = (path: string) => {
    if (typeof window === 'undefined') return path;
    const normalized = path.startsWith('/') ? path : `/${path}`;
    return `${window.location.origin}${normalized}`;
  };

  const handleCopyInvite = async (path: string) => {
    try {
      await navigator.clipboard.writeText(getActivationUrl(path));
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard indisponível em contextos sem permissão
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estabelecimentos"
        description="Pesquise, filtre, cadastre manualmente e controle o ciclo de vida das lojas da plataforma."
        icon={<Building2 className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void loadStores()} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            <Button size="sm" onClick={() => setShowCreateForm((v) => !v)}>
              {showCreateForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {showCreateForm ? 'Fechar formulário' : 'Nova loja (manual)'}
            </Button>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      {createdResult && (
        <Card className="p-5 border-emerald-200 bg-emerald-50/50 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-emerald-900">
                Estabelecimento "{createdResult.store.name}" cadastrado com sucesso!
              </h3>
              <p className="text-xs text-emerald-800 mt-1">{createdResult.planNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setCreatedResult(null)}
              className="text-emerald-700 hover:text-emerald-900 p-1"
              aria-label="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {createdResult.invitation && (
            <div className="rounded-xl bg-white border border-emerald-200 p-3.5 space-y-2">
              <p className="text-xs font-semibold text-gray-800">
                Link seguro de ativação para {createdResult.invitation.invitedEmail}:
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <code className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 break-all text-gray-700">
                  {getActivationUrl(createdResult.invitation.activationPath)}
                </code>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void handleCopyInvite(createdResult.invitation!.activationPath)}
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedLink ? 'Copiado!' : 'Copiar link'}
                </Button>
              </div>
              <p className="text-[11px] text-gray-500">
                Envie este link ao proprietário. O token é de uso único e expira em{' '}
                {formatDateBr(createdResult.invitation.expiresAt)}.
              </p>
            </div>
          )}
        </Card>
      )}

      <ResponsiveModal
        open={showCreateForm}
        onClose={() => setShowCreateForm(false)}
        title="Cadastro Manual de Estabelecimento"
        description="Cria a loja, configurações iniciais, vínculo do proprietário (ou convite seguro) e registra a ação na auditoria."
        size="xl"
        fullScreenOnMobile
      >
        <StoreOnboardingForm
          mode="manual"
          submitLabel="Cadastrar estabelecimento"
          onSubmit={async (payload) => {
            if (!accessToken) throw new Error('Sessão expirada.');
            const result = await frontendSuperAdminService.createStoreManual(accessToken, payload);
            setCreatedResult(result);
            setShowCreateForm(false);
            await loadStores();
          }}
        />
      </ResponsiveModal>

      {/* Barra de pesquisa e filtros */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, slug, responsável, e-mail ou documento..."
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filtrar por status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Todos os status</option>
            <option value="active">Ativa</option>
            <option value="trial">Trial</option>
            <option value="pending_setup">Setup pendente</option>
            <option value="suspended">Suspensa</option>
            <option value="canceled">Cancelada</option>
          </Select>

          <Select
            aria-label="Filtrar por plano"
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
          >
            <option value="">Todos os planos</option>
            <option value="free">Gratuito</option>
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
          </Select>

          <Select
            aria-label="Filtrar por segmento"
            value={segmentFilter}
            onChange={(e) => setSegmentFilter(e.target.value)}
          >
            <option value="">Todos os segmentos</option>
            {STORE_SEGMENTS.map((seg) => (
              <option key={seg} value={seg}>
                {STORE_SEGMENT_LABELS[seg]}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* MOBILE (< md): Cards responsivos de estabelecimentos */}
      <div className="md:hidden space-y-3">
        {stores.map((store) => {
          const statusMeta = STORE_STATUS_META[store.status];
          const planMeta = PLAN_ACTIVATION_META[store.plan_activation_status];
          const isBusy = busyStoreId === store.id;

          return (
            <Card key={store.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/super-admin/stores/${store.id}`}
                    className="font-bold text-sm text-gray-900 hover:text-blue-700 block truncate"
                  >
                    {store.name}
                  </Link>
                  <p className="text-xs text-gray-500 truncate mt-0.5">
                    <span className="font-mono">/{store.slug}</span> ·{' '}
                    {STORE_SEGMENT_LABELS[store.segment] || store.segment}
                  </p>
                </div>
                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <Badge tone={planMeta.tone}>
                  {PLAN_CODE_LABELS[store.selected_plan_code]} · {planMeta.label}
                </Badge>
                <span className="text-gray-500">
                  {store.members_count} membro(s) · {store.domains_count} domínio(s)
                </span>
              </div>

              <p className="text-xs text-gray-500 truncate">
                {store.responsible_name || 'Sem responsável'} ·{' '}
                {store.contact_email || store.owner_email || '—'}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-gray-100">
                <Link to={`/super-admin/stores/${store.id}`} className="flex-1">
                  <Button variant="secondary" size="sm" className="w-full">
                    Detalhes
                  </Button>
                </Link>
                {(store.status === 'pending_setup' || store.status === 'trial') && (
                  <Button
                    size="sm"
                    disabled={isBusy}
                    onClick={() => void handleStatusAction(store, 'activate')}
                    className="flex-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Ativar
                  </Button>
                )}
                {store.status === 'active' && (
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => void handleStatusAction(store, 'suspend')}
                    className="flex-1"
                  >
                    <Ban className="w-3.5 h-3.5" /> Suspender
                  </Button>
                )}
                {(store.status === 'suspended' || store.status === 'canceled') && (
                  <Button
                    size="sm"
                    disabled={isBusy}
                    onClick={() => void handleStatusAction(store, 'reactivate')}
                    className="flex-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reativar
                  </Button>
                )}
                {(store.status === 'active' || store.status === 'trial') && (
                  <Link
                    to={`/loja/${store.slug}`}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-gray-200 text-gray-500 hover:text-blue-700 hover:bg-blue-50 transition-colors shrink-0"
                    title="Abrir vitrine pública"
                    aria-label="Abrir vitrine pública"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </Card>
          );
        })}

        {!loading && stores.length === 0 && (
          <Card className="py-10 px-4 text-center text-sm text-gray-400">
            Nenhum estabelecimento encontrado com os filtros aplicados.
          </Card>
        )}
      </div>

      {/* TABLET & DESKTOP (md+): Tabela responsiva de estabelecimentos */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <th className="py-3 px-4">Estabelecimento</th>
                <th className="py-3 px-3">Responsável</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Plano</th>
                <th className="py-3 px-3 text-center">Equipe / Domínios</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stores.map((store) => {
                const statusMeta = STORE_STATUS_META[store.status];
                const planMeta = PLAN_ACTIVATION_META[store.plan_activation_status];
                const isBusy = busyStoreId === store.id;

                return (
                  <tr key={store.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/super-admin/stores/${store.id}`}
                        className="font-semibold text-gray-900 hover:text-blue-700 block"
                      >
                        {store.name}
                      </Link>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                        <span className="font-mono">/{store.slug}</span>
                        <span>·</span>
                        <span>{STORE_SEGMENT_LABELS[store.segment] || store.segment}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <p className="text-xs font-medium text-gray-800">
                        {store.responsible_name || '—'}
                      </p>
                      <p className="text-xs text-gray-500 truncate max-w-[200px]">
                        {store.contact_email || store.owner_email || '—'}
                      </p>
                    </td>

                    <td className="py-3.5 px-3">
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      <p className="text-[11px] text-gray-400 mt-1">
                        Criada em {formatDateBr(store.created_at)}
                      </p>
                    </td>

                    <td className="py-3.5 px-3">
                      <p className="text-xs font-semibold text-gray-800">
                        {PLAN_CODE_LABELS[store.selected_plan_code]}
                      </p>
                      <Badge tone={planMeta.tone} className="mt-1">
                        {planMeta.label}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-3 text-center text-xs text-gray-600">
                      <span className="font-semibold text-gray-900">{store.members_count}</span>{' '}
                      membro(s)
                      <br />
                      <span className="text-gray-500">{store.domains_count} domínio(s)</span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                        <Link to={`/super-admin/stores/${store.id}`}>
                          <Button variant="secondary" size="sm">
                            Detalhes
                          </Button>
                        </Link>

                        {(store.status === 'pending_setup' || store.status === 'trial') && (
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleStatusAction(store, 'activate')}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Ativar
                          </Button>
                        )}

                        {store.status === 'active' && (
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleStatusAction(store, 'suspend')}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Suspender
                          </Button>
                        )}

                        {(store.status === 'suspended' || store.status === 'canceled') && (
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleStatusAction(store, 'reactivate')}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reativar
                          </Button>
                        )}

                        {(store.status === 'active' || store.status === 'trial') && (
                          <Link
                            to={`/loja/${store.slug}`}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-gray-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                            title="Abrir vitrine pública"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && stores.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-gray-400">
                    Nenhum estabelecimento encontrado com os filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

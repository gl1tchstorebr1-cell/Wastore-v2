import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Info,
  RefreshCw,
  Save,
} from 'lucide-react';
import type {
  PlanActivationStatus,
  PlanCode,
  SuperAdminPlansOverview,
  SuperAdminStoreListItem,
} from '@shared';
import { useAuth } from '../../src/contexts/AuthContext';
import { frontendSuperAdminService } from '../../src/services/superAdmin/superAdminService';
import { Badge, Button, Card, PageHeader, Select } from '../../components/admin/AdminUI';
import {
  BILLING_MODE_LABELS,
  PLAN_ACTIVATION_META,
  STORE_STATUS_META,
  formatCurrencyCents,
} from '../../components/super-admin/superAdminHelpers';

interface RowDraft {
  selectedPlanCode: PlanCode;
  planActivationStatus: PlanActivationStatus;
}

export const SuperAdminPlans: React.FC = () => {
  const { accessToken } = useAuth();
  const [overview, setOverview] = useState<SuperAdminPlansOverview | null>(null);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await frontendSuperAdminService.getPlansOverview(accessToken);
      setOverview(data);
      const nextDrafts: Record<string, RowDraft> = {};
      for (const store of data.stores) {
        nextDrafts[store.id] = {
          selectedPlanCode: store.selected_plan_code,
          planActivationStatus: store.plan_activation_status,
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar os planos.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const handleSaveRow = async (store: SuperAdminStoreListItem) => {
    if (!accessToken) return;
    const draft = drafts[store.id];
    if (!draft) return;

    setSavingId(store.id);
    setError(null);
    setFeedback(null);
    try {
      await frontendSuperAdminService.updateStore(accessToken, store.id, {
        selectedPlanCode: draft.selectedPlanCode,
        planActivationStatus: draft.planActivationStatus,
        paidFeaturesEnabled: draft.planActivationStatus === 'active_paid',
      });
      await loadPlans();
      setFeedback(`Plano e status comercial de "${store.name}" atualizados.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao atualizar plano do estabelecimento.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Planos e Status Comercial"
        description="Visualize o catálogo de planos e gerencie manualmente a liberação comercial de cada estabelecimento."
        icon={<CreditCard className="w-5 h-5" />}
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadPlans()} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        }
      />

      {overview && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-700" />
          <div>
            <p className="font-semibold">
              Modo de cobrança atual: {BILLING_MODE_LABELS[overview.billingMode]}
            </p>
            <p className="text-blue-800 mt-0.5">
              Enquanto a cobrança recorrente automática não estiver integrada, você controla aqui a
              confirmação de pagamento de cada loja. Recursos pagos só são liberados quando o status
              estiver em <strong>Pago ativo</strong>.
            </p>
          </div>
        </div>
      )}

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

      {/* Cards de catálogo + distribuição */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(overview?.plans ?? []).map((plan) => {
          const stats = overview?.breakdown.find((b) => b.planCode === plan.code);
          return (
            <Card key={plan.code} className="p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-gray-900">{plan.name}</h3>
                  <Badge tone={plan.isPaid ? 'info' : 'neutral'}>
                    {formatCurrencyCents(plan.monthlyPriceCents)}
                  </Badge>
                </div>
                <p className="text-xs text-gray-500 mt-1.5">{plan.description}</p>
              </div>

              <div className="pt-3 border-t border-gray-100 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-gray-400 block">Total</span>
                  <strong className="text-gray-900 text-base">{stats?.totalStores ?? 0}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block">Pagos ativos</span>
                  <strong className="text-emerald-700 text-base">
                    {stats?.activePaidStores ?? 0}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-400 block">Trial</span>
                  <span className="font-semibold text-blue-700">{stats?.trialStores ?? 0}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Pendente</span>
                  <span className="font-semibold text-amber-700">
                    {stats?.pendingPaymentStores ?? 0}
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Gestão manual por estabelecimento */}
      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-bold text-gray-900">Status de Plano por Estabelecimento</h2>
          <p className="text-xs text-gray-500">
            Altere o plano ou confirme o pagamento manual de cada loja com registro automático em auditoria.
          </p>
        </div>

        {/* MOBILE & TABLET (< lg): Cards */}
        <div className="lg:hidden divide-y divide-gray-100">
          {(overview?.stores ?? []).map((store) => {
            const draft = drafts[store.id] ?? {
              selectedPlanCode: store.selected_plan_code,
              planActivationStatus: store.plan_activation_status,
            };
            const isDirty =
              draft.selectedPlanCode !== store.selected_plan_code ||
              draft.planActivationStatus !== store.plan_activation_status;
            const statusMeta = STORE_STATUS_META[store.status];
            const currentPlanMeta = PLAN_ACTIVATION_META[store.plan_activation_status];

            return (
              <div key={store.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/super-admin/stores/${store.id}`}
                      className="font-semibold text-sm text-gray-900 hover:text-blue-700 block truncate"
                    >
                      {store.name}
                    </Link>
                    <span className="text-xs font-mono text-gray-400">/{store.slug}</span>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    <Badge tone={store.paid_features_enabled ? 'success' : currentPlanMeta.tone}>
                      {store.paid_features_enabled ? 'Pagos ON' : 'Bloqueados'}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Select
                    aria-label={`Plano de ${store.name}`}
                    value={draft.selectedPlanCode}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [store.id]: {
                          ...draft,
                          selectedPlanCode: e.target.value as PlanCode,
                        },
                      }))
                    }
                  >
                    <option value="free">Gratuito</option>
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                    <option value="enterprise">Enterprise</option>
                  </Select>

                  <Select
                    aria-label={`Status comercial de ${store.name}`}
                    value={draft.planActivationStatus}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [store.id]: {
                          ...draft,
                          planActivationStatus: e.target.value as PlanActivationStatus,
                        },
                      }))
                    }
                  >
                    <option value="free">Gratuito</option>
                    <option value="trial_limited">Trial limitado</option>
                    <option value="pending_payment">Aguardando pagamento</option>
                    <option value="active_paid">Pago ativo</option>
                  </Select>
                </div>

                <Button
                  size="sm"
                  variant={isDirty ? 'primary' : 'secondary'}
                  disabled={!isDirty || savingId === store.id}
                  onClick={() => void handleSaveRow(store)}
                  className="w-full sm:w-auto"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingId === store.id ? 'Salvando...' : 'Salvar alterações'}
                </Button>
              </div>
            );
          })}
          {!loading && (overview?.stores.length ?? 0) === 0 && (
            <p className="py-8 text-center text-xs text-gray-400">Nenhum estabelecimento cadastrado.</p>
          )}
        </div>

        {/* DESKTOP (lg+): Tabela */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <th className="py-3 px-4">Loja</th>
                <th className="py-3 px-3">Status da Loja</th>
                <th className="py-3 px-3">Plano</th>
                <th className="py-3 px-3">Status Comercial</th>
                <th className="py-3 px-3 text-center">Recursos Pagos</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(overview?.stores ?? []).map((store) => {
                const draft = drafts[store.id] ?? {
                  selectedPlanCode: store.selected_plan_code,
                  planActivationStatus: store.plan_activation_status,
                };
                const isDirty =
                  draft.selectedPlanCode !== store.selected_plan_code ||
                  draft.planActivationStatus !== store.plan_activation_status;
                const statusMeta = STORE_STATUS_META[store.status];
                const currentPlanMeta = PLAN_ACTIVATION_META[store.plan_activation_status];

                return (
                  <tr key={store.id} className="hover:bg-gray-50/60">
                    <td className="py-3 px-4">
                      <Link
                        to={`/super-admin/stores/${store.id}`}
                        className="font-semibold text-gray-900 hover:text-blue-700 block"
                      >
                        {store.name}
                      </Link>
                      <span className="text-xs font-mono text-gray-400">/{store.slug}</span>
                    </td>

                    <td className="py-3 px-3">
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </td>

                    <td className="py-3 px-3">
                      <Select
                        aria-label={`Plano de ${store.name}`}
                        value={draft.selectedPlanCode}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [store.id]: {
                              ...draft,
                              selectedPlanCode: e.target.value as PlanCode,
                            },
                          }))
                        }
                        className="py-1.5 text-xs min-w-[125px]"
                      >
                        <option value="free">Gratuito</option>
                        <option value="starter">Starter</option>
                        <option value="pro">Pro</option>
                        <option value="enterprise">Enterprise</option>
                      </Select>
                    </td>

                    <td className="py-3 px-3">
                      <Select
                        aria-label={`Status comercial de ${store.name}`}
                        value={draft.planActivationStatus}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [store.id]: {
                              ...draft,
                              planActivationStatus: e.target.value as PlanActivationStatus,
                            },
                          }))
                        }
                        className="py-1.5 text-xs min-w-[175px]"
                      >
                        <option value="free">Gratuito</option>
                        <option value="trial_limited">Trial limitado</option>
                        <option value="pending_payment">Aguardando pagamento</option>
                        <option value="active_paid">Pago ativo</option>
                      </Select>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <Badge tone={store.paid_features_enabled ? 'success' : currentPlanMeta.tone}>
                        {store.paid_features_enabled ? 'Liberados' : 'Bloqueados'}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Button
                        size="sm"
                        variant={isDirty ? 'primary' : 'secondary'}
                        disabled={!isDirty || savingId === store.id}
                        onClick={() => void handleSaveRow(store)}
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingId === store.id ? 'Salvando...' : 'Salvar'}
                      </Button>
                    </td>
                  </tr>
                );
              })}

              {!loading && (overview?.stores.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-gray-400">
                    Nenhum estabelecimento cadastrado.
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

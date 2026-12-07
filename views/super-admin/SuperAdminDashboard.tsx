import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  History,
  LayoutDashboard,
  RefreshCw,
  Users,
} from 'lucide-react';
import type { SuperAdminDashboardSummary } from '@shared';
import { useAuth } from '../../src/contexts/AuthContext';
import { frontendSuperAdminService } from '../../src/services/superAdmin/superAdminService';
import { Badge, Button, Card, PageHeader } from '../../components/admin/AdminUI';
import {
  AUDIT_ACTION_LABELS,
  PLAN_ACTIVATION_META,
  PLAN_CODE_LABELS,
  STORE_STATUS_META,
  formatCurrencyCents,
  formatDateTimeBr,
} from '../../components/super-admin/superAdminHelpers';

export const SuperAdminDashboard: React.FC = () => {
  const { accessToken } = useAuth();
  const [summary, setSummary] = useState<SuperAdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await frontendSuperAdminService.getDashboard(accessToken);
      setSummary(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível carregar o dashboard da plataforma.'
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const metrics = summary?.metrics;
  const pendingOrTrialCount = (metrics?.trialStores ?? 0) + (metrics?.pendingSetupStores ?? 0);
  const blockedCount = (metrics?.suspendedStores ?? 0) + (metrics?.canceledStores ?? 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visão Geral da Plataforma"
        description="Métricas consolidadas em tempo real diretamente do PostgreSQL multi-tenant."
        icon={<LayoutDashboard className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void loadDashboard()} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            <Link to="/super-admin/stores">
              <Button size="sm">
                <Building2 className="w-3.5 h-3.5" />
                Gerenciar lojas
              </Button>
            </Link>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* KPIs principais */}
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total de Lojas
            </span>
            <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
          </div>
          <p className="zs-kpi-value text-gray-900 mt-2">
            {loading ? '—' : (metrics?.totalStores ?? 0)}
          </p>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-1">
            {metrics?.activeMemberships ?? 0} vínculo(s) ativo(s)
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500">
              Lojas Ativas
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="zs-kpi-value text-emerald-700 mt-2">
            {loading ? '—' : (metrics?.activeStores ?? 0)}
          </p>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-1">Operação liberada</p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500">
              Pendentes e Trial
            </span>
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <p className="zs-kpi-value text-amber-700 mt-2">
            {loading ? '—' : pendingOrTrialCount}
          </p>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-1">
            {metrics?.trialStores ?? 0} trial · {metrics?.pendingSetupStores ?? 0} setup
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500">
              Suspensas / Canc.
            </span>
            <Ban className="w-4 h-4 text-red-600 shrink-0" />
          </div>
          <p className="zs-kpi-value text-red-600 mt-2">
            {loading ? '—' : blockedCount}
          </p>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-1">
            {metrics?.suspendedStores ?? 0} susp. · {metrics?.canceledStores ?? 0} canc.
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500">
              Usuários
            </span>
            <Users className="w-4 h-4 text-indigo-600 shrink-0" />
          </div>
          <p className="zs-kpi-value text-gray-900 mt-2">
            {loading ? '—' : (metrics?.totalUsers ?? 0)}
          </p>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-1">Contas Supabase Auth</p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500">
              Domínios
            </span>
            <Globe className="w-4 h-4 text-sky-600 shrink-0" />
          </div>
          <p className="zs-kpi-value text-gray-900 mt-2">
            {loading ? '—' : (metrics?.verifiedDomains ?? 0)}
          </p>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-1">Verificados ativos</p>
        </Card>
      </div>

      {/* Distribuição por plano */}
      <Card className="p-4 sm:p-6">
        <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-gray-900">Distribuição por Plano</h2>
            <p className="text-xs text-gray-500">
              Contagem real de estabelecimentos por plano e status de ativação.
            </p>
          </div>
          <Link
            to="/super-admin/plans"
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 shrink-0"
          >
            Abrir gestão de planos
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* MOBILE (< md): Cards por plano */}
        <div className="md:hidden grid grid-cols-1 xs:grid-cols-2 gap-2.5">
          {(summary?.planBreakdown ?? []).map((row) => (
            <div key={row.planCode} className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-gray-900">{row.planName}</span>
                <span className="text-xs text-gray-500 font-medium">{formatCurrencyCents(row.monthlyPriceCents)}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <div>
                  <span className="text-gray-400 block text-[11px]">Total</span>
                  <strong className="text-gray-900 tabular-nums">{row.totalStores}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px]">Pagos ativos</span>
                  <strong className="text-emerald-700 tabular-nums">{row.activePaidStores}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px]">Trial</span>
                  <span className="font-semibold text-blue-700 tabular-nums">{row.trialStores}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px]">Pendente</span>
                  <span className="font-semibold text-amber-700 tabular-nums">{row.pendingPaymentStores}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* TABLET & DESKTOP (md+): Tabela */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs font-semibold uppercase tracking-wider text-gray-400">
                <th className="py-2.5 pr-4">Plano</th>
                <th className="py-2.5 px-3">Valor ref.</th>
                <th className="py-2.5 px-3 text-right">Total</th>
                <th className="py-2.5 px-3 text-right">Pagos ativos</th>
                <th className="py-2.5 px-3 text-right">Trial</th>
                <th className="py-2.5 px-3 text-right">Pagto. pendente</th>
                <th className="py-2.5 pl-3 text-right">Gratuito</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(summary?.planBreakdown ?? []).map((row) => (
                <tr key={row.planCode} className="hover:bg-gray-50/70">
                  <td className="py-3 pr-4 font-semibold text-gray-900">{row.planName}</td>
                  <td className="py-3 px-3 text-gray-600">{formatCurrencyCents(row.monthlyPriceCents)}</td>
                  <td className="py-3 px-3 text-right font-bold text-gray-900 tabular-nums">{row.totalStores}</td>
                  <td className="py-3 px-3 text-right text-emerald-700 font-semibold tabular-nums">
                    {row.activePaidStores}
                  </td>
                  <td className="py-3 px-3 text-right text-blue-700 tabular-nums">{row.trialStores}</td>
                  <td className="py-3 px-3 text-right text-amber-700 tabular-nums">{row.pendingPaymentStores}</td>
                  <td className="py-3 pl-3 text-right text-gray-500 tabular-nums">{row.freeStores}</td>
                </tr>
              ))}
              {!loading && (summary?.planBreakdown?.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-xs text-gray-400">
                    Nenhum plano encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Lojas recentes + Auditoria recente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-gray-900">Estabelecimentos Recentes</h2>
              <p className="text-xs text-gray-500">Últimas lojas registradas na plataforma.</p>
            </div>
            <Link
              to="/super-admin/stores"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
            >
              Ver todas
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-gray-100">
            {(summary?.recentStores ?? []).map((store) => {
              const statusMeta = STORE_STATUS_META[store.status];
              const planMeta = PLAN_ACTIVATION_META[store.plan_activation_status];
              return (
                <div key={store.id} className="py-3 flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/super-admin/stores/${store.id}`}
                      className="text-sm font-semibold text-gray-900 hover:text-blue-700 truncate block"
                    >
                      {store.name}
                    </Link>
                    <p className="text-xs text-gray-500 truncate">
                      <span className="font-mono">/{store.slug}</span> ·{' '}
                      {PLAN_CODE_LABELS[store.selected_plan_code]}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    <Badge tone={planMeta.tone}>{planMeta.label}</Badge>
                  </div>
                </div>
              );
            })}
            {!loading && (summary?.recentStores?.length ?? 0) === 0 && (
              <p className="py-6 text-center text-xs text-gray-400">
                Nenhum estabelecimento cadastrado ainda.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-gray-500" />
              <div>
                <h2 className="text-base font-bold text-gray-900">Ações Administrativas Recentes</h2>
                <p className="text-xs text-gray-500">Registro imutável de auditoria global.</p>
              </div>
            </div>
            <Link
              to="/super-admin/audit-logs"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
            >
              Ver histórico
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-gray-100">
            {(summary?.recentAuditLogs ?? []).map((log) => (
              <div key={log.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-900">
                    {AUDIT_ACTION_LABELS[log.action] || log.action}
                  </span>
                  <span className="text-[11px] text-gray-400 shrink-0">
                    {formatDateTimeBr(log.created_at)}
                  </span>
                </div>
                <p className="text-xs text-gray-600 truncate">
                  {log.target_label || log.target_id || 'Plataforma'} · por{' '}
                  <span className="font-medium">{log.actor_email || log.actor_user_id}</span>
                </p>
              </div>
            ))}
            {!loading && (summary?.recentAuditLogs?.length ?? 0) === 0 && (
              <p className="py-6 text-center text-xs text-gray-400">
                Nenhuma ação administrativa registrada ainda.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

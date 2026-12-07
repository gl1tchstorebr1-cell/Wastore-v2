import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, History, RefreshCw, Search } from 'lucide-react';
import type { PlatformAuditLogRecord } from '@shared';
import { useAuth } from '../../src/contexts/AuthContext';
import { frontendSuperAdminService } from '../../src/services/superAdmin/superAdminService';
import { Badge, Button, Card, Input, PageHeader, Select } from '../../components/admin/AdminUI';
import {
  AUDIT_ACTION_LABELS,
  AUDIT_TARGET_LABELS,
  formatDateTimeBr,
} from '../../components/super-admin/superAdminHelpers';

export const SuperAdminAuditLogs: React.FC = () => {
  const { accessToken } = useAuth();
  const [logs, setLogs] = useState<PlatformAuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [targetType, setTargetType] = useState('');
  const [action, setAction] = useState('');

  const loadLogs = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await frontendSuperAdminService.listAuditLogs(accessToken, {
        search: search.trim() || undefined,
        targetType: targetType || undefined,
        action: action || undefined,
        limit: 100,
      });
      setLogs(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível carregar o histórico de auditoria.'
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, search, targetType, action]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLogs();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Histórico de Ações Administrativas"
        description="Log imutável (append-only) de todas as operações sensíveis executadas pelo Super Admin."
        icon={<History className="w-5 h-5" />}
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadLogs()} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por alvo, ação ou e-mail do autor..."
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filtrar por tipo de alvo"
            value={targetType}
            onChange={(e) => setTargetType(e.target.value)}
          >
            <option value="">Todos os recursos</option>
            <option value="store">Estabelecimento</option>
            <option value="platform_role">Papel Global</option>
            <option value="store_member">Vínculo de Loja</option>
            <option value="platform_settings">Config. Plataforma</option>
            <option value="user">Usuário</option>
            <option value="invitation">Convite</option>
          </Select>

          <Select
            aria-label="Filtrar por ação"
            value={action}
            onChange={(e) => setAction(e.target.value)}
          >
            <option value="">Todas as ações</option>
            {Object.entries(AUDIT_ACTION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* MOBILE & TABLET (< lg): Cards de auditoria */}
      <div className="lg:hidden space-y-2.5">
        {logs.map((log) => (
          <Card key={log.id} className="p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900">
                  {AUDIT_ACTION_LABELS[log.action] || log.action}
                </p>
                <p className="text-[11px] font-mono text-gray-400 truncate">{log.action}</p>
              </div>
              <span className="text-[11px] text-gray-500 shrink-0 tabular-nums">
                {formatDateTimeBr(log.created_at)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="neutral">
                {AUDIT_TARGET_LABELS[log.target_type] || log.target_type}
              </Badge>
              <span className="font-medium text-gray-800 break-all">
                {log.target_label || log.target_id || '—'}
              </span>
            </div>

            <p className="text-xs text-gray-500 truncate">
              Por: <span className="font-medium text-gray-800">{log.actor_email || log.actor_user_id}</span>
              {log.ip_address ? ` · IP ${log.ip_address}` : ''}
            </p>

            <details className="text-xs">
              <summary className="cursor-pointer font-semibold text-blue-700 hover:underline py-1">
                Ver detalhes JSON
              </summary>
              <pre className="mt-1.5 text-[11px] font-mono text-gray-600 bg-gray-50 border border-gray-100 rounded-lg p-2.5 overflow-x-auto whitespace-pre-wrap break-words">
                {JSON.stringify(log.details ?? {}, null, 2)}
              </pre>
            </details>
          </Card>
        ))}

        {!loading && logs.length === 0 && (
          <Card className="py-10 px-4 text-center text-sm text-gray-400">
            Nenhuma ação administrativa registrada ainda.
          </Card>
        )}
      </div>

      {/* DESKTOP (lg+): Tabela completa */}
      <Card className="hidden lg:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <th className="py-3 px-4">Data / Hora</th>
                <th className="py-3 px-3">Ação</th>
                <th className="py-3 px-3">Recurso / Alvo</th>
                <th className="py-3 px-3">Responsável</th>
                <th className="py-3 px-4">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50/60 align-top">
                  <td className="py-3 px-4 whitespace-nowrap text-xs text-gray-500">
                    {formatDateTimeBr(log.created_at)}
                  </td>
                  <td className="py-3 px-3">
                    <span className="text-xs font-semibold text-gray-900 block">
                      {AUDIT_ACTION_LABELS[log.action] || log.action}
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">{log.action}</span>
                  </td>
                  <td className="py-3 px-3">
                    <Badge tone="neutral">
                      {AUDIT_TARGET_LABELS[log.target_type] || log.target_type}
                    </Badge>
                    <p className="text-xs font-medium text-gray-800 mt-1">
                      {log.target_label || log.target_id || '—'}
                    </p>
                  </td>
                  <td className="py-3 px-3">
                    <p className="text-xs font-medium text-gray-800">
                      {log.actor_email || log.actor_user_id}
                    </p>
                    {log.ip_address && (
                      <p className="text-[11px] font-mono text-gray-400">IP {log.ip_address}</p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <pre className="text-[11px] font-mono text-gray-600 bg-gray-50 border border-gray-100 rounded-lg p-2 max-w-xs overflow-x-auto whitespace-pre-wrap break-words">
                      {JSON.stringify(log.details ?? {}, null, 2)}
                    </pre>
                  </td>
                </tr>
              ))}

              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-gray-400">
                    Nenhuma ação administrativa registrada ainda.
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

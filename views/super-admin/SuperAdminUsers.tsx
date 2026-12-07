import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  PlatformRole,
  StoreMemberRole,
  StoreMemberStatus,
  SuperAdminStoreListItem,
  SuperAdminUserRecord,
} from '@shared';
import { useAuth } from '../../src/contexts/AuthContext';
import { frontendSuperAdminService } from '../../src/services/superAdmin/superAdminService';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  Select,
} from '../../components/admin/AdminUI';
import {
  MEMBER_STATUS_META,
  STORE_ROLE_LABELS,
  formatDateBr,
} from '../../components/super-admin/superAdminHelpers';

const STORE_ROLES: StoreMemberRole[] = [
  'store_owner',
  'store_admin',
  'manager',
  'attendant',
  'cashier',
];

export const SuperAdminUsers: React.FC = () => {
  const { accessToken, accessContext } = useAuth();
  const currentUserId = accessContext?.user.id;

  const [users, setUsers] = useState<SuperAdminUserRecord[]>([]);
  const [stores, setStores] = useState<SuperAdminStoreListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  // Associação de usuário a estabelecimento
  const [assigningUserId, setAssigningUserId] = useState<string | null>(null);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [selectedStoreRole, setSelectedStoreRole] = useState<StoreMemberRole>('store_owner');
  const [selectedMemberStatus, setSelectedMemberStatus] = useState<StoreMemberStatus>('active');

  const loadData = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const [usersData, storesData] = await Promise.all([
        frontendSuperAdminService.listUsers(accessToken, {
          search: search.trim() || undefined,
          roleFilter: roleFilter || undefined,
        }),
        frontendSuperAdminService.listStores(accessToken),
      ]);
      setUsers(usersData);
      setStores(storesData);
      if (!selectedStoreId && storesData.length > 0) {
        setSelectedStoreId(storesData[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar os usuários.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, search, roleFilter, selectedStoreId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handlePlatformRoleChange = async (userId: string, nextRole: PlatformRole | null) => {
    if (!accessToken) return;
    setBusyUserId(userId);
    setError(null);
    setFeedback(null);
    try {
      await frontendSuperAdminService.updateUserPlatformRole(accessToken, userId, nextRole);
      await loadData();
      setFeedback(
        nextRole
          ? `Papel global atualizado para ${nextRole} e registrado na auditoria.`
          : 'Papel global revogado e registrado na auditoria.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível alterar o papel global.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleSaveMembership = async (e: React.FormEvent, userId: string) => {
    e.preventDefault();
    if (!accessToken || !selectedStoreId) return;
    setBusyUserId(userId);
    setError(null);
    setFeedback(null);
    try {
      await frontendSuperAdminService.upsertUserStoreMembership(accessToken, userId, {
        storeId: selectedStoreId,
        role: selectedStoreRole,
        status: selectedMemberStatus,
      });
      setAssigningUserId(null);
      await loadData();
      setFeedback('Vínculo do usuário com o estabelecimento salvo com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar vínculo do usuário.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRemoveMembership = async (userId: string, membershipId: string) => {
    if (!accessToken) return;
    setBusyUserId(userId);
    setError(null);
    setFeedback(null);
    try {
      await frontendSuperAdminService.removeUserStoreMembership(accessToken, membershipId);
      await loadData();
      setFeedback('Vínculo de loja removido e registrado na auditoria.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao remover vínculo.');
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuários e Permissões"
        description="Gerencie contas reais cadastradas no Supabase Auth, papéis globais e associações por estabelecimento."
        icon={<Users className="w-5 h-5" />}
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadData()} disabled={loading}>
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

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por nome, e-mail ou telefone..."
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filtrar usuários por perfil"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">Todos os usuários</option>
            <option value="platform">Equipe da plataforma</option>
            <option value="store_owner">Proprietários de loja</option>
            <option value="without_store">Sem vínculo de loja</option>
          </Select>
        </div>
      </Card>

      <div className="space-y-4">
        {users.map((user) => {
          const isSelf = user.id === currentUserId;
          const isBusy = busyUserId === user.id;
          const activePlatformRole =
            user.platformRoleStatus === 'active' ? user.platformRole : null;
          const isAssigning = assigningUserId === user.id;

          return (
            <Card key={user.id} className="p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-gray-900">{user.fullName}</h3>
                    {isSelf && <Badge tone="info">Você</Badge>}
                    {activePlatformRole === 'platform_owner' && (
                      <Badge tone="danger">Super Admin (platform_owner)</Badge>
                    )}
                    {activePlatformRole === 'platform_support' && (
                      <Badge tone="warning">Suporte Plataforma</Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-600">{user.email || 'Sem e-mail'}</p>
                  <p className="text-[11px] text-gray-400">
                    {user.phone ? `${user.phone} · ` : ''}Cadastro em {formatDateBr(user.createdAt)}
                  </p>
                </div>

                {/* Controle de papel global */}
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full lg:w-auto">
                  <div className="flex items-center gap-1.5 flex-1 sm:flex-none">
                    <Shield className="w-4 h-4 text-gray-400 shrink-0" />
                    <Select
                      aria-label={`Papel global de ${user.fullName}`}
                      value={activePlatformRole || ''}
                      disabled={isBusy || isSelf}
                      onChange={(e) => {
                        const val = e.target.value;
                        void handlePlatformRoleChange(
                          user.id,
                          val === '' ? null : (val as PlatformRole)
                        );
                      }}
                      className="w-full sm:w-auto sm:min-w-[210px]"
                    >
                      <option value="">Sem papel global (lojista)</option>
                      <option value="platform_support">Suporte (platform_support)</option>
                      <option value="platform_owner">Super Admin (platform_owner)</option>
                    </Select>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isBusy || stores.length === 0}
                    onClick={() => setAssigningUserId(isAssigning ? null : user.id)}
                    className="w-full sm:w-auto"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    {isAssigning ? 'Cancelar vínculo' : 'Vincular a loja'}
                  </Button>
                </div>
              </div>

              {isSelf && (
                <p className="text-[11px] text-gray-400">
                  Proteção ativa: o próprio Super Admin não pode remover seu papel global por aqui.
                </p>
              )}

              {/* Formulário inline para vincular usuário a uma loja */}
              {isAssigning && (
                <form
                  onSubmit={(e) => void handleSaveMembership(e, user.id)}
                  className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                >
                  <Field label="Estabelecimento">
                    <Select
                      value={selectedStoreId}
                      onChange={(e) => setSelectedStoreId(e.target.value)}
                    >
                      {stores.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} (/{st.slug})
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="Papel na loja">
                    <Select
                      value={selectedStoreRole}
                      onChange={(e) => setSelectedStoreRole(e.target.value as StoreMemberRole)}
                    >
                      {STORE_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {STORE_ROLE_LABELS[role]}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="Status do vínculo">
                    <Select
                      value={selectedMemberStatus}
                      onChange={(e) => setSelectedMemberStatus(e.target.value as StoreMemberStatus)}
                    >
                      <option value="active">Ativo</option>
                      <option value="suspended">Suspenso</option>
                      <option value="invited">Convidado</option>
                    </Select>
                  </Field>

                  <Button type="submit" size="sm" disabled={isBusy}>
                    Salvar vínculo
                  </Button>
                </form>
              )}

              {/* Lista de lojas associadas */}
              <div className="pt-3 border-t border-gray-100">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  Estabelecimentos vinculados ({user.memberships.length})
                </p>
                {user.memberships.length === 0 ? (
                  <p className="text-xs text-gray-400">Nenhum vínculo de loja ativo.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {user.memberships.map((m) => {
                      const statusMeta = MEMBER_STATUS_META[m.status];
                      return (
                        <div
                          key={m.membershipId}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 text-xs"
                        >
                          <span className="font-semibold text-gray-900">{m.storeName}</span>
                          <span className="font-mono text-gray-400">/{m.storeSlug}</span>
                          <Badge tone="info">{STORE_ROLE_LABELS[m.role]}</Badge>
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRemoveMembership(user.id, m.membershipId)}
                            title="Remover vínculo"
                            className="text-gray-400 hover:text-red-600 p-0.5 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          );
        })}

        {!loading && users.length === 0 && (
          <Card className="p-10 text-center text-sm text-gray-400">
            Nenhum usuário encontrado com os filtros informados.
          </Card>
        )}
      </div>
    </div>
  );
};

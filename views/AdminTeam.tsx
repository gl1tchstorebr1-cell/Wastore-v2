import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Shield,
  Store,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { StoreMemberRole, StoreMemberWithProfile } from '@shared';
import { useAuth } from '../src/contexts/AuthContext';
import { frontendAuthorizationService } from '../src/services/auth/authorizationService';
import { Button, Card, Field, Input, PageHeader, Select, IconButton } from '../components/admin/AdminUI';
import { ResponsiveModal } from '../components/ui/ResponsiveModal';

export const AdminTeam: React.FC = () => {
  const {
    authMode,
    accessToken,
    activeStoreId,
    activeMembership,
    platformRole,
    activeStoreRole,
    hasPermission,
    refreshAccessContext,
  } = useAuth();

  const [members, setMembers] = useState<StoreMemberWithProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<StoreMemberRole>('attendant');
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreSlug, setNewStoreSlug] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );
  const [removeTarget, setRemoveTarget] = useState<StoreMemberWithProfile | null>(null);

  const canManageTeam = hasPermission('team:manage');
  const manageableRoles = frontendAuthorizationService.getManageableRoles(
    platformRole,
    activeStoreRole
  );

  const loadMembers = useCallback(async () => {
    if (authMode !== 'supabase' || !accessToken || !activeStoreId) return;
    setLoading(true);
    try {
      const list = await frontendAuthorizationService.listStoreMembers(accessToken, activeStoreId);
      setMembers(list);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar equipe.',
      });
    } finally {
      setLoading(false);
    }
  }, [accessToken, activeStoreId, authMode]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    if (manageableRoles.length > 0 && !manageableRoles.includes(inviteRole)) {
      setInviteRole(manageableRoles[manageableRoles.length - 1]);
    }
  }, [inviteRole, manageableRoles]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeStoreId) return;
    setFeedback(null);
    try {
      await frontendAuthorizationService.addStoreMember(accessToken, activeStoreId, {
        email: inviteEmail,
        role: inviteRole,
      });
      setInviteEmail('');
      setFeedback({ type: 'success', text: 'Usuário associado ao estabelecimento com sucesso.' });
      await loadMembers();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível associar o usuário.',
      });
    }
  };

  const handleRoleChange = async (memberId: string, nextRole: StoreMemberRole) => {
    if (!accessToken || !activeStoreId) return;
    setFeedback(null);
    try {
      await frontendAuthorizationService.updateStoreMember(accessToken, activeStoreId, memberId, {
        role: nextRole,
      });
      setFeedback({ type: 'success', text: 'Permissão do membro atualizada.' });
      await loadMembers();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível alterar a permissão.',
      });
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!accessToken || !activeStoreId) return;
    setFeedback(null);
    try {
      await frontendAuthorizationService.removeStoreMember(accessToken, activeStoreId, memberId);
      setFeedback({ type: 'success', text: 'Associação removida com sucesso.' });
      await loadMembers();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível remover o membro.',
      });
    }
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setFeedback(null);
    try {
      await frontendAuthorizationService.createStore(accessToken, {
        name: newStoreName,
        slug: newStoreSlug || undefined,
      });
      setNewStoreName('');
      setNewStoreSlug('');
      await refreshAccessContext();
      setFeedback({ type: 'success', text: 'Estabelecimento criado e associado à sua conta.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível criar o estabelecimento.',
      });
    }
  };

  if (authMode === 'legacy') {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Shield className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900">
                Gestão de Equipe requer autenticação Supabase Auth
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Você está usando o modo local legado. Saia e entre com uma conta real (e-mail e
                senha) para associar usuários a estabelecimentos e gerenciar papéis validados pelo
                banco de dados.
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5 sm:space-y-6">
      <ResponsiveModal
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title="Remover membro da equipe?"
        size="sm"
        footer={
          removeTarget && (
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <Button variant="secondary" onClick={() => setRemoveTarget(null)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  const id = removeTarget.id;
                  setRemoveTarget(null);
                  void handleRemoveMember(id);
                }}
              >
                Remover acesso
              </Button>
            </div>
          )
        }
      >
        {removeTarget && (
          <p className="text-sm text-gray-600">
            Deseja remover <span className="font-semibold text-gray-900">{removeTarget.full_name}</span> deste
            estabelecimento?
          </p>
        )}
      </ResponsiveModal>

      <PageHeader
        title="Equipe e Acessos"
        description={
          activeMembership
            ? `Estabelecimento ativo: ${activeMembership.storeName} (${frontendAuthorizationService.getRoleLabel(activeMembership.role)})`
            : 'Crie ou selecione um estabelecimento para gerenciar acessos.'
        }
        icon={<Users className="w-5 h-5" />}
      />

      {feedback && (
        <div
          className={`rounded-xl border p-3.5 text-sm flex items-start gap-2.5 ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {activeStoreId && canManageTeam && manageableRoles.length > 0 && (
        <Card className="p-4 sm:p-6">
          <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-blue-600" />
            Associar usuário ao estabelecimento
          </h2>
          <form onSubmit={handleAddMember} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-6">
              <Field label="E-mail do usuário (já cadastrado no Supabase Auth)">
                <Input
                  required
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colaborador@empresa.com"
                />
              </Field>
            </div>
            <div className="md:col-span-3">
              <Field label="Papel no estabelecimento">
                <Select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as StoreMemberRole)}
                >
                  {manageableRoles.map((r) => (
                    <option key={r} value={r}>
                      {frontendAuthorizationService.getRoleLabel(r)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="md:col-span-3">
              <Button type="submit" className="w-full">
                Associar membro
              </Button>
            </div>
          </form>
        </Card>
      )}

      {activeStoreId && (
        <Card className="p-4 sm:p-6">
          <h2 className="text-base font-bold text-gray-900 mb-4">Membros associados</h2>
          {loading ? (
            <p className="text-sm text-gray-500">Carregando membros...</p>
          ) : members.length === 0 ? (
            <p className="text-sm text-gray-500">Nenhum membro encontrado.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {members.map((member) => {
                const canModifyRow =
                  canManageTeam &&
                  frontendAuthorizationService.canManageRole(
                    platformRole,
                    activeStoreRole,
                    member.role
                  );

                return (
                  <div
                    key={member.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {member.full_name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {member.email || member.user_id} · Status: {member.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {canModifyRow ? (
                        <Select
                          value={member.role}
                          onChange={(e) =>
                            void handleRoleChange(member.id, e.target.value as StoreMemberRole)
                          }
                          className="w-auto min-w-[140px]"
                        >
                          {manageableRoles.map((r) => (
                            <option key={r} value={r}>
                              {frontendAuthorizationService.getRoleLabel(r)}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <span className="px-2.5 py-1.5 rounded-lg bg-gray-100 text-xs font-semibold text-gray-700">
                          {frontendAuthorizationService.getRoleLabel(member.role)}
                        </span>
                      )}

                      {canModifyRow && (
                        <IconButton
                          tone="danger"
                          onClick={() => setRemoveTarget(member)}
                          title="Remover associação"
                        >
                          <Trash2 className="w-4 h-4" />
                        </IconButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      <Card className="p-4 sm:p-6">
        <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Store className="w-4 h-4 text-blue-600" />
          Criar novo estabelecimento
        </h2>
        <form onSubmit={handleCreateStore} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <Field label="Nome do estabelecimento">
              <Input
                required
                value={newStoreName}
                onChange={(e) => setNewStoreName(e.target.value)}
                placeholder="Ex.: Pizzaria Central"
              />
            </Field>
          </div>
          <div className="md:col-span-4">
            <Field label="Slug único (opcional)">
              <Input
                value={newStoreSlug}
                onChange={(e) => setNewStoreSlug(e.target.value)}
                placeholder="ex.: pizzaria-central"
              />
            </Field>
          </div>
          <div className="md:col-span-3">
            <Button type="submit" className="w-full">
              Criar loja
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

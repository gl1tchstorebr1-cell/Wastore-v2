import type {
  PlanActivationStatus,
  PlanCode,
  PlatformAuditTargetType,
  PlatformBillingMode,
  StoreMemberRole,
  StoreMemberStatus,
  TenantStatus,
} from '@shared';

export const STORE_STATUS_META: Record<
  TenantStatus,
  { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger' }
> = {
  active: { label: 'Ativa', tone: 'success' },
  trial: { label: 'Trial', tone: 'info' },
  pending_setup: { label: 'Setup pendente', tone: 'warning' },
  suspended: { label: 'Suspensa', tone: 'danger' },
  canceled: { label: 'Cancelada', tone: 'neutral' },
};

export const PLAN_ACTIVATION_META: Record<
  PlanActivationStatus,
  { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger' }
> = {
  free: { label: 'Gratuito', tone: 'neutral' },
  trial_limited: { label: 'Trial limitado', tone: 'info' },
  pending_payment: { label: 'Aguardando pagamento', tone: 'warning' },
  active_paid: { label: 'Pago ativo', tone: 'success' },
};

export const PLAN_CODE_LABELS: Record<PlanCode, string> = {
  free: 'Gratuito',
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

export const BILLING_MODE_LABELS: Record<PlatformBillingMode, string> = {
  manual: 'Manual (aprovação administrativa)',
  hybrid: 'Híbrido (manual + automático)',
  automated: 'Automático (gateway integrado)',
};

export const STORE_ROLE_LABELS: Record<StoreMemberRole, string> = {
  store_owner: 'Proprietário da Loja',
  store_admin: 'Admin da Loja',
  manager: 'Gerente',
  attendant: 'Atendente',
  cashier: 'Caixa',
};

export const MEMBER_STATUS_META: Record<
  StoreMemberStatus,
  { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger' }
> = {
  active: { label: 'Ativo', tone: 'success' },
  invited: { label: 'Convidado', tone: 'warning' },
  suspended: { label: 'Suspenso', tone: 'danger' },
  removed: { label: 'Removido', tone: 'neutral' },
};

export const AUDIT_TARGET_LABELS: Record<PlatformAuditTargetType, string> = {
  store: 'Estabelecimento',
  user: 'Usuário',
  store_member: 'Vínculo de Loja',
  platform_role: 'Papel Global',
  platform_settings: 'Config. Plataforma',
  invitation: 'Convite',
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  'store.created_manual': 'Loja cadastrada manualmente',
  'store.updated': 'Dados da loja atualizados',
  'store.plan_updated': 'Plano/cobrança da loja atualizado',
  'store.activated': 'Loja ativada',
  'store.suspended': 'Loja suspensa',
  'store.reactivated': 'Loja reativada',
  'store.canceled': 'Loja cancelada',
  'user.platform_role_granted': 'Papel global concedido',
  'user.platform_role_revoked': 'Papel global revogado',
  'user.store_membership_updated': 'Vínculo de loja salvo',
  'user.store_membership_removed': 'Vínculo de loja removido',
  'platform_settings.updated': 'Configurações gerais atualizadas',
};

export function formatCurrencyCents(cents: number): string {
  if (cents <= 0) return 'Grátis';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function formatDateTimeBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

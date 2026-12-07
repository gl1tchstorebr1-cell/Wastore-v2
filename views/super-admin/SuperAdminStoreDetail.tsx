import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  PlanActivationStatus,
  PlanCode,
  StoreSegment,
  SuperAdminStoreDetail as SuperAdminStoreDetailData,
  SuperAdminStoreStatusAction,
} from '@shared';
import { STORE_SEGMENTS, STORE_SEGMENT_LABELS } from '@validation';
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
  PLAN_ACTIVATION_META,
  PLAN_CODE_LABELS,
  STORE_ROLE_LABELS,
  STORE_STATUS_META,
  formatDateBr,
  formatDateTimeBr,
} from '../../components/super-admin/superAdminHelpers';

export const SuperAdminStoreDetail: React.FC = () => {
  const { storeId } = useParams<{ storeId: string }>();
  const { accessToken } = useAuth();

  const [detail, setDetail] = useState<SuperAdminStoreDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Campos editáveis
  const [name, setName] = useState('');
  const [commercialName, setCommercialName] = useState('');
  const [responsibleName, setResponsibleName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [businessDocument, setBusinessDocument] = useState('');
  const [segment, setSegment] = useState<StoreSegment>('outros');
  const [selectedPlanCode, setSelectedPlanCode] = useState<PlanCode>('starter');
  const [planActivationStatus, setPlanActivationStatus] =
    useState<PlanActivationStatus>('trial_limited');
  const [paidFeaturesEnabled, setPaidFeaturesEnabled] = useState(false);
  const [trialEndsAt, setTrialEndsAt] = useState('');
  const [statusReason, setStatusReason] = useState('');

  const hydrateForm = (data: SuperAdminStoreDetailData) => {
    const s = data.store;
    setName(s.name || '');
    setCommercialName(s.commercial_name || '');
    setResponsibleName(s.responsible_name || '');
    setContactEmail(s.contact_email || '');
    setContactPhone(s.contact_phone || '');
    setBusinessDocument(s.business_document || '');
    setSegment(s.segment || 'outros');
    setSelectedPlanCode(s.selected_plan_code || 'starter');
    setPlanActivationStatus(s.plan_activation_status || 'trial_limited');
    setPaidFeaturesEnabled(Boolean(s.paid_features_enabled));
    setTrialEndsAt(s.trial_ends_at ? s.trial_ends_at.slice(0, 10) : '');
  };

  const loadDetail = useCallback(async () => {
    if (!accessToken || !storeId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await frontendSuperAdminService.getStoreDetail(accessToken, storeId);
      setDetail(data);
      hydrateForm(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível carregar os detalhes da loja.'
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, storeId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !storeId) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await frontendSuperAdminService.updateStore(accessToken, storeId, {
        name,
        commercialName: commercialName.trim() || undefined,
        responsibleName: responsibleName.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        businessDocument: businessDocument.trim() || null,
        segment,
        selectedPlanCode,
        planActivationStatus,
        paidFeaturesEnabled: planActivationStatus === 'active_paid' ? paidFeaturesEnabled : false,
        trialEndsAt: trialEndsAt ? new Date(`${trialEndsAt}T23:59:59.000Z`).toISOString() : null,
      });
      await loadDetail();
      setFeedback('Dados do estabelecimento atualizados e registrados na auditoria.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (action: SuperAdminStoreStatusAction) => {
    if (!accessToken || !storeId) return;
    setStatusBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await frontendSuperAdminService.changeStoreStatus(
        accessToken,
        storeId,
        action,
        statusReason.trim() || undefined
      );
      setStatusReason('');
      await loadDetail();
      setFeedback(
        `Status alterado para ${STORE_STATUS_META[updated.status].label} e registrado na auditoria.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível alterar o status da loja.');
    } finally {
      setStatusBusy(false);
    }
  };

  const store = detail?.store;
  const statusMeta = store ? STORE_STATUS_META[store.status] : null;
  const planMeta = store ? PLAN_ACTIVATION_META[store.plan_activation_status] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/super-admin/stores"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Voltar para estabelecimentos
        </Link>
      </div>

      <PageHeader
        title={store ? store.name : 'Detalhes do Estabelecimento'}
        description={
          store
            ? `Slug /${store.slug} · ID ${store.id} · Criada em ${formatDateTimeBr(store.created_at)}`
            : 'Carregando informações da loja...'
        }
        icon={<Building2 className="w-5 h-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Button variant="secondary" size="sm" onClick={() => void loadDetail()} disabled={loading} className="flex-1 sm:flex-initial">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Recarregar
            </Button>
            {store && (store.status === 'active' || store.status === 'trial') && (
              <Link to={`/loja/${store.slug}`} className="flex-1 sm:flex-initial">
                <Button variant="secondary" size="sm" className="w-full">
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir vitrine
                </Button>
              </Link>
            )}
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

      {store && statusMeta && planMeta && (
        <>
          {/* Barra de ciclo de vida */}
          <Card className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-500">Status operacional:</span>
                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                <span className="text-gray-300">|</span>
                <span className="text-xs font-semibold text-gray-500">Plano:</span>
                <Badge tone={planMeta.tone}>
                  {PLAN_CODE_LABELS[store.selected_plan_code]} · {planMeta.label}
                </Badge>
                <span className="text-gray-300">|</span>
                <span className="text-xs text-gray-500">
                  Origem:{' '}
                  <strong className="text-gray-700">
                    {store.onboarding_source === 'manual' ? 'Cadastro Manual' : 'Autocadastro'}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {store.status !== 'active' && (
                  <Button
                    size="sm"
                    disabled={statusBusy}
                    onClick={() =>
                      void handleStatusChange(
                        store.status === 'suspended' || store.status === 'canceled'
                          ? 'reactivate'
                          : 'activate'
                      )
                    }
                  >
                    {store.status === 'suspended' || store.status === 'canceled' ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    {store.status === 'suspended' || store.status === 'canceled'
                      ? 'Reativar loja'
                      : 'Ativar loja'}
                  </Button>
                )}

                {store.status !== 'suspended' && store.status !== 'canceled' && (
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={statusBusy}
                    onClick={() => void handleStatusChange('suspend')}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    Suspender
                  </Button>
                )}

                {store.status !== 'canceled' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={statusBusy}
                    onClick={() => void handleStatusChange('cancel')}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                    Cancelar loja
                  </Button>
                )}
              </div>
            </div>

            <div className="max-w-xl">
              <Input
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="Motivo opcional para registrar na auditoria (ex.: pagamento confirmado, solicitação do cliente...)"
              />
            </div>
          </Card>

          {/* Formulário de edição cadastral e plano */}
          <Card className="p-4 sm:p-6">
            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-gray-900">Dados Cadastrais e Plano</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Alterações são validadas no servidor e gravadas no histórico de auditoria.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Nome identificador da loja *">
                  <Input required value={name} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label="Nome comercial / razão social">
                  <Input
                    value={commercialName}
                    onChange={(e) => setCommercialName(e.target.value)}
                  />
                </Field>
                <Field label="Nome do responsável">
                  <Input
                    value={responsibleName}
                    onChange={(e) => setResponsibleName(e.target.value)}
                  />
                </Field>
                <Field label="E-mail de contato">
                  <Input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                  />
                </Field>
                <Field label="Telefone / WhatsApp">
                  <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
                </Field>
                <Field label="CPF ou CNPJ">
                  <Input
                    value={businessDocument}
                    onChange={(e) => setBusinessDocument(e.target.value)}
                    placeholder="Somente números ou formatado"
                  />
                </Field>
                <Field label="Segmento">
                  <Select
                    value={segment}
                    onChange={(e) => setSegment(e.target.value as StoreSegment)}
                  >
                    {STORE_SEGMENTS.map((seg) => (
                      <option key={seg} value={seg}>
                        {STORE_SEGMENT_LABELS[seg]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Fim do período de trial">
                  <Input
                    type="date"
                    value={trialEndsAt}
                    onChange={(e) => setTrialEndsAt(e.target.value)}
                  />
                </Field>
              </div>

              <div className="pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <Field label="Plano contratado">
                  <Select
                    value={selectedPlanCode}
                    onChange={(e) => setSelectedPlanCode(e.target.value as PlanCode)}
                  >
                    <option value="free">Gratuito</option>
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                    <option value="enterprise">Enterprise</option>
                  </Select>
                </Field>

                <Field label="Status de ativação / cobrança">
                  <Select
                    value={planActivationStatus}
                    onChange={(e) => {
                      const next = e.target.value as PlanActivationStatus;
                      setPlanActivationStatus(next);
                      setPaidFeaturesEnabled(next === 'active_paid');
                    }}
                  >
                    <option value="free">Gratuito</option>
                    <option value="trial_limited">Trial limitado</option>
                    <option value="pending_payment">Aguardando pagamento</option>
                    <option value="active_paid">Pago ativo</option>
                  </Select>
                </Field>

                <label className="flex items-center gap-2.5 p-2.5 rounded-lg border border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paidFeaturesEnabled}
                    disabled={planActivationStatus !== 'active_paid'}
                    onChange={(e) => setPaidFeaturesEnabled(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Recursos pagos liberados</span>
                </label>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                  <Save className="w-4 h-4" />
                  {saving ? 'Salvando...' : 'Salvar alterações'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Resumos operacionais: Identidade visual, Domínios, Equipe e Convites */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-gray-900">Identidade Visual Configurada</h3>
              </div>
              {detail?.settings ? (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center gap-3 flex-wrap">
                    {[
                      { label: 'Primária', color: detail.settings.primary_color },
                      { label: 'Secundária', color: detail.settings.secondary_color },
                      { label: 'Destaque', color: detail.settings.accent_color },
                      { label: 'Fundo', color: detail.settings.background_color || '#F8FAFC' },
                      { label: 'Texto', color: detail.settings.text_color || '#0F172A' },
                    ].map((swatch) => (
                      <div
                        key={swatch.label}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-100 bg-gray-50"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/10"
                          style={{ backgroundColor: swatch.color }}
                        />
                        <span className="font-medium text-gray-700">{swatch.label}</span>
                        <span className="font-mono text-gray-400">{swatch.color}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-gray-600">
                    Tipografia: <strong className="text-gray-900">{detail.settings.font_family}</strong>
                  </p>
                  <p className="text-gray-600">
                    Logo:{' '}
                    {detail.settings.logo_url ? (
                      <span className="font-mono text-[11px] break-all text-blue-700">
                        {detail.settings.logo_url}
                      </span>
                    ) : (
                      <span className="text-gray-400">Não configurado</span>
                    )}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-gray-400">Configurações visuais não encontradas.</p>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-gray-900">
                  Domínios ({detail?.domains.length ?? 0})
                </h3>
              </div>
              <div className="divide-y divide-gray-100 text-xs">
                {(detail?.domains ?? []).map((dom) => (
                  <div key={dom.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono font-semibold text-gray-900 truncate">
                        {dom.hostname}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {dom.domain_type === 'custom' ? 'Domínio próprio' : 'Subdomínio'}
                        {dom.is_primary ? ' · Principal' : ''}
                      </p>
                    </div>
                    <Badge
                      tone={
                        dom.verification_status === 'verified'
                          ? 'success'
                          : dom.verification_status === 'pending'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {dom.verification_status}
                    </Badge>
                  </div>
                ))}
                {(detail?.domains.length ?? 0) === 0 && (
                  <p className="text-gray-400 py-2">Nenhum domínio vinculado.</p>
                )}
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-gray-900">
                    Equipe Associada ({detail?.members.length ?? 0})
                  </h3>
                </div>
                <Link
                  to="/super-admin/users"
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                >
                  Gerenciar usuários
                </Link>
              </div>
              <div className="divide-y divide-gray-100 text-xs">
                {(detail?.members ?? []).map((member) => {
                  const mStatus = MEMBER_STATUS_META[member.status];
                  return (
                    <div key={member.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate">{member.full_name}</p>
                        <p className="text-gray-500 truncate">{member.email || member.user_id}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge tone="info">{STORE_ROLE_LABELS[member.role]}</Badge>
                        <Badge tone={mStatus.tone}>{mStatus.label}</Badge>
                      </div>
                    </div>
                  );
                })}
                {(detail?.members.length ?? 0) === 0 && (
                  <p className="text-gray-400 py-2">Nenhum usuário vinculado ainda.</p>
                )}
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-gray-900">
                  Convites de Proprietário ({detail?.pendingInvitations.length ?? 0})
                </h3>
              </div>
              <div className="divide-y divide-gray-100 text-xs">
                {(detail?.pendingInvitations ?? []).map((inv) => (
                  <div key={inv.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{inv.invited_name}</p>
                      <p className="text-gray-500 truncate">{inv.invited_email}</p>
                      <p className="text-[11px] text-gray-400">
                        Expira em {formatDateBr(inv.expires_at)}
                      </p>
                    </div>
                    <Badge
                      tone={
                        inv.status === 'accepted'
                          ? 'success'
                          : inv.status === 'pending'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {inv.status}
                    </Badge>
                  </div>
                ))}
                {(detail?.pendingInvitations.length ?? 0) === 0 && (
                  <p className="text-gray-400 py-2">Nenhum convite registrado para esta loja.</p>
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

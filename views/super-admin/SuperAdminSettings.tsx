import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, Save, Settings } from 'lucide-react';
import type { PlanCode, PlatformBillingMode, PlatformSettingsRecord } from '@shared';
import { useAuth } from '../../src/contexts/AuthContext';
import { frontendSuperAdminService } from '../../src/services/superAdmin/superAdminService';
import {
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  Select,
} from '../../components/admin/AdminUI';
import { formatDateTimeBr } from '../../components/super-admin/superAdminHelpers';

export const SuperAdminSettings: React.FC = () => {
  const { accessToken } = useAuth();

  const [record, setRecord] = useState<PlatformSettingsRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [platformName, setPlatformName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportWhatsapp, setSupportWhatsapp] = useState('');
  const [rootDomain, setRootDomain] = useState('');
  const [defaultTrialDays, setDefaultTrialDays] = useState(14);
  const [defaultPlanCode, setDefaultPlanCode] = useState<PlanCode>('starter');
  const [billingMode, setBillingMode] = useState<PlatformBillingMode>('manual');
  const [allowSelfServiceSignup, setAllowSelfServiceSignup] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [termsUrl, setTermsUrl] = useState('');
  const [privacyUrl, setPrivacyUrl] = useState('');

  const hydrate = (data: PlatformSettingsRecord) => {
    setRecord(data);
    setPlatformName(data.platform_name);
    setSupportEmail(data.support_email || '');
    setSupportWhatsapp(data.support_whatsapp || '');
    setRootDomain(data.root_domain);
    setDefaultTrialDays(data.default_trial_days);
    setDefaultPlanCode(data.default_plan_code);
    setBillingMode(data.billing_mode);
    setAllowSelfServiceSignup(Boolean(data.allow_self_service_signup));
    setMaintenanceMode(Boolean(data.maintenance_mode));
    setTermsUrl(data.terms_url || '');
    setPrivacyUrl(data.privacy_url || '');
  };

  const loadSettings = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await frontendSuperAdminService.getPlatformSettings(accessToken);
      hydrate(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar as configurações da plataforma.'
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await frontendSuperAdminService.updatePlatformSettings(accessToken, {
        platformName,
        supportEmail: supportEmail.trim() || null,
        supportWhatsapp: supportWhatsapp.trim() || null,
        rootDomain,
        defaultTrialDays: Number(defaultTrialDays),
        defaultPlanCode,
        billingMode,
        allowSelfServiceSignup,
        maintenanceMode,
        termsUrl: termsUrl.trim() || null,
        privacyUrl: privacyUrl.trim() || null,
      });
      hydrate(updated);
      setFeedback('Configurações globais salvas com sucesso e registradas na auditoria.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar as configurações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações Gerais da Plataforma"
        description="Parâmetros globais do ZapStore SaaS protegidos por PostgreSQL RLS exclusivo para platform_owner."
        icon={<Settings className="w-5 h-5" />}
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadSettings()} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Recarregar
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

      <Card className="p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Nome da plataforma *">
              <Input
                required
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                placeholder="ZapStore SaaS"
              />
            </Field>

            <Field
              label="Domínio raiz da plataforma *"
              hint="Usado como base para subdomínios de estabelecimentos (ex.: sua-plataforma.com.br)."
            >
              <Input
                required
                value={rootDomain}
                onChange={(e) => setRootDomain(e.target.value)}
                placeholder="zapstore.com.br"
                className="font-mono text-xs"
              />
            </Field>

            <Field label="E-mail oficial de suporte">
              <Input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="suporte@zapstore.com.br"
              />
            </Field>

            <Field label="WhatsApp de suporte">
              <Input
                value={supportWhatsapp}
                onChange={(e) => setSupportWhatsapp(e.target.value)}
                placeholder="(11) 99999-9999"
              />
            </Field>

            <Field label="Dias padrão de avaliação (trial)">
              <Input
                type="number"
                min={0}
                max={365}
                value={defaultTrialDays}
                onChange={(e) => setDefaultTrialDays(Number(e.target.value))}
              />
            </Field>

            <Field label="Plano padrão para novos cadastros">
              <Select
                value={defaultPlanCode}
                onChange={(e) => setDefaultPlanCode(e.target.value as PlanCode)}
              >
                <option value="free">Gratuito</option>
                <option value="starter">Starter</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </Select>
            </Field>

            <Field label="Modelo de cobrança">
              <Select
                value={billingMode}
                onChange={(e) => setBillingMode(e.target.value as PlatformBillingMode)}
              >
                <option value="manual">Manual (aprovação administrativa)</option>
                <option value="hybrid">Híbrido (manual + automático)</option>
                <option value="automated">Automático (gateway integrado)</option>
              </Select>
            </Field>

            <Field label="URL dos Termos de Uso (opcional)">
              <Input
                type="url"
                value={termsUrl}
                onChange={(e) => setTermsUrl(e.target.value)}
                placeholder="https://zapstore.com.br/termos"
              />
            </Field>

            <Field label="URL da Política de Privacidade (opcional)">
              <Input
                type="url"
                value={privacyUrl}
                onChange={(e) => setPrivacyUrl(e.target.value)}
                placeholder="https://zapstore.com.br/privacidade"
              />
            </Field>
          </div>

          <div className="pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-start gap-3 p-4 rounded-xl border border-gray-200 bg-gray-50/60 cursor-pointer">
              <input
                type="checkbox"
                checked={allowSelfServiceSignup}
                onChange={(e) => setAllowSelfServiceSignup(e.target.checked)}
                className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <p className="text-sm font-semibold text-gray-900">Permitir autocadastro público</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Habilita a rota /cadastrar-loja para empresas criarem sua própria loja.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50/50 cursor-pointer">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="mt-0.5 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
              />
              <div>
                <p className="text-sm font-semibold text-amber-900">Modo de manutenção</p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Sinaliza janela de manutenção programada na configuração global da plataforma.
                </p>
              </div>
            </label>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-gray-400">
              {record ? `Última atualização: ${formatDateTimeBr(record.updated_at)}` : ''}
            </p>
            <Button type="submit" disabled={saving || loading} className="w-full sm:w-auto">
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Salvar configurações globais'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

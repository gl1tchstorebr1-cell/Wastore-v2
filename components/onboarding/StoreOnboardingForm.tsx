import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
  Store,
  XCircle,
} from 'lucide-react';
import type {
  OnboardingPlanCatalogItem,
  PlanCode,
  SlugAvailabilityResult,
  StoreOnboardingInput,
  StoreSegment,
} from '@shared';
import {
  STORE_SEGMENT_LABELS,
  STORE_SEGMENTS,
  normalizeSlug,
  validateStoreOnboardingInput,
} from '@validation';
import { Button, Field, Input, Select } from '../admin/AdminUI';
import { ApiClientError } from '../../src/services/api/errors';
import { frontendOnboardingService } from '../../src/services/onboarding/onboardingService';

export interface StoreOnboardingFormProps {
  mode: 'self_service' | 'manual';
  defaultEmail?: string;
  defaultResponsibleName?: string;
  defaultPhone?: string;
  defaultPlanCode?: PlanCode;
  submitLabel?: string;
  onSubmit: (payload: StoreOnboardingInput) => Promise<void>;
}

const DEFAULT_PLANS: OnboardingPlanCatalogItem[] = [
  {
    code: 'free',
    name: 'Gratuito',
    description: 'Catálogo digital e pedidos via WhatsApp para começar sem custo.',
    monthlyPriceCents: 0,
    isPaid: false,
    trialDays: 0,
    highlights: ['Catálogo público', 'Pedidos WhatsApp'],
  },
  {
    code: 'starter',
    name: 'Starter',
    description: 'Avaliação de 14 dias com configuração guiada e gestão de equipe.',
    monthlyPriceCents: 4990,
    isPaid: true,
    trialDays: 14,
    highlights: ['14 dias de avaliação', 'Recursos pagos bloqueados até assinatura'],
  },
  {
    code: 'pro',
    name: 'Pro',
    description: 'Operação completa com domínio personalizado após confirmação da assinatura.',
    monthlyPriceCents: 9990,
    isPaid: true,
    trialDays: 14,
    highlights: ['14 dias de avaliação', 'Domínio próprio após assinatura'],
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    description: 'Estrutura para operações maiores com implantação assistida.',
    monthlyPriceCents: 24990,
    isPaid: true,
    trialDays: 14,
    highlights: ['Implantação assistida', 'Limites expandidos após assinatura'],
  },
];

function formatPrice(cents: number): string {
  if (cents === 0) return 'Grátis';
  return `R$ ${(cents / 100).toFixed(2).replace('.', ',')}/mês`;
}

export const StoreOnboardingForm: React.FC<StoreOnboardingFormProps> = ({
  mode,
  defaultEmail = '',
  defaultResponsibleName = '',
  defaultPhone = '',
  defaultPlanCode = 'starter',
  submitLabel,
  onSubmit,
}) => {
  const [plans, setPlans] = useState<OnboardingPlanCatalogItem[]>(DEFAULT_PLANS);
  const [commercialName, setCommercialName] = useState('');
  const [responsibleName, setResponsibleName] = useState(defaultResponsibleName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState(defaultPhone);
  const [businessDocument, setBusinessDocument] = useState('');
  const [segment, setSegment] = useState<StoreSegment>('alimentacao');
  const [storeName, setStoreName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [selectedPlanCode, setSelectedPlanCode] = useState<PlanCode>(defaultPlanCode);
  const [initialStatus, setInitialStatus] = useState<'pending_setup' | 'trial'>(
    mode === 'manual' ? 'pending_setup' : 'trial'
  );

  const [slugCheck, setSlugCheck] = useState<SlugAvailabilityResult | null>(null);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const slugDebounceRef = useRef<number | null>(null);

  useEffect(() => {
    frontendOnboardingService
      .getPlanCatalog()
      .then((catalog) => {
        if (catalog.length > 0) setPlans(catalog);
      })
      .catch(() => {
        // Mantém fallback estático se offline
      });
  }, []);

  useEffect(() => {
    if (defaultEmail && !email) setEmail(defaultEmail);
  }, [defaultEmail, email]);

  useEffect(() => {
    if (defaultResponsibleName && !responsibleName) setResponsibleName(defaultResponsibleName);
  }, [defaultResponsibleName, responsibleName]);

  useEffect(() => {
    if (defaultPhone && !phone) setPhone(defaultPhone);
  }, [defaultPhone, phone]);

  useEffect(() => {
    if (defaultPlanCode) setSelectedPlanCode(defaultPlanCode);
  }, [defaultPlanCode]);

  // Verifica disponibilidade do slug em tempo real com debounce
  useEffect(() => {
    if (slugDebounceRef.current) {
      window.clearTimeout(slugDebounceRef.current);
    }

    const normalized = normalizeSlug(slug);
    if (!normalized || normalized.length < 3) {
      setSlugCheck(null);
      setCheckingSlug(false);
      return;
    }

    setCheckingSlug(true);
    slugDebounceRef.current = window.setTimeout(async () => {
      try {
        const result = await frontendOnboardingService.checkSlugAvailability(normalized);
        setSlugCheck(result);
      } catch {
        setSlugCheck(null);
      } finally {
        setCheckingSlug(false);
      }
    }, 350);

    return () => {
      if (slugDebounceRef.current) {
        window.clearTimeout(slugDebounceRef.current);
      }
    };
  }, [slug]);

  const handleStoreNameChange = (value: string) => {
    setStoreName(value);
    if (!slugManuallyEdited) {
      setSlug(normalizeSlug(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugManuallyEdited(true);
    setSlug(normalizeSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const payload: StoreOnboardingInput = {
      commercialName,
      responsibleName,
      email,
      phone,
      businessDocument: businessDocument.trim() || null,
      segment,
      storeName,
      slug,
      selectedPlanCode,
      initialStatus,
    };

    const validation = validateStoreOnboardingInput(payload);
    if (!validation.valid) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.errors[0] || 'Verifique os campos destacados.');
      return;
    }

    if (slugCheck && !slugCheck.available) {
      setFieldErrors((prev) => ({
        ...prev,
        slug:
          slugCheck.reason === 'reserved'
            ? 'Este slug é reservado pela plataforma.'
            : 'Este slug já está em uso. Escolha outro ou clique em uma sugestão.',
      }));
      setFormError('Escolha um slug disponível antes de continuar.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFormError(err.message);
        const details = err.details as { fieldErrors?: Record<string, string> } | undefined;
        if (details?.fieldErrors) {
          setFieldErrors(details.fieldErrors);
        }
      } else {
        setFormError(
          err instanceof Error ? err.message : 'Não foi possível concluir o cadastro do estabelecimento.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPlan = plans.find((p) => p.code === selectedPlanCode);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      {/* Bloco 1: Dados comerciais e do responsável */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
          1. Dados comerciais e responsável
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Nome comercial *" hint={fieldErrors.commercialName}>
            <Input
              required
              value={commercialName}
              onChange={(e) => {
                setCommercialName(e.target.value);
                if (!storeName) handleStoreNameChange(e.target.value);
              }}
              placeholder="Ex.: Loja Exemplo Comércio LTDA"
            />
          </Field>

          <Field label="Nome do responsável *" hint={fieldErrors.responsibleName}>
            <Input
              required
              value={responsibleName}
              onChange={(e) => setResponsibleName(e.target.value)}
              placeholder="Nome completo do proprietário"
            />
          </Field>

          <Field
            label={mode === 'manual' ? 'E-mail do proprietário *' : 'E-mail de contato *'}
            hint={
              fieldErrors.email ||
              (mode === 'manual'
                ? 'Se ainda não tiver conta, geraremos um convite seguro de ativação para este e-mail.'
                : undefined)
            }
          >
            <Input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="proprietario@empresa.com.br"
            />
          </Field>

          <Field label="Telefone / WhatsApp *" hint={fieldErrors.phone}>
            <Input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(11) 99999-9999"
            />
          </Field>

          <Field
            label="CPF ou CNPJ (opcional)"
            hint={fieldErrors.businessDocument || 'Validado automaticamente para evitar duplicidade.'}
          >
            <Input
              value={businessDocument}
              onChange={(e) => setBusinessDocument(e.target.value)}
              placeholder="00.000.000/0001-00 ou 000.000.000-00"
            />
          </Field>

          <Field label="Segmento *" hint={fieldErrors.segment}>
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
        </div>
      </div>

      {/* Bloco 2: Identificação da loja e slug */}
      <div className="space-y-4 pt-2 border-t border-gray-100">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
          2. Identificação do estabelecimento e endereço
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Nome identificador da loja *" hint={fieldErrors.storeName}>
            <Input
              required
              value={storeName}
              onChange={(e) => handleStoreNameChange(e.target.value)}
              placeholder="Ex.: Loja Exemplo Centro"
            />
          </Field>

          <Field label="Slug único da loja *" hint={fieldErrors.slug}>
            <div className="relative">
              <Input
                required
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="loja-exemplo-centro"
                className="pr-10 font-mono text-xs"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {checkingSlug && <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />}
                {!checkingSlug && slugCheck?.available && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                )}
                {!checkingSlug && slugCheck && !slugCheck.available && (
                  <XCircle className="w-4 h-4 text-red-500" />
                )}
              </div>
            </div>

            {slugCheck && !checkingSlug && (
              <div className="mt-1.5 space-y-1.5">
                {slugCheck.available ? (
                  <p className="text-[11px] font-medium text-emerald-700">
                    Slug disponível: <span className="font-mono">/{slugCheck.normalizedSlug}</span>
                  </p>
                ) : (
                  <p className="text-[11px] font-medium text-red-600">
                    {slugCheck.reason === 'reserved'
                      ? 'Slug reservado pelo sistema.'
                      : slugCheck.reason === 'already_taken'
                        ? 'Este slug já está em uso.'
                        : 'Use de 3 a 63 caracteres (letras minúsculas, números e hífens).'}
                  </p>
                )}

                {slugCheck.suggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-gray-500">Sugestões:</span>
                    {slugCheck.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => handleSlugChange(suggestion)}
                        className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-mono font-semibold transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Field>
        </div>
      </div>

      {/* Bloco 3: Plano selecionado e estado inicial */}
      <div className="space-y-4 pt-2 border-t border-gray-100">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
            3. Plano e estado inicial
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">
            <Lock className="w-3 h-3" />
            Sem cobrança nesta etapa — recursos pagos bloqueados até confirmação
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {plans.map((plan) => {
            const active = selectedPlanCode === plan.code;
            return (
              <button
                key={plan.code}
                type="button"
                onClick={() => setSelectedPlanCode(plan.code)}
                className={`text-left p-3.5 rounded-xl border transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-100'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-gray-900">{plan.name}</span>
                  {active && <Sparkles className="w-3.5 h-3.5 text-blue-600" />}
                </div>
                <p className="text-xs font-semibold text-blue-700 mt-0.5">
                  {formatPrice(plan.monthlyPriceCents)}
                </p>
                <p className="text-[11px] text-gray-500 mt-1.5 leading-snug">{plan.description}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <Field
            label="Estado inicial da loja"
            hint={
              mode === 'manual'
                ? 'Se o proprietário ainda não tiver conta, a loja nasce em pending_setup aguardando ativação.'
                : 'Escolha iniciar em avaliação (trial) ou configuração inicial (pending_setup).'
            }
          >
            <Select
              value={initialStatus}
              onChange={(e) => setInitialStatus(e.target.value as 'pending_setup' | 'trial')}
            >
              <option value="trial">Avaliação gratuita (trial)</option>
              <option value="pending_setup">Configuração pendente (pending_setup)</option>
            </Select>
          </Field>

          {selectedPlan && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-xs text-gray-600 space-y-1">
              <p className="font-semibold text-gray-900">
                Política de ativação — Plano {selectedPlan.name}
              </p>
              <p>
                {selectedPlan.isPaid
                  ? `O estabelecimento será criado com recursos pagos desativados até a confirmação futura da assinatura (sem cobrança recorrente agora).`
                  : 'O estabelecimento iniciará no plano gratuito com recursos básicos liberados.'}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <Button
          type="submit"
          disabled={submitting || checkingSlug}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Criando estabelecimento...
            </>
          ) : (
            <>
              <Store className="w-4 h-4" />
              {submitLabel ||
                (mode === 'manual'
                  ? 'Cadastrar estabelecimento para cliente'
                  : 'Criar meu estabelecimento')}
            </>
          )}
        </Button>
      </div>
    </form>
  );
};

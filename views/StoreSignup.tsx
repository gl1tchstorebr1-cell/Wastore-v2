import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Store,
  UserPlus,
} from 'lucide-react';
import type { PlanCode, StoreOnboardingInput, StoreOnboardingResult } from '@shared';
import { Button, Card, Field, Input } from '../components/admin/AdminUI';
import { StoreOnboardingForm } from '../components/onboarding/StoreOnboardingForm';
import { useAuth } from '../src/contexts/AuthContext';
import { useStoreContext } from '../src/contexts/StoreContext';
import { frontendOnboardingService } from '../src/services/onboarding/onboardingService';

const VALID_PLAN_CODES: readonly PlanCode[] = ['free', 'starter', 'pro', 'enterprise'];
const PLAN_LABELS: Record<PlanCode, string> = {
  free: 'Gratuito (R$ 0/mês)',
  starter: 'Starter (14 dias de avaliação)',
  pro: 'Pro (14 dias de avaliação)',
  enterprise: 'Enterprise (implantação assistida)',
};

/**
 * MODELO 2 — CADASTRO AUTOMÁTICO (Self-Service).
 * O cliente cria sua conta (ou entra se já possuir conta) e cadastra seu próprio estabelecimento.
 */
export const StoreSignup: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedPlanCode = useMemo<PlanCode | null>(() => {
    const raw = searchParams.get('plano')?.trim().toLowerCase();
    if (!raw) return null;
    return (VALID_PLAN_CODES as readonly string[]).includes(raw) ? (raw as PlanCode) : null;
  }, [searchParams]);
  const initialPlanCode: PlanCode = requestedPlanCode ?? 'starter';
  const {
    authMode,
    accessContext,
    accessToken,
    isSupabaseAuthAvailable,
    signUp,
    signIn,
    refreshAccessContext,
    selectActiveStore,
  } = useAuth();
  const user = accessContext?.user ?? null;
  const { refreshStoreContext } = useStoreContext();

  const [accountTab, setAccountTab] = useState<'signup' | 'signin'>('signup');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<StoreOnboardingResult | null>(null);

  const isSignedInSupabase = authMode === 'supabase' && Boolean(accessToken) && Boolean(user);

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);

    if (accountTab === 'signup' && password.length < 6) {
      setAuthError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setAuthSubmitting(true);
    try {
      if (accountTab === 'signup') {
        const res = await signUp(email, password, fullName, phone);
        if (res.needsEmailConfirmation) {
          setAuthInfo(
            'Conta criada! Confirme o link enviado ao seu e-mail e depois faça login abaixo para finalizar o cadastro da sua loja.'
          );
          setAccountTab('signin');
        }
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Não foi possível autenticar sua conta.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCreateStore = async (payload: StoreOnboardingInput) => {
    if (!accessToken) {
      throw new Error('Faça login com sua conta para concluir o cadastro do estabelecimento.');
    }
    const result = await frontendOnboardingService.createStoreSelfService(accessToken, payload);
    await refreshAccessContext();
    selectActiveStore(result.store.id);
    await refreshStoreContext();
    setCreatedResult(result);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-5 sm:py-8 px-3 sm:px-4">
      <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar à página inicial
          </button>
          <div className="flex items-center gap-4 text-xs">
            <Link
              to="/admin/login"
              className="font-semibold text-gray-600 hover:text-blue-700 transition-colors"
            >
              Já tenho conta
            </Link>
            <Link
              to="/suporte"
              className="font-semibold text-gray-500 hover:text-gray-900 transition-colors"
            >
              Suporte
            </Link>
          </div>
        </div>

        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-700 text-white mx-auto flex items-center justify-center shadow-md">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Cadastre seu estabelecimento</h1>
          <p className="text-sm text-gray-500 max-w-xl mx-auto">
            Crie sua conta e configure sua loja em poucos minutos. O servidor valida o slug, cria as
            configurações iniciais e vincula você como proprietário com total isolamento de dados.
          </p>
          {requestedPlanCode && (
            <p className="pt-2 text-xs font-medium text-blue-700">
              Plano selecionado: <strong>{PLAN_LABELS[requestedPlanCode]}</strong> — você pode confirmar ou alterar na etapa 2.
            </p>
          )}
        </div>

        {/* Stepper visual */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 max-w-md mx-auto">
          <div
            className={`rounded-xl border px-2.5 sm:px-3.5 py-2.5 text-xs font-semibold flex items-center gap-1.5 sm:gap-2 ${
              isSignedInSupabase
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-blue-300 bg-blue-50 text-blue-800'
            }`}
          >
            {isSignedInSupabase ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <UserPlus className="w-4 h-4 text-blue-600 shrink-0" />
            )}
            <span className="truncate">1. Sua conta</span>
          </div>
          <div
            className={`rounded-xl border px-2.5 sm:px-3.5 py-2.5 text-xs font-semibold flex items-center gap-1.5 sm:gap-2 ${
              createdResult
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : isSignedInSupabase
                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                  : 'border-gray-200 bg-white text-gray-400'
            }`}
          >
            {createdResult ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Store className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">2. Dados da loja</span>
          </div>
        </div>

        {createdResult ? (
          <Card className="p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-gray-900">Estabelecimento criado com sucesso</h2>
              <p className="text-sm text-gray-600">
                <strong>{createdResult.store.name}</strong> (
                <span className="font-mono">/{createdResult.store.slug}</span>) está pronto no estado{' '}
                <strong>{createdResult.store.status}</strong>.
              </p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs text-blue-800 text-left max-w-lg mx-auto space-y-1">
              <p className="font-semibold">Status do plano e segurança:</p>
              <p>{createdResult.planNotice}</p>
            </div>
            <div className="flex justify-center gap-3">
              <Button onClick={() => navigate('/admin', { replace: true })}>
                Acessar painel da minha loja
              </Button>
            </div>
          </Card>
        ) : !isSignedInSupabase ? (
          <Card className="p-4 sm:p-8 max-w-lg mx-auto space-y-5">
            {!isSupabaseAuthAvailable && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Supabase Auth não configurado no ambiente do navegador.</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-gray-100">
              <button
                type="button"
                onClick={() => {
                  setAccountTab('signup');
                  setAuthError(null);
                }}
                className={`min-h-[42px] py-2 rounded-lg text-xs font-semibold transition-colors ${
                  accountTab === 'signup'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                Criar nova conta
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountTab('signin');
                  setAuthError(null);
                }}
                className={`min-h-[42px] py-2 rounded-lg text-xs font-semibold transition-colors ${
                  accountTab === 'signin'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                Já tenho conta
              </button>
            </div>

            {authError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {authInfo && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authInfo}</span>
              </div>
            )}

            <form onSubmit={handleAccountSubmit} className="space-y-4">
              {accountTab === 'signup' && (
                <>
                  <Field label="Nome do responsável *">
                    <Input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Seu nome completo"
                    />
                  </Field>
                  <Field label="Telefone / WhatsApp *">
                    <Input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                    />
                  </Field>
                </>
              )}
              <Field label="E-mail *">
                <Input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@empresa.com.br"
                />
              </Field>
              <Field label="Senha *">
                <Input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </Field>

              <Button
                type="submit"
                disabled={authSubmitting || !isSupabaseAuthAvailable}
                className="w-full inline-flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                {authSubmitting
                  ? 'Validando...'
                  : accountTab === 'signup'
                    ? 'Criar conta e continuar'
                    : 'Entrar e continuar'}
              </Button>
            </form>
          </Card>
        ) : (
          <Card className="p-4 sm:p-8 space-y-5">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-800 flex items-center justify-between flex-wrap gap-2">
              <span>
                Autenticado como <strong>{user?.fullName || user?.email}</strong> ({user?.email}).
              </span>
              <span className="font-semibold">Você será associado como Proprietário da Loja</span>
            </div>

            <StoreOnboardingForm
              mode="self_service"
              defaultEmail={user?.email || ''}
              defaultResponsibleName={user?.fullName || fullName}
              defaultPhone={user?.phone || phone}
              defaultPlanCode={initialPlanCode}
              onSubmit={handleCreateStore}
            />
          </Card>
        )}

        <footer className="pt-2 text-center text-xs text-gray-500 space-y-1.5">
          <p>
            Ao prosseguir com o cadastro, você concorda com os{' '}
            <Link to="/termos" className="font-semibold text-gray-700 hover:text-blue-700 underline underline-offset-2">
              Termos de Uso
            </Link>{' '}
            e a{' '}
            <Link to="/privacidade" className="font-semibold text-gray-700 hover:text-blue-700 underline underline-offset-2">
              Política de Privacidade (LGPD)
            </Link>
            .
          </p>
          <p className="text-[11px] text-gray-400">
            Dúvidas no cadastro?{' '}
            <Link to="/suporte" className="font-medium text-gray-600 hover:text-blue-700">
              Acesse a Central de Suporte
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
};

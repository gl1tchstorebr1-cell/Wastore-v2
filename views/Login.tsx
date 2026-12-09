import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Lock, Mail, ShieldCheck, Store, UserPlus } from 'lucide-react';
import { webEnv } from '../src/config/env';
import { useAuth } from '../src/contexts/AuthContext';
import { sanitizeStoreLogoUrl, useAppContext } from '../store';
import { frontendBrandingService } from '../src/services/branding/brandingService';
import { Card, Button, Input, Field } from '../components/admin/AdminUI';

type LoginMode = 'signin' | 'signup' | 'forgot' | 'legacy';

export const Login: React.FC = () => {
  const {
    isAuthenticated,
    isInitializing,
    isLoadingAccess,
    isSupabaseAuthAvailable,
    authMode,
    accessContext,
    accessError,
    signIn,
    signUp,
    signOut,
    requestPasswordReset,
    loginLegacy,
  } = useAuth();
  const { settings } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();

  const [publicBrand, setPublicBrand] = useState<{
    name: string;
    logoUrl: string | null;
    primaryColor: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    frontendBrandingService
      .resolvePublicStoreCurrent()
      .then((res) => {
        if (!active || !res?.identity) return;
        setPublicBrand({
          name: res.identity.commercialName || res.identity.storeName,
          logoUrl: sanitizeStoreLogoUrl(res.identity.logoUrl),
          primaryColor: res.identity.primaryColor || '#2563eb',
        });
      })
      .catch(() => {
        // Fallback silencioso para configurações locais/env
      });
    return () => {
      active = false;
    };
  }, []);

  const brandName =
    publicBrand?.name ||
    webEnv.storeName ||
    settings.name ||
    webEnv.appBrandName ||
    'Painel da Loja';
  const brandLogoUrl = publicBrand?.logoUrl || sanitizeStoreLogoUrl(settings.logoUrl);
  const brandPrimaryColor = publicBrand?.primaryColor || settings.primaryColor || '#2563eb';

  const fromState = (location.state as { from?: string } | null)?.from;
  const fromPath =
    typeof fromState === 'string' &&
    fromState.startsWith('/') &&
    !fromState.startsWith('/admin/login')
      ? fromState
      : null;

  const [mode, setMode] = useState<LoginMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [legacyUser, setLegacyUser] = useState('');
  const [legacyPass, setLegacyPass] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const resolvePostLoginPath = useCallback((): string => {
    if (fromPath?.startsWith('/admin')) {
      return fromPath;
    }
    return '/admin';
  }, [fromPath]);

  useEffect(() => {
    if (isInitializing || isLoadingAccess || !isAuthenticated) {
      return;
    }

    if (authMode !== 'supabase') {
      return;
    }

    if (accessError || !accessContext) {
      return;
    }

    navigate(resolvePostLoginPath(), { replace: true });
  }, [
    isAuthenticated,
    isInitializing,
    isLoadingAccess,
    authMode,
    accessContext,
    accessError,
    navigate,
    resolvePostLoginPath,
  ]);

  const allowLegacyAuth = webEnv.allowLegacyLocalAuth;

  const switchMode = (nextMode: LoginMode) => {
    if (nextMode === 'legacy' && !allowLegacyAuth) return;
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSupabaseSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      const ctx = await signIn(email, password);
      if (ctx) {
        navigate(resolvePostLoginPath(), { replace: true });
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSupabaseSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    if (password.length < 6) {
      setErrorMessage('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await signUp(email, password, fullName, phone);
      if (result.needsEmailConfirmation) {
        setSuccessMessage(
          'Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.'
        );
        setMode('signin');
      } else if (result.accessContext) {
        navigate(resolvePostLoginPath(), { replace: true });
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSuccessMessage(
        'Se o e-mail estiver cadastrado, enviamos um link seguro de recuperação de senha.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível solicitar a recuperação de senha.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLegacySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!allowLegacyAuth) {
      setErrorMessage('O acesso local legado está desativado neste ambiente.');
      return;
    }
    if (loginLegacy(legacyUser, legacyPass)) {
      navigate('/admin', { replace: true });
    } else {
      setErrorMessage('Credenciais locais inválidas.');
    }
  };

  const displayedError = errorMessage || accessError;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-3 sm:p-4 gap-5">
      <Card className="p-5 sm:p-8 w-full max-w-md shadow-xl animate-in zoom-in-95 duration-300">
        <div className="text-center mb-6">
          {brandLogoUrl ? (
            <img
              src={brandLogoUrl}
              alt={brandName}
              className="w-14 h-14 mx-auto mb-4 object-contain"
            />
          ) : (
            <div
              className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg overflow-hidden"
              style={{ backgroundColor: brandPrimaryColor }}
            >
              <Store className="w-7 h-7 text-white" />
            </div>
          )}
          <h1 className="text-xl font-bold text-gray-900">{brandName}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {mode === 'signin' && 'Acesse o painel com sua conta'}
            {mode === 'signup' && 'Crie sua conta de usuário'}
            {mode === 'forgot' && 'Recuperação de senha'}
            {mode === 'legacy' && 'Acesso local legado (temporário)'}
          </p>
        </div>

        {!isSupabaseAuthAvailable && mode !== 'legacy' && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Supabase Auth não configurado no frontend. Utilize o acesso local legado ou configure
              VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.
            </span>
          </div>
        )}

        {displayedError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayedError}</span>
            </div>
            {isAuthenticated && accessError && (
              <button
                type="button"
                onClick={() => void signOut()}
                className="text-xs font-semibold text-red-800 underline hover:text-red-900"
              >
                Encerrar sessão atual
              </button>
            )}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {mode === 'signin' && (
          <form onSubmit={handleSupabaseSignIn} className="space-y-4">
            <Field label="E-mail">
              <Input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@suaempresa.com"
              />
            </Field>
            <Field label="Senha">
              <Input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
            <div className="flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="min-h-[40px] inline-flex items-center font-semibold text-blue-600 hover:text-blue-800 transition-colors"
              >
                Esqueci minha senha
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="min-h-[40px] inline-flex items-center font-semibold text-gray-600 hover:text-gray-900 transition-colors"
              >
                Criar conta
              </button>
            </div>
            <Button
              type="submit"
              disabled={submitting || !isSupabaseAuthAvailable}
              className="w-full mt-2 inline-flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting ? 'Autenticando...' : 'Entrar no painel'}
            </Button>
          </form>
        )}

        {mode === 'signup' && (
          <form onSubmit={handleSupabaseSignUp} className="space-y-4">
            <Field label="Nome completo">
              <Input
                required
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Seu nome"
              />
            </Field>
            <Field label="Telefone (opcional)">
              <Input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-9999"
              />
            </Field>
            <Field label="E-mail">
              <Input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@suaempresa.com"
              />
            </Field>
            <Field label="Senha (mínimo 6 caracteres)">
              <Input
                required
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
            <Button
              type="submit"
              disabled={submitting || !isSupabaseAuthAvailable}
              className="w-full mt-2 inline-flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              {submitting ? 'Criando conta...' : 'Criar conta'}
            </Button>
            <div className="text-center">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800"
              >
                Já tenho uma conta — voltar ao login
              </button>
            </div>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <Field label="E-mail cadastrado">
              <Input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@suaempresa.com"
              />
            </Field>
            <Button
              type="submit"
              disabled={submitting || !isSupabaseAuthAvailable}
              className="w-full mt-2 inline-flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4" />
              {submitting ? 'Enviando link...' : 'Enviar link de recuperação'}
            </Button>
            <div className="text-center">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800"
              >
                Voltar para o login
              </button>
            </div>
          </form>
        )}

        {allowLegacyAuth && mode === 'legacy' && (
          <form onSubmit={handleLegacySubmit} className="space-y-4">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
              Acesso local mantido temporariamente apenas em desenvolvimento durante a transição para o Supabase Auth.
            </div>
            <Field label="Usuário local">
              <Input
                required
                type="text"
                value={legacyUser}
                onChange={(e) => setLegacyUser(e.target.value)}
                placeholder="admin"
              />
            </Field>
            <Field label="Senha local">
              <Input
                required
                type="password"
                value={legacyPass}
                onChange={(e) => setLegacyPass(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
            <Button type="submit" className="w-full mt-2 inline-flex items-center justify-center gap-2">
              <Lock className="w-4 h-4" />
              Entrar no modo legado
            </Button>
            <div className="text-center">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800"
              >
                Usar login oficial (Supabase Auth)
              </button>
            </div>
          </form>
        )}

        {allowLegacyAuth && mode !== 'legacy' && (
          <div className="mt-6 pt-5 border-t border-gray-100 flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => switchMode('legacy')}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Usar acesso local legado (temporário)
            </button>
          </div>
        )}
      </Card>

      <nav
        aria-label="Links institucionais e legais"
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-gray-500"
      >
        <Link to="/" className="hover:text-blue-700 transition-colors">
          Voltar para a loja
        </Link>
        <span aria-hidden="true" className="text-gray-300">·</span>
        <Link to="/termos" className="hover:text-blue-700 transition-colors">
          Termos de Uso
        </Link>
        <span aria-hidden="true" className="text-gray-300">·</span>
        <Link to="/privacidade" className="hover:text-blue-700 transition-colors">
          Privacidade
        </Link>
      </nav>
    </div>
  );
};

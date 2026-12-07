import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Store,
  UserPlus,
} from 'lucide-react';
import type { StoreOwnerInvitationPreview } from '@shared';
import { Button, Card, Field, Input } from '../components/admin/AdminUI';
import { useAuth } from '../src/contexts/AuthContext';
import { useStoreContext } from '../src/contexts/StoreContext';
import { frontendOnboardingService } from '../src/services/onboarding/onboardingService';

/**
 * Fluxo seguro de ativação do proprietário via convite gerado no cadastro manual.
 * Rota: /ativar-loja?token=<token>
 */
export const ActivateStoreInvite: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token')?.trim() || '';

  const {
    authMode,
    accessContext,
    accessToken,
    isSupabaseAuthAvailable,
    signUp,
    signIn,
    signOut,
    refreshAccessContext,
    selectActiveStore,
  } = useAuth();
  const user = accessContext?.user ?? null;
  const { refreshStoreContext } = useStoreContext();

  const [preview, setPreview] = useState<StoreOwnerInvitationPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [authTab, setAuthTab] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);

  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [activatedStoreName, setActivatedStoreName] = useState<string | null>(null);

  const isSignedInSupabase = authMode === 'supabase' && Boolean(accessToken) && Boolean(user);

  useEffect(() => {
    if (!token) {
      setLoadingPreview(false);
      setPreviewError('Link de ativação incompleto ou sem token.');
      return;
    }

    let mounted = true;
    setLoadingPreview(true);
    setPreviewError(null);
    frontendOnboardingService
      .getInvitationPreview(token)
      .then((data) => {
        if (mounted) setPreview(data);
      })
      .catch((err) => {
        if (mounted) {
          setPreviewError(
            err instanceof Error ? err.message : 'Convite inválido ou não encontrado.'
          );
        }
      })
      .finally(() => {
        if (mounted) setLoadingPreview(false);
      });

    return () => {
      mounted = false;
    };
  }, [token]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);
    setAuthSubmitting(true);
    try {
      if (authTab === 'signup') {
        if (password.length < 6) {
          setAuthError('A senha deve ter pelo menos 6 caracteres.');
          return;
        }
        const res = await signUp(email, password, preview?.responsibleName || 'Proprietário');
        if (res.needsEmailConfirmation) {
          setAuthInfo(
            'Conta criada! Confirme seu e-mail e volte para esta página para concluir a ativação da loja.'
          );
          setAuthTab('signin');
        }
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Erro ao autenticar sua conta.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAccept = async () => {
    if (!accessToken || !token) return;
    setAcceptError(null);
    setAccepting(true);
    try {
      const result = await frontendOnboardingService.acceptInvitation(accessToken, token);
      await refreshAccessContext();
      selectActiveStore(result.store.id);
      await refreshStoreContext();
      setActivatedStoreName(result.store.name);
    } catch (err) {
      setAcceptError(
        err instanceof Error ? err.message : 'Não foi possível ativar o estabelecimento.'
      );
    } finally {
      setAccepting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-3 sm:p-4">
      <Card className="p-5 sm:p-8 w-full max-w-lg shadow-xl space-y-5">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-700 text-white mx-auto flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Ativação de Estabelecimento</h1>
          <p className="text-xs text-gray-500">
            Convite seguro de uso único emitido pela plataforma
          </p>
        </div>

        {loadingPreview ? (
          <div className="py-8 flex flex-col items-center gap-2 text-sm text-gray-500">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            <span>Validando convite...</span>
          </div>
        ) : previewError || !preview ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 space-y-3 text-center">
            <AlertCircle className="w-6 h-6 mx-auto text-red-600" />
            <p>{previewError || 'Convite inválido.'}</p>
            <Button variant="secondary" onClick={() => navigate('/admin/login')}>
              Ir para o login
            </Button>
          </div>
        ) : activatedStoreName ? (
          <div className="text-center space-y-4 py-2">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-gray-900">Estabelecimento ativado!</h2>
              <p className="text-sm text-gray-600">
                Você agora é o proprietário oficial de <strong>{activatedStoreName}</strong>.
              </p>
            </div>
            <Button onClick={() => navigate('/admin', { replace: true })} className="w-full">
              Acessar painel administrativo
            </Button>
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 sm:p-4 text-xs space-y-2">
              <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-0.5">
                <span className="text-gray-500">Estabelecimento:</span>
                <span className="font-bold text-gray-900 break-words">{preview.storeName}</span>
              </div>
              <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-0.5">
                <span className="text-gray-500">Endereço:</span>
                <span className="font-mono font-semibold text-gray-800 break-all">/{preview.storeSlug}</span>
              </div>
              <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-0.5">
                <span className="text-gray-500">Responsável:</span>
                <span className="font-semibold text-gray-800 break-words">{preview.responsibleName}</span>
              </div>
              <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-0.5">
                <span className="text-gray-500">E-mail convidado:</span>
                <span className="font-mono text-gray-800 break-all">{preview.maskedEmail}</span>
              </div>
            </div>

            {preview.status !== 'pending' || preview.isExpired ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 text-center space-y-2">
                <p className="font-semibold">
                  {preview.status === 'accepted'
                    ? 'Este convite já foi utilizado.'
                    : preview.status === 'revoked'
                      ? 'Este convite foi revogado.'
                      : 'Este convite expirou. Solicite um novo link à plataforma.'}
                </p>
                <Button variant="secondary" onClick={() => navigate('/admin/login')}>
                  Ir para o login
                </Button>
              </div>
            ) : !isSignedInSupabase ? (
              <div className="space-y-4">
                <p className="text-xs text-gray-600 text-center">
                  Crie ou acesse sua conta usando exatamente o e-mail convidado ({preview.maskedEmail})
                  para ativar a titularidade da loja.
                </p>

                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-gray-100">
                  <button
                    type="button"
                    onClick={() => setAuthTab('signup')}
                    className={`min-h-[42px] py-2 rounded-lg text-xs font-semibold ${
                      authTab === 'signup' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                    }`}
                  >
                    Criar conta
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('signin')}
                    className={`min-h-[42px] py-2 rounded-lg text-xs font-semibold ${
                      authTab === 'signin' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                    }`}
                  >
                    Entrar na minha conta
                  </button>
                </div>

                {authError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {authError}
                  </div>
                )}
                {authInfo && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
                    {authInfo}
                  </div>
                )}

                <form onSubmit={handleAuth} className="space-y-3">
                  <Field label="E-mail convidado *">
                    <Input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Digite o e-mail que recebeu o convite"
                    />
                  </Field>
                  <Field label="Senha *">
                    <Input
                      required
                      type="password"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </Field>
                  <Button
                    type="submit"
                    disabled={authSubmitting || !isSupabaseAuthAvailable}
                    className="w-full inline-flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    {authSubmitting
                      ? 'Validando...'
                      : authTab === 'signup'
                        ? 'Criar conta e continuar'
                        : 'Entrar e continuar'}
                  </Button>
                </form>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-blue-800">
                  Conectado como <strong>{user?.email}</strong>. Clique abaixo para confirmar a
                  ativação como proprietário da loja.
                </div>

                {acceptError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{acceptError}</span>
                  </div>
                )}

                <Button
                  onClick={() => void handleAccept()}
                  disabled={accepting}
                  className="w-full inline-flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {accepting ? 'Ativando estabelecimento...' : 'Confirmar e ativar minha loja'}
                </Button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-800"
                  >
                    Trocar de conta
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};

import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { getSupabaseClient, requireSupabaseClient } from '../../lib/supabase';

export interface SignInResult {
  session: Session;
  accessToken: string;
}

/**
 * Serviço de AUTENTICAÇÃO no frontend (exclusivamente Supabase Auth).
 * Nunca armazena senhas em localStorage nem aceita papéis enviados pelo formulário.
 */
export const frontendAuthService = {
  isConfigured(): boolean {
    return Boolean(getSupabaseClient());
  },

  async signInWithPassword(email: string, password: string): Promise<SignInResult> {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.session) {
      throw new Error(mapSupabaseAuthError(error?.message));
    }

    return {
      session: data.session,
      accessToken: data.session.access_token,
    };
  },

  async signUp(email: string, password: string, fullName: string, phone?: string): Promise<{
    needsEmailConfirmation: boolean;
    session: Session | null;
  }> {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        // Apenas metadados seguros de perfil — nunca envia role ou platform_owner
        data: {
          full_name: fullName.trim(),
          ...(phone?.trim() ? { phone: phone.trim() } : {}),
        },
      },
    });

    if (error) {
      throw new Error(mapSupabaseAuthError(error.message));
    }

    return {
      needsEmailConfirmation: !data.session,
      session: data.session ?? null,
    };
  },

  async signOut(): Promise<void> {
    const client = getSupabaseClient();
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) {
      throw new Error(mapSupabaseAuthError(error.message));
    }
  },

  async requestPasswordReset(email: string): Promise<void> {
    const client = requireSupabaseClient();
    const redirectTo =
      typeof window !== 'undefined'
        ? `${window.location.origin}/admin/reset-password`
        : undefined;

    const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    });

    if (error) {
      throw new Error(mapSupabaseAuthError(error.message));
    }
  },

  async updatePassword(newPassword: string): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(mapSupabaseAuthError(error.message));
    }
  },

  async restoreSession(): Promise<Session | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error) return null;
    return data.session ?? null;
  },

  subscribeAuthChanges(
    listener: (event: AuthChangeEvent, session: Session | null) => void
  ): () => void {
    const client = getSupabaseClient();
    if (!client) return () => undefined;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      listener(event, session);
    });
    return () => {
      data.subscription.unsubscribe();
    };
  },
};

function mapSupabaseAuthError(message?: string): string {
  if (!message) return 'Não foi possível concluir a autenticação.';
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha inválidos.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de acessar o painel.';
  }
  if (lower.includes('user already registered')) {
    return 'Já existe uma conta cadastrada com este e-mail.';
  }
  if (lower.includes('password should be at least')) {
    return 'A senha deve ter pelo menos 6 caracteres.';
  }
  if (lower.includes('rate limit')) {
    return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  }
  return message;
}

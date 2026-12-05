-- Migration 0010: Fase 4 — Super Admin (platform_settings + platform_audit_logs)
-- Cria configurações gerais globais da plataforma e histórico imutável de ações administrativas,
-- ambos protegidos por Row Level Security (RLS) exclusiva para platform_owner.

-- 1. Tabela singleton de configurações globais da plataforma
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT NOT NULL DEFAULT 'global',
  platform_name TEXT NOT NULL DEFAULT 'ZapStore SaaS',
  support_email TEXT,
  support_whatsapp TEXT,
  root_domain TEXT NOT NULL DEFAULT 'zapstore.app',
  default_trial_days INTEGER NOT NULL DEFAULT 14,
  allow_self_service_signup BOOLEAN NOT NULL DEFAULT TRUE,
  default_plan_code TEXT NOT NULL DEFAULT 'starter',
  billing_mode TEXT NOT NULL DEFAULT 'manual',
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  terms_url TEXT,
  privacy_url TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_platform_settings_singleton UNIQUE (singleton_key),
  CONSTRAINT chk_platform_settings_singleton CHECK (singleton_key = 'global'),
  CONSTRAINT chk_platform_settings_name CHECK (char_length(trim(platform_name)) BETWEEN 2 AND 120),
  CONSTRAINT chk_platform_settings_trial_days CHECK (default_trial_days BETWEEN 0 AND 365),
  CONSTRAINT chk_platform_settings_plan_code CHECK (default_plan_code IN ('free', 'starter', 'pro', 'enterprise')),
  CONSTRAINT chk_platform_settings_billing_mode CHECK (billing_mode IN ('manual', 'hybrid', 'automated'))
);

DROP TRIGGER IF EXISTS trg_platform_settings_set_updated_at ON public.platform_settings;
CREATE TRIGGER trg_platform_settings_set_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Seed inicial idempotente da configuração global
INSERT INTO public.platform_settings (singleton_key, platform_name, root_domain)
VALUES ('global', 'ZapStore SaaS', 'zapstore.app')
ON CONFLICT (singleton_key) DO NOTHING;

-- 2. Tabela imutável (append-only) de auditoria de ações administrativas do Super Admin
CREATE TABLE IF NOT EXISTS public.platform_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  target_label TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_platform_audit_logs_action CHECK (char_length(trim(action)) BETWEEN 3 AND 100),
  CONSTRAINT chk_platform_audit_logs_target_type CHECK (
    target_type IN ('store', 'user', 'store_member', 'platform_role', 'platform_settings', 'invitation')
  )
);

CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_created_at
  ON public.platform_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_actor
  ON public.platform_audit_logs (actor_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_target
  ON public.platform_audit_logs (target_type, target_id);

CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_action
  ON public.platform_audit_logs (action);

-- Trigger de imutabilidade: logs de auditoria nunca podem ser alterados ou apagados
CREATE OR REPLACE FUNCTION public.prevent_platform_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Registros em platform_audit_logs são imutáveis e não podem ser alterados ou removidos.'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_platform_audit_logs_immutable ON public.platform_audit_logs;
CREATE TRIGGER trg_platform_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.platform_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_platform_audit_log_mutation();

-- 3. Habilitação de RLS estrita (exclusivamente platform_owner)
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS platform_settings_owner_select ON public.platform_settings;
CREATE POLICY platform_settings_owner_select
  ON public.platform_settings
  FOR SELECT
  TO authenticated
  USING (public.is_platform_owner(auth.uid()));

DROP POLICY IF EXISTS platform_settings_owner_update ON public.platform_settings;
CREATE POLICY platform_settings_owner_update
  ON public.platform_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_platform_owner(auth.uid()))
  WITH CHECK (public.is_platform_owner(auth.uid()));

DROP POLICY IF EXISTS platform_audit_logs_owner_select ON public.platform_audit_logs;
CREATE POLICY platform_audit_logs_owner_select
  ON public.platform_audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_platform_owner(auth.uid()));

DROP POLICY IF EXISTS platform_audit_logs_owner_insert ON public.platform_audit_logs;
CREATE POLICY platform_audit_logs_owner_insert
  ON public.platform_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_owner(auth.uid())
    AND actor_user_id = auth.uid()
  );

-- 4. Privilégios SQL de menor privilégio (zero acesso a anon, zero DELETE/TRUNCATE)
REVOKE ALL ON TABLE public.platform_settings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.platform_audit_logs FROM PUBLIC, anon, authenticated;

GRANT SELECT, UPDATE ON TABLE public.platform_settings TO authenticated;
GRANT SELECT, INSERT ON TABLE public.platform_audit_logs TO authenticated;

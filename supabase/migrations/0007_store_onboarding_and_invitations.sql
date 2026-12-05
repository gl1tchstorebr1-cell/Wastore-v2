-- ============================================================================
-- Migration 0007: Cadastro Manual e Automático de Estabelecimentos + Convites
-- Escopo (Etapa 3.2):
--   1. Atualiza estados oficiais da loja:
--      pending_setup | trial | active | suspended | canceled
--   2. Adiciona metadados estruturados de cadastro em public.stores
--      (nome comercial, responsável, contato, documento opcional, segmento,
--       origem manual/self_service, plano selecionado, trava de recursos pagos)
--   3. Permite owner_id temporariamente NULL apenas quando owner_activation_status = 'pending_invite'
--   4. Atualiza handle_new_store_bootstrap() e is_store_operational()
--   5. Cria tabela public.store_owner_invitations (token armazenado apenas como hash SHA-256)
--      com RLS estrita, expiração e uso único
--   6. Proteção contra duplicidade de documento empresarial ativo/pendente
-- ============================================================================

-- 1. Atualiza constraint de status da loja para os 5 estados oficiais
ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_status_valid;

UPDATE public.stores
SET status = 'canceled'
WHERE status = 'archived';

ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_status_valid
  CHECK (status IN ('pending_setup', 'trial', 'active', 'suspended', 'canceled'));

ALTER TABLE public.stores
  ALTER COLUMN status SET DEFAULT 'pending_setup';

-- 2. Permite owner_id nulo apenas durante convite pendente (cadastro manual antes da conta)
ALTER TABLE public.stores
  ALTER COLUMN owner_id DROP NOT NULL;

-- 3. Colunas estruturadas de cadastro e ativação em public.stores
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS commercial_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS responsible_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS contact_email TEXT NULL,
  ADD COLUMN IF NOT EXISTS contact_phone TEXT NULL,
  ADD COLUMN IF NOT EXISTS business_document TEXT NULL,
  ADD COLUMN IF NOT EXISTS segment TEXT NOT NULL DEFAULT 'outros',
  ADD COLUMN IF NOT EXISTS onboarding_source TEXT NOT NULL DEFAULT 'self_service',
  ADD COLUMN IF NOT EXISTS selected_plan_code TEXT NOT NULL DEFAULT 'starter',
  ADD COLUMN IF NOT EXISTS plan_activation_status TEXT NOT NULL DEFAULT 'trial_limited',
  ADD COLUMN IF NOT EXISTS paid_features_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS owner_activation_status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Constraints de integridade para os novos campos
ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_segment_valid;
ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_segment_valid
  CHECK (segment IN ('alimentacao', 'moda', 'servicos', 'varejo', 'saude', 'beleza', 'outros'));

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_onboarding_source_valid;
ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_onboarding_source_valid
  CHECK (onboarding_source IN ('manual', 'self_service'));

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_selected_plan_code_valid;
ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_selected_plan_code_valid
  CHECK (selected_plan_code IN ('free', 'starter', 'pro', 'enterprise'));

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_plan_activation_status_valid;
ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_plan_activation_status_valid
  CHECK (plan_activation_status IN ('free', 'pending_payment', 'trial_limited', 'active_paid'));

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_paid_features_requires_confirmation;
ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_paid_features_requires_confirmation
  CHECK (paid_features_enabled = false OR plan_activation_status = 'active_paid');

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_owner_activation_status_valid;
ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_owner_activation_status_valid
  CHECK (owner_activation_status IN ('pending_invite', 'active'));

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_owner_required_when_active;
ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_owner_required_when_active
  CHECK (owner_id IS NOT NULL OR owner_activation_status = 'pending_invite');

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_business_document_digits;
ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_business_document_digits
  CHECK (business_document IS NULL OR business_document ~ '^[0-9]{11}([0-9]{3})?$');

-- Proteção contra duplicidade de CPF/CNPJ entre estabelecimentos não cancelados
CREATE UNIQUE INDEX IF NOT EXISTS idx_stores_active_business_document_unique
  ON public.stores (business_document)
  WHERE business_document IS NOT NULL AND status <> 'canceled';

CREATE INDEX IF NOT EXISTS idx_stores_onboarding_source
  ON public.stores (onboarding_source, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_stores_contact_email_lower
  ON public.stores (lower(contact_email))
  WHERE contact_email IS NOT NULL;

-- 4. Atualiza bootstrap de novas lojas para lidar com owner_id NULL (convite pendente)
CREATE OR REPLACE FUNCTION public.handle_new_store_bootstrap()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.owner_id IS NOT NULL THEN
    INSERT INTO public.store_members (store_id, user_id, role, status)
    VALUES (NEW.id, NEW.owner_id, 'store_owner', 'active')
    ON CONFLICT (store_id, user_id) DO NOTHING;
  END IF;

  INSERT INTO public.store_settings (store_id)
  VALUES (NEW.id)
  ON CONFLICT (store_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 5. Atualiza is_store_operational para permitir operação/configuração em pending_setup, trial e active
--    e bloquear escrita em suspended e canceled
CREATE OR REPLACE FUNCTION public.is_store_operational(target_store_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stores s
    WHERE s.id = target_store_id
      AND s.status IN ('pending_setup', 'trial', 'active')
  );
$$;

-- 6. Tabela segura de convites e ativação do proprietário (token salvo apenas como SHA-256)
CREATE TABLE IF NOT EXISTS public.store_owner_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  invited_email TEXT NOT NULL,
  responsible_name TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  invited_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_store_owner_invitations_token_hash UNIQUE (token_hash),
  CONSTRAINT chk_store_owner_invitations_email_lowercase
    CHECK (invited_email = lower(btrim(invited_email)) AND position('@' IN invited_email) > 1),
  CONSTRAINT chk_store_owner_invitations_token_hash_sha256
    CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT chk_store_owner_invitations_status_valid
    CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  CONSTRAINT chk_store_owner_invitations_accepted_consistency
    CHECK (status <> 'accepted' OR (accepted_by IS NOT NULL AND accepted_at IS NOT NULL))
);

COMMENT ON TABLE public.store_owner_invitations IS
  'Convites seguros de ativação de proprietário (store_owner). Armazena somente o hash SHA-256 do token.';

CREATE UNIQUE INDEX IF NOT EXISTS idx_store_owner_invitations_one_pending_per_store_email
  ON public.store_owner_invitations (store_id, lower(invited_email))
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_store_owner_invitations_store_id
  ON public.store_owner_invitations (store_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_store_owner_invitations_email_pending
  ON public.store_owner_invitations (lower(invited_email))
  WHERE status = 'pending';

-- Trigger updated_at e imutabilidade de store_id em store_owner_invitations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_store_owner_invitations_updated_at'
  ) THEN
    CREATE TRIGGER trg_store_owner_invitations_updated_at
    BEFORE UPDATE ON public.store_owner_invitations
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_store_owner_invitations_immutable_store_id'
  ) THEN
    CREATE TRIGGER trg_store_owner_invitations_immutable_store_id
    BEFORE UPDATE ON public.store_owner_invitations
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_store_id_change();
  END IF;
END;
$$;

-- RLS estrita em store_owner_invitations (nenhum cliente comum pode ler token_hash ou forjar convite)
ALTER TABLE public.store_owner_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS store_owner_invitations_select_platform_or_owner ON public.store_owner_invitations;
CREATE POLICY store_owner_invitations_select_platform_or_owner
  ON public.store_owner_invitations
  FOR SELECT
  USING (
    public.is_platform_staff()
    OR public.has_store_role(store_id, ARRAY['store_owner'])
  );

DROP POLICY IF EXISTS store_owner_invitations_insert_platform_owner ON public.store_owner_invitations;
CREATE POLICY store_owner_invitations_insert_platform_owner
  ON public.store_owner_invitations
  FOR INSERT
  WITH CHECK (public.is_platform_owner());

DROP POLICY IF EXISTS store_owner_invitations_update_platform_owner ON public.store_owner_invitations;
CREATE POLICY store_owner_invitations_update_platform_owner
  ON public.store_owner_invitations
  FOR UPDATE
  USING (public.is_platform_owner())
  WITH CHECK (public.is_platform_owner());

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT SELECT ON public.store_owner_invitations TO authenticated;
    REVOKE INSERT, UPDATE, DELETE ON public.store_owner_invitations FROM authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON public.store_owner_invitations FROM anon;
  END IF;
END;
$$;

INSERT INTO public.system_metadata (key, value)
VALUES (
  'store_onboarding',
  jsonb_build_object(
    'stage', '3.2',
    'models', jsonb_build_array('manual', 'self_service'),
    'paid_features_gated', true,
    'updated_at', now()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = now();

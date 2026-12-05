-- ============================================================================
-- Rollback manual da Migration 0007 (execução controlada pelo administrador)
-- Reverte tabela store_owner_invitations, colunas de onboarding e constraints.
-- ============================================================================

DROP POLICY IF EXISTS store_owner_invitations_update_platform_owner ON public.store_owner_invitations;
DROP POLICY IF EXISTS store_owner_invitations_insert_platform_owner ON public.store_owner_invitations;
DROP POLICY IF EXISTS store_owner_invitations_select_platform_or_owner ON public.store_owner_invitations;

DROP TRIGGER IF EXISTS trg_store_owner_invitations_immutable_store_id ON public.store_owner_invitations;
DROP TRIGGER IF EXISTS trg_store_owner_invitations_updated_at ON public.store_owner_invitations;
DROP TABLE IF EXISTS public.store_owner_invitations;

DROP INDEX IF EXISTS public.idx_stores_contact_email_lower;
DROP INDEX IF EXISTS public.idx_stores_onboarding_source;
DROP INDEX IF EXISTS public.idx_stores_active_business_document_unique;

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_business_document_digits,
  DROP CONSTRAINT IF EXISTS chk_stores_owner_required_when_active,
  DROP CONSTRAINT IF EXISTS chk_stores_owner_activation_status_valid,
  DROP CONSTRAINT IF EXISTS chk_stores_paid_features_requires_confirmation,
  DROP CONSTRAINT IF EXISTS chk_stores_plan_activation_status_valid,
  DROP CONSTRAINT IF EXISTS chk_stores_selected_plan_code_valid,
  DROP CONSTRAINT IF EXISTS chk_stores_onboarding_source_valid,
  DROP CONSTRAINT IF EXISTS chk_stores_segment_valid;

ALTER TABLE public.stores
  DROP COLUMN IF EXISTS created_by,
  DROP COLUMN IF EXISTS owner_activation_status,
  DROP COLUMN IF EXISTS trial_ends_at,
  DROP COLUMN IF EXISTS paid_features_enabled,
  DROP COLUMN IF EXISTS plan_activation_status,
  DROP COLUMN IF EXISTS selected_plan_code,
  DROP COLUMN IF EXISTS onboarding_source,
  DROP COLUMN IF EXISTS segment,
  DROP COLUMN IF EXISTS business_document,
  DROP COLUMN IF EXISTS contact_phone,
  DROP COLUMN IF EXISTS contact_email,
  DROP COLUMN IF EXISTS responsible_name,
  DROP COLUMN IF EXISTS commercial_name;

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS chk_stores_status_valid;

UPDATE public.stores
SET status = 'trial'
WHERE status = 'pending_setup';

UPDATE public.stores
SET status = 'archived'
WHERE status = 'canceled';

ALTER TABLE public.stores
  ADD CONSTRAINT chk_stores_status_valid
  CHECK (status IN ('trial', 'active', 'suspended', 'archived'));

DELETE FROM public.system_metadata WHERE key = 'store_onboarding';
DELETE FROM public.schema_migrations WHERE version = '0007';

-- ============================================================================
-- Rollback manual da Migration 0005 (reversibilidade controlada)
-- Restaura os papéis da Etapa 2.2 (owner/manager/staff) e remove triggers/funções da 0005.
-- ============================================================================

BEGIN;

DROP TRIGGER IF EXISTS trg_store_members_guard_privilege ON public.store_members;
DROP TRIGGER IF EXISTS trg_stores_guard_owner_change ON public.stores;

DROP FUNCTION IF EXISTS public.guard_store_members_privilege_change();
DROP FUNCTION IF EXISTS public.guard_stores_owner_change();
DROP FUNCTION IF EXISTS public.is_platform_staff(UUID);
DROP FUNCTION IF EXISTS public.is_platform_support(UUID);

ALTER TABLE public.store_members
  DROP CONSTRAINT IF EXISTS chk_store_members_role_valid;

UPDATE public.store_members SET role = 'owner' WHERE role = 'store_owner';
UPDATE public.store_members SET role = 'manager' WHERE role = 'store_admin';
UPDATE public.store_members SET role = 'staff' WHERE role IN ('attendant', 'cashier');

ALTER TABLE public.store_members
  ADD CONSTRAINT chk_store_members_role_valid
  CHECK (role IN ('owner', 'manager', 'staff'));

ALTER TABLE public.platform_roles
  DROP CONSTRAINT IF EXISTS chk_platform_roles_role_valid;

ALTER TABLE public.platform_roles
  ADD CONSTRAINT chk_platform_roles_role_valid
  CHECK (role IN ('platform_owner', 'platform_admin', 'platform_support'));

DELETE FROM public.system_metadata WHERE key = 'rbac_auth_model';
DELETE FROM public.schema_migrations WHERE version = '0005';

COMMIT;

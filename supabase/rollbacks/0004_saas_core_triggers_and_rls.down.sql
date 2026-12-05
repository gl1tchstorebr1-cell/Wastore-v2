-- ============================================================================
-- Rollback manual da Migration 0004 (reversibilidade controlada)
-- ATENÇÃO: executar apenas em reversões explícitas em ambiente controlado,
-- na ordem inversa (0004 antes de 0003).
-- ============================================================================

BEGIN;

-- 1. Remove políticas RLS
DROP POLICY IF EXISTS store_domains_delete_owner ON public.store_domains;
DROP POLICY IF EXISTS store_domains_update_owner ON public.store_domains;
DROP POLICY IF EXISTS store_domains_insert_owner ON public.store_domains;
DROP POLICY IF EXISTS store_domains_select_member ON public.store_domains;

DROP POLICY IF EXISTS store_settings_update_admin ON public.store_settings;
DROP POLICY IF EXISTS store_settings_insert_admin ON public.store_settings;
DROP POLICY IF EXISTS store_settings_select_member ON public.store_settings;

DROP POLICY IF EXISTS store_members_delete_by_owner ON public.store_members;
DROP POLICY IF EXISTS store_members_update_by_store_admin ON public.store_members;
DROP POLICY IF EXISTS store_members_insert_by_store_admin ON public.store_members;
DROP POLICY IF EXISTS store_members_select_same_store ON public.store_members;

DROP POLICY IF EXISTS stores_update_owner_or_platform_owner ON public.stores;
DROP POLICY IF EXISTS stores_insert_authenticated_owner ON public.stores;
DROP POLICY IF EXISTS stores_select_member_or_platform_owner ON public.stores;

DROP POLICY IF EXISTS platform_roles_select_self_only ON public.platform_roles;

DROP POLICY IF EXISTS profiles_update_self_only ON public.profiles;
DROP POLICY IF EXISTS profiles_insert_self_only ON public.profiles;
DROP POLICY IF EXISTS profiles_select_self_or_teammate ON public.profiles;

-- 2. Remove triggers
DROP TRIGGER IF EXISTS trg_stores_bootstrap_defaults ON public.stores;
DROP TRIGGER IF EXISTS trg_store_domains_immutable_store_id ON public.store_domains;
DROP TRIGGER IF EXISTS trg_store_settings_immutable_store_id ON public.store_settings;
DROP TRIGGER IF EXISTS trg_store_members_immutable_store_id ON public.store_members;
DROP TRIGGER IF EXISTS trg_platform_roles_guard_mutation ON public.platform_roles;

DROP TRIGGER IF EXISTS trg_store_domains_updated_at ON public.store_domains;
DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
DROP TRIGGER IF EXISTS trg_store_members_updated_at ON public.store_members;
DROP TRIGGER IF EXISTS trg_stores_updated_at ON public.stores;
DROP TRIGGER IF EXISTS trg_platform_roles_updated_at ON public.platform_roles;
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'auth'
      AND table_name = 'users'
  ) THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_auth_users_create_profile ON auth.users';
  END IF;
END;
$$;

-- 3. Remove funções auxiliares
DROP FUNCTION IF EXISTS public.shares_active_store_with(UUID, UUID);
DROP FUNCTION IF EXISTS public.has_store_role(UUID, TEXT[], UUID);
DROP FUNCTION IF EXISTS public.is_store_member(UUID, UUID);
DROP FUNCTION IF EXISTS public.is_platform_owner(UUID);
DROP FUNCTION IF EXISTS public.current_actor_id();
DROP FUNCTION IF EXISTS public.handle_new_store_bootstrap();
DROP FUNCTION IF EXISTS public.handle_new_auth_user();
DROP FUNCTION IF EXISTS public.prevent_store_id_change();
DROP FUNCTION IF EXISTS public.guard_platform_roles_mutation();

DELETE FROM public.schema_migrations WHERE version = '0004';

COMMIT;

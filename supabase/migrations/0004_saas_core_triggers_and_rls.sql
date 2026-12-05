-- ============================================================================
-- Migration 0004: Triggers de integridade, automação Auth/Tenant e RLS
-- Escopo:
--   1. Triggers updated_at automáticos em todas as tabelas do núcleo
--   2. Proteção contra escalação de privilégio em platform_roles (bloqueia
--      escritas vindas de anon/authenticated mesmo que políticas sejam alteradas)
--   3. Imutabilidade de store_id em tabelas filhas (impede mover registros entre lojas)
--   4. Sincronização automática de auth.users -> public.profiles
--   5. Bootstrap automático de store_members (owner) e store_settings ao criar loja
--   6. Funções auxiliares de autorização e Row Level Security (RLS) estrita
--      derivada de auth.uid() (nunca confia em store_id enviado pelo frontend)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Triggers automáticos de updated_at
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'platform_roles',
    'stores',
    'store_members',
    'store_settings',
    'store_domains'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger
      WHERE tgname = format('trg_%s_updated_at', tbl)
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
        tbl,
        tbl
      );
    END IF;
  END LOOP;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Guarda contra auto-atribuição de platform_owner / papéis globais
--    Bloqueia qualquer INSERT/UPDATE/DELETE originado de JWT de cliente
--    (anon ou authenticated). Apenas conexões administrativas do servidor
--    (service_role / postgres) podem gerenciar platform_roles.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_platform_roles_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF jwt_role IN ('anon', 'authenticated') OR current_user IN ('anon', 'authenticated') THEN
    RAISE EXCEPTION 'Operação não permitida: papéis globais da plataforma (platform_owner) não podem ser alterados pelo cliente.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_platform_roles_guard_mutation'
  ) THEN
    CREATE TRIGGER trg_platform_roles_guard_mutation
    BEFORE INSERT OR UPDATE OR DELETE ON public.platform_roles
    FOR EACH ROW
    EXECUTE FUNCTION public.guard_platform_roles_mutation();
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. Imutabilidade de store_id em tabelas vinculadas a estabelecimentos
--    Impede reatribuir registros de um tenant para outro via UPDATE.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_store_id_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.store_id IS DISTINCT FROM OLD.store_id THEN
    RAISE EXCEPTION 'Operação não permitida: store_id é imutável após a criação do registro.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['store_members', 'store_settings', 'store_domains']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger WHERE tgname = format('trg_%s_immutable_store_id', tbl)
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER trg_%I_immutable_store_id BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.prevent_store_id_change()',
        tbl,
        tbl
      );
    END IF;
  END LOOP;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Sincronização automática auth.users -> public.profiles (Supabase Auth)
--    Lê apenas nome e telefone seguros dos metadados; nunca lê papéis globais.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  resolved_name TEXT;
  resolved_phone TEXT;
BEGIN
  resolved_name := NULLIF(
    btrim(
      COALESCE(
        NEW.raw_user_meta_data ->> 'full_name',
        NEW.raw_user_meta_data ->> 'name',
        split_part(COALESCE(NEW.email, ''), '@', 1),
        'Usuário'
      )
    ),
    ''
  );

  IF resolved_name IS NULL OR char_length(resolved_name) < 2 THEN
    resolved_name := 'Usuário';
  END IF;

  resolved_name := left(resolved_name, 120);

  resolved_phone := NULLIF(
    btrim(COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone, '')),
    ''
  );

  IF resolved_phone IS NOT NULL AND resolved_phone !~ '^[0-9+\-\s()]{8,25}$' THEN
    resolved_phone := NULL;
  END IF;

  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, resolved_name, resolved_phone)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'auth'
      AND table_name = 'users'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_auth_users_create_profile'
  ) THEN
    CREATE TRIGGER trg_auth_users_create_profile
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_auth_user();
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Bootstrap automático ao criar uma loja em public.stores
--    Garante que o owner_id seja membro ativo (owner) e que store_settings exista.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_store_bootstrap()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.store_members (store_id, user_id, role, status)
  VALUES (NEW.id, NEW.owner_id, 'owner', 'active')
  ON CONFLICT (store_id, user_id) DO NOTHING;

  INSERT INTO public.store_settings (store_id)
  VALUES (NEW.id)
  ON CONFLICT (store_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_stores_bootstrap_defaults'
  ) THEN
    CREATE TRIGGER trg_stores_bootstrap_defaults
    AFTER INSERT ON public.stores
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_store_bootstrap();
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. Funções auxiliares de segurança (identidade derivada do JWT, nunca do client)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_actor_id()
RETURNS UUID
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION public.is_platform_owner(
  target_user_id UUID DEFAULT public.current_actor_id()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_roles pr
    WHERE pr.user_id = target_user_id
      AND pr.role = 'platform_owner'
      AND pr.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_store_member(
  target_store_id UUID,
  target_user_id UUID DEFAULT public.current_actor_id()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.store_members sm
    WHERE sm.store_id = target_store_id
      AND sm.user_id = target_user_id
      AND sm.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_store_role(
  target_store_id UUID,
  allowed_roles TEXT[],
  target_user_id UUID DEFAULT public.current_actor_id()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.store_members sm
    WHERE sm.store_id = target_store_id
      AND sm.user_id = target_user_id
      AND sm.status = 'active'
      AND sm.role = ANY (allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_active_store_with(
  other_user_id UUID,
  target_user_id UUID DEFAULT public.current_actor_id()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.store_members sm_self
    INNER JOIN public.store_members sm_other
      ON sm_other.store_id = sm_self.store_id
    WHERE sm_self.user_id = target_user_id
      AND sm_self.status = 'active'
      AND sm_other.user_id = other_user_id
      AND sm_other.status = 'active'
  );
$$;

-- ----------------------------------------------------------------------------
-- 7. Habilitação obrigatória de Row Level Security (RLS) em todas as tabelas
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_domains ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 8. Políticas RLS (derivadas exclusivamente de current_actor_id() + banco)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  -- --- profiles ---
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_select_self_or_teammate') THEN
    CREATE POLICY profiles_select_self_or_teammate
      ON public.profiles
      FOR SELECT
      USING (
        id = public.current_actor_id()
        OR public.shares_active_store_with(id)
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_insert_self_only') THEN
    CREATE POLICY profiles_insert_self_only
      ON public.profiles
      FOR INSERT
      WITH CHECK (id = public.current_actor_id());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_update_self_only') THEN
    CREATE POLICY profiles_update_self_only
      ON public.profiles
      FOR UPDATE
      USING (id = public.current_actor_id())
      WITH CHECK (id = public.current_actor_id());
  END IF;

  -- --- platform_roles (somente leitura do próprio registro; escrita bloqueada) ---
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'platform_roles' AND policyname = 'platform_roles_select_self_only') THEN
    CREATE POLICY platform_roles_select_self_only
      ON public.platform_roles
      FOR SELECT
      USING (user_id = public.current_actor_id());
  END IF;

  -- --- stores ---
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'stores' AND policyname = 'stores_select_member_or_platform_owner') THEN
    CREATE POLICY stores_select_member_or_platform_owner
      ON public.stores
      FOR SELECT
      USING (
        public.is_store_member(id)
        OR owner_id = public.current_actor_id()
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'stores' AND policyname = 'stores_insert_authenticated_owner') THEN
    CREATE POLICY stores_insert_authenticated_owner
      ON public.stores
      FOR INSERT
      WITH CHECK (
        owner_id = public.current_actor_id()
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'stores' AND policyname = 'stores_update_owner_or_platform_owner') THEN
    CREATE POLICY stores_update_owner_or_platform_owner
      ON public.stores
      FOR UPDATE
      USING (
        public.has_store_role(id, ARRAY['owner'])
        OR public.is_platform_owner()
      )
      WITH CHECK (
        public.has_store_role(id, ARRAY['owner'])
        OR public.is_platform_owner()
      );
  END IF;

  -- --- store_members ---
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_members' AND policyname = 'store_members_select_same_store') THEN
    CREATE POLICY store_members_select_same_store
      ON public.store_members
      FOR SELECT
      USING (
        public.is_store_member(store_id)
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_members' AND policyname = 'store_members_insert_by_store_admin') THEN
    CREATE POLICY store_members_insert_by_store_admin
      ON public.store_members
      FOR INSERT
      WITH CHECK (
        public.is_platform_owner()
        OR public.has_store_role(store_id, ARRAY['owner'])
        OR (
          public.has_store_role(store_id, ARRAY['manager'])
          AND role IN ('manager', 'staff')
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_members' AND policyname = 'store_members_update_by_store_admin') THEN
    CREATE POLICY store_members_update_by_store_admin
      ON public.store_members
      FOR UPDATE
      USING (
        public.is_platform_owner()
        OR public.has_store_role(store_id, ARRAY['owner'])
        OR (
          public.has_store_role(store_id, ARRAY['manager'])
          AND role IN ('manager', 'staff')
        )
      )
      WITH CHECK (
        public.is_platform_owner()
        OR public.has_store_role(store_id, ARRAY['owner'])
        OR (
          public.has_store_role(store_id, ARRAY['manager'])
          AND role IN ('manager', 'staff')
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_members' AND policyname = 'store_members_delete_by_owner') THEN
    CREATE POLICY store_members_delete_by_owner
      ON public.store_members
      FOR DELETE
      USING (
        public.is_platform_owner()
        OR public.has_store_role(store_id, ARRAY['owner'])
      );
  END IF;

  -- --- store_settings ---
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_settings' AND policyname = 'store_settings_select_member') THEN
    CREATE POLICY store_settings_select_member
      ON public.store_settings
      FOR SELECT
      USING (
        public.is_store_member(store_id)
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_settings' AND policyname = 'store_settings_insert_admin') THEN
    CREATE POLICY store_settings_insert_admin
      ON public.store_settings
      FOR INSERT
      WITH CHECK (
        public.has_store_role(store_id, ARRAY['owner', 'manager'])
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_settings' AND policyname = 'store_settings_update_admin') THEN
    CREATE POLICY store_settings_update_admin
      ON public.store_settings
      FOR UPDATE
      USING (
        public.has_store_role(store_id, ARRAY['owner', 'manager'])
        OR public.is_platform_owner()
      )
      WITH CHECK (
        public.has_store_role(store_id, ARRAY['owner', 'manager'])
        OR public.is_platform_owner()
      );
  END IF;

  -- --- store_domains ---
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_domains' AND policyname = 'store_domains_select_member') THEN
    CREATE POLICY store_domains_select_member
      ON public.store_domains
      FOR SELECT
      USING (
        public.is_store_member(store_id)
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_domains' AND policyname = 'store_domains_insert_owner') THEN
    CREATE POLICY store_domains_insert_owner
      ON public.store_domains
      FOR INSERT
      WITH CHECK (
        public.has_store_role(store_id, ARRAY['owner'])
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_domains' AND policyname = 'store_domains_update_owner') THEN
    CREATE POLICY store_domains_update_owner
      ON public.store_domains
      FOR UPDATE
      USING (
        public.has_store_role(store_id, ARRAY['owner'])
        OR public.is_platform_owner()
      )
      WITH CHECK (
        public.has_store_role(store_id, ARRAY['owner'])
        OR public.is_platform_owner()
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'store_domains' AND policyname = 'store_domains_delete_owner') THEN
    CREATE POLICY store_domains_delete_owner
      ON public.store_domains
      FOR DELETE
      USING (
        public.has_store_role(store_id, ARRAY['owner'])
        OR public.is_platform_owner()
      );
  END IF;
END;
$$;

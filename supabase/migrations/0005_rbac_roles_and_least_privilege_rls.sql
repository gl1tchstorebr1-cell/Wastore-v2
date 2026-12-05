-- ============================================================================
-- Migration 0005: Papéis RBAC oficiais da Etapa 2.3 e RLS de menor privilégio
-- Papéis globais (public.platform_roles):
--   - platform_owner
--   - platform_support
-- Papéis de estabelecimento (public.store_members):
--   - store_owner
--   - store_admin
--   - manager
--   - attendant
--   - cashier
--
-- Garantias adicionais:
--   - Nunca permite que um usuário se promova a platform_owner ou altere seu próprio papel
--   - Bloqueia alteração de permissões por usuários comuns (attendant / cashier)
--   - Bloqueia transferência de owner_id por não-proprietários
--   - Impede remoção/rebaixamento do último store_owner ativo de uma loja
--   - Políticas RLS reescritas com princípio do menor privilégio
-- ============================================================================

-- 1. Atualiza valores legados (caso existam) e constraints de papéis em store_members
ALTER TABLE public.store_members
  DROP CONSTRAINT IF EXISTS chk_store_members_role_valid;

UPDATE public.store_members
SET role = 'store_owner'
WHERE role = 'owner';

UPDATE public.store_members
SET role = 'attendant'
WHERE role = 'staff';

ALTER TABLE public.store_members
  ADD CONSTRAINT chk_store_members_role_valid
  CHECK (role IN ('store_owner', 'store_admin', 'manager', 'attendant', 'cashier'));

-- 2. Atualiza constraints de papéis globais em platform_roles
ALTER TABLE public.platform_roles
  DROP CONSTRAINT IF EXISTS chk_platform_roles_role_valid;

UPDATE public.platform_roles
SET role = 'platform_support'
WHERE role = 'platform_admin';

ALTER TABLE public.platform_roles
  ADD CONSTRAINT chk_platform_roles_role_valid
  CHECK (role IN ('platform_owner', 'platform_support'));

-- 3. Atualiza bootstrap de novas lojas para usar store_owner
CREATE OR REPLACE FUNCTION public.handle_new_store_bootstrap()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.store_members (store_id, user_id, role, status)
  VALUES (NEW.id, NEW.owner_id, 'store_owner', 'active')
  ON CONFLICT (store_id, user_id) DO NOTHING;

  INSERT INTO public.store_settings (store_id)
  VALUES (NEW.id)
  ON CONFLICT (store_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 4. Funções auxiliares de plataforma e hierarquia
CREATE OR REPLACE FUNCTION public.is_platform_support(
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
      AND pr.role = 'platform_support'
      AND pr.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_platform_staff(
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
      AND pr.role IN ('platform_owner', 'platform_support')
      AND pr.status = 'active'
  );
$$;

-- 5. Trigger de proteção de owner_id em public.stores
CREATE OR REPLACE FUNCTION public.guard_stores_owner_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
  actor_id UUID := public.current_actor_id();
BEGIN
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    IF jwt_role IN ('anon', 'authenticated') OR current_user IN ('anon', 'authenticated') THEN
      IF NOT (
        public.is_platform_owner(actor_id)
        OR public.has_store_role(OLD.id, ARRAY['store_owner'], actor_id)
      ) THEN
        RAISE EXCEPTION 'Operação não permitida: apenas o proprietário da loja ou platform_owner pode transferir a titularidade.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_stores_guard_owner_change'
  ) THEN
    CREATE TRIGGER trg_stores_guard_owner_change
    BEFORE UPDATE ON public.stores
    FOR EACH ROW
    EXECUTE FUNCTION public.guard_stores_owner_change();
  END IF;
END;
$$;

-- 6. Trigger de proteção contra auto-escalação e alteração indevida em store_members
CREATE OR REPLACE FUNCTION public.guard_store_members_privilege_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
  actor_id UUID := public.current_actor_id();
  remaining_owners INTEGER;
BEGIN
  -- Impede deixar uma loja sem nenhum store_owner ativo
  IF (TG_OP = 'DELETE' AND OLD.role = 'store_owner' AND OLD.status = 'active')
     OR (
       TG_OP = 'UPDATE'
       AND OLD.role = 'store_owner'
       AND OLD.status = 'active'
       AND (NEW.role <> 'store_owner' OR NEW.status <> 'active')
     ) THEN
    SELECT count(*)
      INTO remaining_owners
    FROM public.store_members sm
    WHERE sm.store_id = OLD.store_id
      AND sm.id <> OLD.id
      AND sm.role = 'store_owner'
      AND sm.status = 'active';

    IF remaining_owners = 0 THEN
      RAISE EXCEPTION 'Operação não permitida: o estabelecimento precisa manter ao menos um store_owner ativo.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  -- Regras adicionais quando a operação vem de sessão de cliente (anon/authenticated)
  IF jwt_role IN ('anon', 'authenticated') OR current_user IN ('anon', 'authenticated') THEN
    IF public.is_platform_owner(actor_id) THEN
      IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END IF;

    -- Impede que qualquer usuário altere o próprio papel ou se auto-promova
    IF TG_OP = 'UPDATE' AND OLD.user_id = actor_id AND (NEW.role IS DISTINCT FROM OLD.role) THEN
      RAISE EXCEPTION 'Operação não permitida: não é permitido alterar o próprio papel de acesso.'
        USING ERRCODE = '42501';
    END IF;

    -- Permite o bootstrap inicial da própria loja quando o usuário é o owner_id da loja
    IF TG_OP = 'INSERT' AND NEW.user_id = actor_id AND NEW.role = 'store_owner' THEN
      IF EXISTS (
        SELECT 1 FROM public.stores s
        WHERE s.id = NEW.store_id
          AND s.owner_id = actor_id
      ) THEN
        RETURN NEW;
      END IF;
      RAISE EXCEPTION 'Operação não permitida: auto-associação como store_owner bloqueada.'
        USING ERRCODE = '42501';
    END IF;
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
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_store_members_guard_privilege'
  ) THEN
    CREATE TRIGGER trg_store_members_guard_privilege
    BEFORE INSERT OR UPDATE OR DELETE ON public.store_members
    FOR EACH ROW
    EXECUTE FUNCTION public.guard_store_members_privilege_change();
  END IF;
END;
$$;

-- 7. Recria políticas RLS com os 7 papéis oficiais e princípio do menor privilégio
-- --- profiles ---
DROP POLICY IF EXISTS profiles_select_self_or_teammate ON public.profiles;
CREATE POLICY profiles_select_self_or_teammate
  ON public.profiles
  FOR SELECT
  USING (
    id = public.current_actor_id()
    OR public.shares_active_store_with(id)
    OR public.is_platform_staff()
  );

-- --- platform_roles (somente leitura própria ou platform_owner; escrita 100% bloqueada) ---
DROP POLICY IF EXISTS platform_roles_select_self_only ON public.platform_roles;
CREATE POLICY platform_roles_select_self_only
  ON public.platform_roles
  FOR SELECT
  USING (
    user_id = public.current_actor_id()
    OR public.is_platform_owner()
  );

-- --- stores ---
DROP POLICY IF EXISTS stores_select_member_or_platform_owner ON public.stores;
CREATE POLICY stores_select_member_or_platform_owner
  ON public.stores
  FOR SELECT
  USING (
    public.is_store_member(id)
    OR owner_id = public.current_actor_id()
    OR public.is_platform_staff()
  );

DROP POLICY IF EXISTS stores_update_owner_or_platform_owner ON public.stores;
CREATE POLICY stores_update_owner_or_platform_owner
  ON public.stores
  FOR UPDATE
  USING (
    public.has_store_role(id, ARRAY['store_owner', 'store_admin'])
    OR public.is_platform_owner()
  )
  WITH CHECK (
    public.has_store_role(id, ARRAY['store_owner', 'store_admin'])
    OR public.is_platform_owner()
  );

-- --- store_members ---
DROP POLICY IF EXISTS store_members_select_same_store ON public.store_members;
CREATE POLICY store_members_select_same_store
  ON public.store_members
  FOR SELECT
  USING (
    public.is_store_member(store_id)
    OR public.is_platform_staff()
  );

DROP POLICY IF EXISTS store_members_insert_by_store_admin ON public.store_members;
CREATE POLICY store_members_insert_by_store_admin
  ON public.store_members
  FOR INSERT
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_store_role(store_id, ARRAY['store_owner'])
    OR (
      public.has_store_role(store_id, ARRAY['store_admin'])
      AND role IN ('store_admin', 'manager', 'attendant', 'cashier')
    )
    OR (
      public.has_store_role(store_id, ARRAY['manager'])
      AND role IN ('attendant', 'cashier')
    )
  );

DROP POLICY IF EXISTS store_members_update_by_store_admin ON public.store_members;
CREATE POLICY store_members_update_by_store_admin
  ON public.store_members
  FOR UPDATE
  USING (
    public.is_platform_owner()
    OR public.has_store_role(store_id, ARRAY['store_owner'])
    OR (
      public.has_store_role(store_id, ARRAY['store_admin'])
      AND role IN ('store_admin', 'manager', 'attendant', 'cashier')
    )
    OR (
      public.has_store_role(store_id, ARRAY['manager'])
      AND role IN ('attendant', 'cashier')
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR public.has_store_role(store_id, ARRAY['store_owner'])
    OR (
      public.has_store_role(store_id, ARRAY['store_admin'])
      AND role IN ('store_admin', 'manager', 'attendant', 'cashier')
    )
    OR (
      public.has_store_role(store_id, ARRAY['manager'])
      AND role IN ('attendant', 'cashier')
    )
  );

DROP POLICY IF EXISTS store_members_delete_by_owner ON public.store_members;
CREATE POLICY store_members_delete_by_owner
  ON public.store_members
  FOR DELETE
  USING (
    public.is_platform_owner()
    OR public.has_store_role(store_id, ARRAY['store_owner'])
    OR (
      public.has_store_role(store_id, ARRAY['store_admin'])
      AND role IN ('manager', 'attendant', 'cashier')
    )
  );

-- --- store_settings ---
DROP POLICY IF EXISTS store_settings_select_member ON public.store_settings;
CREATE POLICY store_settings_select_member
  ON public.store_settings
  FOR SELECT
  USING (
    public.is_store_member(store_id)
    OR public.is_platform_staff()
  );

DROP POLICY IF EXISTS store_settings_insert_admin ON public.store_settings;
CREATE POLICY store_settings_insert_admin
  ON public.store_settings
  FOR INSERT
  WITH CHECK (
    public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    OR public.is_platform_owner()
  );

DROP POLICY IF EXISTS store_settings_update_admin ON public.store_settings;
CREATE POLICY store_settings_update_admin
  ON public.store_settings
  FOR UPDATE
  USING (
    public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    OR public.is_platform_owner()
  )
  WITH CHECK (
    public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    OR public.is_platform_owner()
  );

-- --- store_domains ---
DROP POLICY IF EXISTS store_domains_select_member ON public.store_domains;
CREATE POLICY store_domains_select_member
  ON public.store_domains
  FOR SELECT
  USING (
    public.is_store_member(store_id)
    OR public.is_platform_staff()
  );

DROP POLICY IF EXISTS store_domains_insert_owner ON public.store_domains;
CREATE POLICY store_domains_insert_owner
  ON public.store_domains
  FOR INSERT
  WITH CHECK (
    public.has_store_role(store_id, ARRAY['store_owner'])
    OR public.is_platform_owner()
  );

DROP POLICY IF EXISTS store_domains_update_owner ON public.store_domains;
CREATE POLICY store_domains_update_owner
  ON public.store_domains
  FOR UPDATE
  USING (
    public.has_store_role(store_id, ARRAY['store_owner'])
    OR public.is_platform_owner()
  )
  WITH CHECK (
    public.has_store_role(store_id, ARRAY['store_owner'])
    OR public.is_platform_owner()
  );

DROP POLICY IF EXISTS store_domains_delete_owner ON public.store_domains;
CREATE POLICY store_domains_delete_owner
  ON public.store_domains
  FOR DELETE
  USING (
    public.has_store_role(store_id, ARRAY['store_owner'])
    OR public.is_platform_owner()
  );

-- Registra metadado da Etapa 2.3
INSERT INTO public.system_metadata (key, value)
VALUES (
  'rbac_auth_model',
  jsonb_build_object(
    'stage', '2.3',
    'platform_roles', jsonb_build_array('platform_owner', 'platform_support'),
    'store_roles', jsonb_build_array('store_owner', 'store_admin', 'manager', 'attendant', 'cashier'),
    'updated_at', now()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = now();

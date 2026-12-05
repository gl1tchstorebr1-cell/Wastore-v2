-- ============================================================================
-- Migration 0006: Endurecimento Multi-Tenant na camada PostgreSQL (RLS)
-- Escopo:
--   1. Função public.is_store_operational(store_id) para bloquear mutações em
--      estabelecimentos suspensos ou arquivados (exceto platform_owner)
--   2. Reforço de privilégios SQL para role authenticated / anon (sempre sujeito a RLS)
--   3. Revogação explícita de escrita em public.platform_roles para anon/authenticated
--   4. Políticas RLS atualizadas para bloquear escrita em lojas suspensas/arquivadas
-- ============================================================================

-- 1. Helper para verificar se o estabelecimento está operacional (active ou trial)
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
      AND s.status IN ('active', 'trial')
  );
$$;

-- 2. Privilégios explícitos de tabela para authenticated (sempre filtrados por RLS)
--    e bloqueio explícito de mutação direta em platform_roles
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT USAGE ON SCHEMA public TO authenticated;
    GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
    GRANT SELECT ON public.platform_roles TO authenticated;
    REVOKE INSERT, UPDATE, DELETE ON public.platform_roles FROM authenticated;
    GRANT SELECT, INSERT, UPDATE ON public.stores TO authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_members TO authenticated;
    GRANT SELECT, INSERT, UPDATE ON public.store_settings TO authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_domains TO authenticated;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE INSERT, UPDATE, DELETE ON public.platform_roles FROM anon;
    REVOKE INSERT, UPDATE, DELETE ON public.stores FROM anon;
    REVOKE INSERT, UPDATE, DELETE ON public.store_members FROM anon;
    REVOKE INSERT, UPDATE, DELETE ON public.store_settings FROM anon;
    REVOKE INSERT, UPDATE, DELETE ON public.store_domains FROM anon;
  END IF;
END;
$$;

-- 3. Atualiza políticas de escrita para exigir estabelecimento operacional (exceto platform_owner)
DROP POLICY IF EXISTS stores_update_owner_or_platform_owner ON public.stores;
CREATE POLICY stores_update_owner_or_platform_owner
  ON public.stores
  FOR UPDATE
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(id)
      AND public.has_store_role(id, ARRAY['store_owner', 'store_admin'])
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(id)
      AND public.has_store_role(id, ARRAY['store_owner', 'store_admin'])
    )
  );

DROP POLICY IF EXISTS store_settings_insert_admin ON public.store_settings;
CREATE POLICY store_settings_insert_admin
  ON public.store_settings
  FOR INSERT
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    )
  );

DROP POLICY IF EXISTS store_settings_update_admin ON public.store_settings;
CREATE POLICY store_settings_update_admin
  ON public.store_settings
  FOR UPDATE
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    )
  );

DROP POLICY IF EXISTS store_members_insert_by_store_admin ON public.store_members;
CREATE POLICY store_members_insert_by_store_admin
  ON public.store_members
  FOR INSERT
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND (
        public.has_store_role(store_id, ARRAY['store_owner'])
        OR (
          public.has_store_role(store_id, ARRAY['store_admin'])
          AND role IN ('store_admin', 'manager', 'attendant', 'cashier')
        )
        OR (
          public.has_store_role(store_id, ARRAY['manager'])
          AND role IN ('attendant', 'cashier')
        )
      )
    )
  );

DROP POLICY IF EXISTS store_members_update_by_store_admin ON public.store_members;
CREATE POLICY store_members_update_by_store_admin
  ON public.store_members
  FOR UPDATE
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND (
        public.has_store_role(store_id, ARRAY['store_owner'])
        OR (
          public.has_store_role(store_id, ARRAY['store_admin'])
          AND role IN ('store_admin', 'manager', 'attendant', 'cashier')
        )
        OR (
          public.has_store_role(store_id, ARRAY['manager'])
          AND role IN ('attendant', 'cashier')
        )
      )
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND (
        public.has_store_role(store_id, ARRAY['store_owner'])
        OR (
          public.has_store_role(store_id, ARRAY['store_admin'])
          AND role IN ('store_admin', 'manager', 'attendant', 'cashier')
        )
        OR (
          public.has_store_role(store_id, ARRAY['manager'])
          AND role IN ('attendant', 'cashier')
        )
      )
    )
  );

DROP POLICY IF EXISTS store_members_delete_by_owner ON public.store_members;
CREATE POLICY store_members_delete_by_owner
  ON public.store_members
  FOR DELETE
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND (
        public.has_store_role(store_id, ARRAY['store_owner'])
        OR (
          public.has_store_role(store_id, ARRAY['store_admin'])
          AND role IN ('manager', 'attendant', 'cashier')
        )
      )
    )
  );

DROP POLICY IF EXISTS store_domains_insert_owner ON public.store_domains;
CREATE POLICY store_domains_insert_owner
  ON public.store_domains
  FOR INSERT
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner'])
    )
  );

DROP POLICY IF EXISTS store_domains_update_owner ON public.store_domains;
CREATE POLICY store_domains_update_owner
  ON public.store_domains
  FOR UPDATE
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner'])
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner'])
    )
  );

DROP POLICY IF EXISTS store_domains_delete_owner ON public.store_domains;
CREATE POLICY store_domains_delete_owner
  ON public.store_domains
  FOR DELETE
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner'])
    )
  );

INSERT INTO public.system_metadata (key, value)
VALUES (
  'multi_tenant_context',
  jsonb_build_object(
    'stage', '3.1',
    'operational_rls_enforced', true,
    'updated_at', now()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = now();

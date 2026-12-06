-- ============================================================================
-- Migration 0011: Visual Store Builder (Draft, Publicação, Templates e Versões)
-- Escopo:
--   1. Cria public.store_builder_configs (1 configuração por store_id)
--   2. Cria public.store_builder_versions (histórico imutável de versões por store_id)
--   3. Habilita RLS estrito Multi-Tenant e proteção contra troca de store_id
--   4. Amplia a lista segura de fontes permitidas em public.store_settings
-- ============================================================================

-- 1. Amplia allowlist de tipografias seguras em public.store_settings
ALTER TABLE public.store_settings
  DROP CONSTRAINT IF EXISTS chk_store_settings_font_family_allowed;

ALTER TABLE public.store_settings
  ADD CONSTRAINT chk_store_settings_font_family_allowed
  CHECK (
    font_family IN (
      'DM Sans',
      'Inter',
      'Poppins',
      'Roboto',
      'Montserrat',
      'Open Sans',
      'Plus Jakarta Sans',
      'Lato',
      'Outfit',
      'Manrope',
      'Playfair Display',
      'Lora',
      'Space Grotesk',
      'Cormorant Garamond'
    )
  );

-- 2. Tabela principal de configuração do Visual Store Builder (rascunho + publicado)
CREATE TABLE IF NOT EXISTS public.store_builder_configs (
  store_id UUID PRIMARY KEY REFERENCES public.stores(id) ON DELETE CASCADE,
  active_template_id TEXT NOT NULL DEFAULT 'default-zapstore',
  template_version TEXT NOT NULL DEFAULT '1.0.0',
  draft_config JSONB NULL,
  published_config JSONB NULL,
  draft_version INTEGER NOT NULL DEFAULT 1 CHECK (draft_version >= 1),
  published_version INTEGER NOT NULL DEFAULT 0 CHECK (published_version >= 0),
  draft_updated_at TIMESTAMPTZ NULL,
  published_at TIMESTAMPTZ NULL,
  updated_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_builder_configs_template
  ON public.store_builder_configs (active_template_id);

-- 3. Tabela imutável de histórico de versões e backups antes de troca de template
CREATE TABLE IF NOT EXISTS public.store_builder_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  source TEXT NOT NULL CHECK (source IN ('publish', 'template_apply', 'restore', 'manual_snapshot')),
  label TEXT NOT NULL,
  template_id TEXT NOT NULL,
  config JSONB NOT NULL,
  created_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_store_builder_versions_store_num UNIQUE (store_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_store_builder_versions_store_created
  ON public.store_builder_versions (store_id, created_at DESC);

-- 4. Trigger para impedir alteração de store_id após inserção
CREATE OR REPLACE FUNCTION public.prevent_builder_store_id_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.store_id IS DISTINCT FROM OLD.store_id THEN
    RAISE EXCEPTION 'store_id é imutável nas configurações do editor visual';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_store_builder_configs_immutable_store_id ON public.store_builder_configs;
CREATE TRIGGER trg_store_builder_configs_immutable_store_id
  BEFORE UPDATE ON public.store_builder_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_builder_store_id_change();

DROP TRIGGER IF EXISTS trg_store_builder_versions_immutable_store_id ON public.store_builder_versions;
CREATE TRIGGER trg_store_builder_versions_immutable_store_id
  BEFORE UPDATE ON public.store_builder_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_builder_store_id_change();

-- 5. Permissões mínimas e RLS estrito Multi-Tenant
REVOKE ALL ON public.store_builder_configs FROM anon;
REVOKE ALL ON public.store_builder_versions FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_builder_configs TO authenticated;
GRANT SELECT, INSERT ON public.store_builder_versions TO authenticated;

ALTER TABLE public.store_builder_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_builder_configs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.store_builder_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_builder_versions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS store_builder_configs_select_policy ON public.store_builder_configs;
CREATE POLICY store_builder_configs_select_policy
  ON public.store_builder_configs
  FOR SELECT
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager'])
    )
  );

DROP POLICY IF EXISTS store_builder_configs_insert_policy ON public.store_builder_configs;
CREATE POLICY store_builder_configs_insert_policy
  ON public.store_builder_configs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    )
  );

DROP POLICY IF EXISTS store_builder_configs_update_policy ON public.store_builder_configs;
CREATE POLICY store_builder_configs_update_policy
  ON public.store_builder_configs
  FOR UPDATE
  TO authenticated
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

DROP POLICY IF EXISTS store_builder_configs_delete_policy ON public.store_builder_configs;
CREATE POLICY store_builder_configs_delete_policy
  ON public.store_builder_configs
  FOR DELETE
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    )
  );

DROP POLICY IF EXISTS store_builder_versions_select_policy ON public.store_builder_versions;
CREATE POLICY store_builder_versions_select_policy
  ON public.store_builder_versions
  FOR SELECT
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager'])
    )
  );

DROP POLICY IF EXISTS store_builder_versions_insert_policy ON public.store_builder_versions;
CREATE POLICY store_builder_versions_insert_policy
  ON public.store_builder_versions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    )
  );

INSERT INTO public.system_metadata (key, value)
VALUES (
  'visual_store_builder',
  jsonb_build_object(
    'version', '1.0.0',
    'tables', jsonb_build_array('store_builder_configs', 'store_builder_versions'),
    'rls_enforced', true,
    'updated_at', NOW()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = NOW();

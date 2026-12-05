-- ============================================================================
-- Rollback manual da Migration 0008 (execução controlada pelo administrador)
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'objects'
  ) THEN
    BEGIN
      DROP POLICY IF EXISTS store_assets_tenant_delete ON storage.objects;
      DROP POLICY IF EXISTS store_assets_tenant_update ON storage.objects;
      DROP POLICY IF EXISTS store_assets_tenant_insert ON storage.objects;
      DROP POLICY IF EXISTS store_assets_public_select ON storage.objects;
    EXCEPTION
      WHEN insufficient_privilege THEN
        NULL;
    END;
  END IF;
END;
$$;

DROP FUNCTION IF EXISTS public.extract_storage_store_id(TEXT);

ALTER TABLE public.store_domains
  DROP COLUMN IF EXISTS verification_token;

ALTER TABLE public.store_settings
  DROP CONSTRAINT IF EXISTS chk_store_settings_font_family_allowed,
  DROP CONSTRAINT IF EXISTS chk_store_settings_text_color_hex,
  DROP CONSTRAINT IF EXISTS chk_store_settings_background_color_hex,
  DROP CONSTRAINT IF EXISTS chk_store_settings_favicon_url;

ALTER TABLE public.store_settings
  DROP COLUMN IF EXISTS text_color,
  DROP COLUMN IF EXISTS background_color,
  DROP COLUMN IF EXISTS favicon_url;

DELETE FROM public.system_metadata WHERE key = 'visual_identity_and_domains';
DELETE FROM public.schema_migrations WHERE version = '0008';

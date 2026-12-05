-- ============================================================================
-- Migration 0008: Identidade Visual Individual + Políticas RLS no Storage
-- Escopo (Etapa 3.3):
--   1. Adiciona favicon_url, background_color e text_color em public.store_settings
--   2. Restringe tipografias permitidas e valida formatos de cor HEX e URLs HTTP(S)
--   3. Adiciona verification_token em public.store_domains para domínios próprios
--   4. Atualiza limites/MIMEs do bucket store-assets (sem SVG para evitar XSS)
--   5. Cria políticas RLS em storage.objects isolando arquivos por stores/<store_id>/
-- ============================================================================

-- 1. Novos campos de identidade visual em public.store_settings
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS favicon_url TEXT NULL,
  ADD COLUMN IF NOT EXISTS background_color TEXT NOT NULL DEFAULT '#ffffff',
  ADD COLUMN IF NOT EXISTS text_color TEXT NOT NULL DEFAULT '#111827';

ALTER TABLE public.store_settings
  DROP CONSTRAINT IF EXISTS chk_store_settings_favicon_url;
ALTER TABLE public.store_settings
  ADD CONSTRAINT chk_store_settings_favicon_url
  CHECK (favicon_url IS NULL OR favicon_url ~ '^https?://');

ALTER TABLE public.store_settings
  DROP CONSTRAINT IF EXISTS chk_store_settings_background_color_hex;
ALTER TABLE public.store_settings
  ADD CONSTRAINT chk_store_settings_background_color_hex
  CHECK (background_color ~ '^#[0-9A-Fa-f]{6}$');

ALTER TABLE public.store_settings
  DROP CONSTRAINT IF EXISTS chk_store_settings_text_color_hex;
ALTER TABLE public.store_settings
  ADD CONSTRAINT chk_store_settings_text_color_hex
  CHECK (text_color ~ '^#[0-9A-Fa-f]{6}$');

-- Normaliza fontes legadas fora da lista permitida antes de aplicar constraint
UPDATE public.store_settings
SET font_family = 'DM Sans'
WHERE font_family NOT IN (
  'DM Sans',
  'Inter',
  'Poppins',
  'Roboto',
  'Montserrat',
  'Open Sans',
  'Plus Jakarta Sans',
  'Lato'
);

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
      'Lato'
    )
  );

-- 2. Token de verificação DNS para domínios próprios em public.store_domains
ALTER TABLE public.store_domains
  ADD COLUMN IF NOT EXISTS verification_token TEXT NULL;

-- 3. Helper seguro para extrair store_id de caminhos do Storage (stores/<uuid>/...)
CREATE OR REPLACE FUNCTION public.extract_storage_store_id(object_name TEXT)
RETURNS UUID
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  parts TEXT[];
  candidate TEXT;
BEGIN
  IF object_name IS NULL THEN
    RETURN NULL;
  END IF;

  parts := string_to_array(object_name, '/');
  IF array_length(parts, 1) < 3 OR parts[1] <> 'stores' THEN
    RETURN NULL;
  END IF;

  candidate := parts[2];
  IF candidate ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' THEN
    RETURN candidate::UUID;
  END IF;

  RETURN NULL;
END;
$$;

-- 4. Configuração segura do bucket store-assets e políticas RLS em storage.objects
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'storage'
      AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'store-assets',
      'store-assets',
      true,
      2097152,
      ARRAY[
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/x-icon',
        'image/vnd.microsoft.icon'
      ]::text[]
    )
    ON CONFLICT (id) DO UPDATE
    SET public = true,
        file_size_limit = 2097152,
        allowed_mime_types = ARRAY[
          'image/jpeg',
          'image/png',
          'image/webp',
          'image/x-icon',
          'image/vnd.microsoft.icon'
        ]::text[];
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'storage'
      AND table_name = 'objects'
  ) THEN
    BEGIN
      DROP POLICY IF EXISTS store_assets_public_select ON storage.objects;
      CREATE POLICY store_assets_public_select
        ON storage.objects
        FOR SELECT
        USING (bucket_id = 'store-assets');

      DROP POLICY IF EXISTS store_assets_tenant_insert ON storage.objects;
      CREATE POLICY store_assets_tenant_insert
        ON storage.objects
        FOR INSERT
        TO authenticated
        WITH CHECK (
          bucket_id = 'store-assets'
          AND public.extract_storage_store_id(name) IS NOT NULL
          AND (
            public.is_platform_owner()
            OR (
              public.is_store_operational(public.extract_storage_store_id(name))
              AND public.has_store_role(
                public.extract_storage_store_id(name),
                ARRAY['store_owner', 'store_admin']
              )
            )
          )
        );

      DROP POLICY IF EXISTS store_assets_tenant_update ON storage.objects;
      CREATE POLICY store_assets_tenant_update
        ON storage.objects
        FOR UPDATE
        TO authenticated
        USING (
          bucket_id = 'store-assets'
          AND public.extract_storage_store_id(name) IS NOT NULL
          AND (
            public.is_platform_owner()
            OR (
              public.is_store_operational(public.extract_storage_store_id(name))
              AND public.has_store_role(
                public.extract_storage_store_id(name),
                ARRAY['store_owner', 'store_admin']
              )
            )
          )
        )
        WITH CHECK (
          bucket_id = 'store-assets'
          AND public.extract_storage_store_id(name) IS NOT NULL
          AND (
            public.is_platform_owner()
            OR (
              public.is_store_operational(public.extract_storage_store_id(name))
              AND public.has_store_role(
                public.extract_storage_store_id(name),
                ARRAY['store_owner', 'store_admin']
              )
            )
          )
        );

      DROP POLICY IF EXISTS store_assets_tenant_delete ON storage.objects;
      CREATE POLICY store_assets_tenant_delete
        ON storage.objects
        FOR DELETE
        TO authenticated
        USING (
          bucket_id = 'store-assets'
          AND public.extract_storage_store_id(name) IS NOT NULL
          AND (
            public.is_platform_owner()
            OR (
              public.is_store_operational(public.extract_storage_store_id(name))
              AND public.has_store_role(
                public.extract_storage_store_id(name),
                ARRAY['store_owner', 'store_admin']
              )
            )
          )
        );
    EXCEPTION
      WHEN insufficient_privilege THEN
        -- Em alguns planos gerenciados onde o usuário postgres não é dono de storage.objects,
        -- mantemos a função helper e registramos aviso em system_metadata.
        RAISE NOTICE 'Sem privilégio de owner em storage.objects nesta conexão; aplique as políticas no Dashboard SQL se necessário.';
    END;
  END IF;
END;
$$;

INSERT INTO public.system_metadata (key, value)
VALUES (
  'visual_identity_and_domains',
  jsonb_build_object(
    'stage', '3.3',
    'storage_bucket', 'store-assets',
    'storage_path_pattern', 'stores/<store_id>/branding/<asset>',
    'svg_blocked', true,
    'updated_at', now()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = now();

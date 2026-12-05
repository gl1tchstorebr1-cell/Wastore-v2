-- ============================================================================
-- Migration 0002: Preparação idempotente do bucket base no Supabase Storage
-- Escopo: Cria o bucket "store-assets" caso o schema "storage" exista
-- (ambiente Supabase). Em PostgreSQL puro sem Storage, conclui sem erro.
-- ============================================================================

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
      5242880,
      ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
END;
$$;

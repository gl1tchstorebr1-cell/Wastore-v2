-- ============================================================================
-- Migration 0013: QR Codes da Loja (Multi-Tenant + RBAC + RLS Estrita)
-- Escopo:
--   1. Cria public.store_qr_codes com suporte a QR Codes estáticos e dinâmicos
--   2. Armazena configurações visuais, vínculo de recursos, auditoria e contadores
--   3. Garante imutabilidade de store_id e políticas RLS de menor privilégio
--      para os 5 papéis (owner, admin, manager, attendant, cashier)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.store_qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  short_code TEXT NULL UNIQUE,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  qr_type TEXT NOT NULL CHECK (
    qr_type IN (
      'site',
      'product',
      'category',
      'pix',
      'instagram',
      'whatsapp',
      'coupon',
      'tracking',
      'review',
      'contact'
    )
  ),
  mode TEXT NOT NULL DEFAULT 'static' CHECK (mode IN ('static', 'dynamic')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  target_url TEXT NULL,
  encoded_content TEXT NOT NULL CHECK (length(trim(encoded_content)) BETWEEN 1 AND 2500),
  payload_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  design_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  resource_type TEXT NULL,
  resource_id TEXT NULL,
  resource_label TEXT NULL,
  campaign_tag TEXT NULL,
  scan_count INTEGER NOT NULL DEFAULT 0 CHECK (scan_count >= 0),
  download_count INTEGER NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  created_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name TEXT NULL,
  updated_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by_name TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_store_qr_codes_dynamic_short_code CHECK (
    (mode = 'static')
    OR (mode = 'dynamic' AND short_code IS NOT NULL AND length(trim(short_code)) BETWEEN 4 AND 32)
  )
);

CREATE INDEX IF NOT EXISTS idx_store_qr_codes_store_created
  ON public.store_qr_codes (store_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_store_qr_codes_store_type
  ON public.store_qr_codes (store_id, qr_type);

CREATE INDEX IF NOT EXISTS idx_store_qr_codes_short_code_active
  ON public.store_qr_codes (short_code)
  WHERE short_code IS NOT NULL AND is_active = TRUE;

-- Imutabilidade de store_id e atualização automática de updated_at
CREATE OR REPLACE FUNCTION public.prevent_qr_code_store_id_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.store_id IS DISTINCT FROM OLD.store_id THEN
    RAISE EXCEPTION 'store_id é imutável em store_qr_codes';
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_store_qr_codes_immutable_store_id ON public.store_qr_codes;
CREATE TRIGGER trg_store_qr_codes_immutable_store_id
  BEFORE UPDATE ON public.store_qr_codes
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_qr_code_store_id_change();

-- Permissões mínimas e RLS estrita
REVOKE ALL ON public.store_qr_codes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_qr_codes TO authenticated;

ALTER TABLE public.store_qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_qr_codes FORCE ROW LEVEL SECURITY;

-- SELECT:
--   platform_owner: acesso total
--   store_owner / store_admin / manager / attendant: todos os QR Codes da loja ativa
--   cashier: apenas tipos pix, product e tracking da loja ativa
DROP POLICY IF EXISTS store_qr_codes_select_policy ON public.store_qr_codes;
CREATE POLICY store_qr_codes_select_policy
  ON public.store_qr_codes
  FOR SELECT
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND (
        public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant'])
        OR (
          public.has_store_role(store_id, ARRAY['cashier'])
          AND qr_type IN ('pix', 'product', 'tracking')
        )
      )
    )
  );

-- INSERT:
--   platform_owner, store_owner, store_admin e manager podem criar
DROP POLICY IF EXISTS store_qr_codes_insert_policy ON public.store_qr_codes;
CREATE POLICY store_qr_codes_insert_policy
  ON public.store_qr_codes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager'])
    )
  );

-- UPDATE:
--   platform_owner, store_owner, store_admin e manager podem editar
DROP POLICY IF EXISTS store_qr_codes_update_policy ON public.store_qr_codes;
CREATE POLICY store_qr_codes_update_policy
  ON public.store_qr_codes
  FOR UPDATE
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager'])
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager'])
    )
  );

-- DELETE:
--   apenas platform_owner, store_owner e store_admin podem excluir (manager não exclui)
DROP POLICY IF EXISTS store_qr_codes_delete_policy ON public.store_qr_codes;
CREATE POLICY store_qr_codes_delete_policy
  ON public.store_qr_codes
  FOR DELETE
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    )
  );

INSERT INTO public.system_metadata (key, value)
VALUES (
  'store_qr_codes',
  jsonb_build_object(
    'version', '1.0.0',
    'tables', jsonb_build_array('store_qr_codes'),
    'rls_enforced', true,
    'updated_at', NOW()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = NOW();

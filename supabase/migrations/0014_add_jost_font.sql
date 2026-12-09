-- ============================================================================
-- Migration 0014: Adiciona a fonte segura 'Jost' à allowlist de store_settings
-- ============================================================================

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
      'Cormorant Garamond',
      'Jost'
    )
  );

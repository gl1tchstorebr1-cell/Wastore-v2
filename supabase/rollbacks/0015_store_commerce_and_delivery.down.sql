-- ============================================================================
-- Rollback 0015: Remove tabelas de catálogo, pedidos, avaliações, fidelidade,
--                CRM e configurações comerciais de entrega/funcionamento
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'store_orders'
    ) THEN
      ALTER PUBLICATION supabase_realtime DROP TABLE public.store_orders;
    END IF;
    IF EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'store_products'
    ) THEN
      ALTER PUBLICATION supabase_realtime DROP TABLE public.store_products;
    END IF;
    IF EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'store_categories'
    ) THEN
      ALTER PUBLICATION supabase_realtime DROP TABLE public.store_categories;
    END IF;
  END IF;
END
$$;

DROP TABLE IF EXISTS public.store_commerce_config;
DROP TABLE IF EXISTS public.store_crm_profiles;
DROP TABLE IF EXISTS public.store_customer_points;
DROP TABLE IF EXISTS public.store_reviews;
DROP TABLE IF EXISTS public.store_orders;
DROP TABLE IF EXISTS public.store_coupons;
DROP TABLE IF EXISTS public.store_products;
DROP TABLE IF EXISTS public.store_categories;

DROP FUNCTION IF EXISTS public.prevent_commerce_store_id_change();

DELETE FROM public.system_metadata WHERE key = 'store_commerce_and_delivery';

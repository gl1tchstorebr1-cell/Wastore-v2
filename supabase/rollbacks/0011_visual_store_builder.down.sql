-- Rollback 0011: Remove Visual Store Builder tables and policies
DROP TRIGGER IF EXISTS trg_store_builder_versions_immutable_store_id ON public.store_builder_versions;
DROP TRIGGER IF EXISTS trg_store_builder_configs_immutable_store_id ON public.store_builder_configs;
DROP FUNCTION IF EXISTS public.prevent_builder_store_id_change();
DROP TABLE IF EXISTS public.store_builder_versions;
DROP TABLE IF EXISTS public.store_builder_configs;
DELETE FROM public.system_metadata WHERE key = 'visual_store_builder';

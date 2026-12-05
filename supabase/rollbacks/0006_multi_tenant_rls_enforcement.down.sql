-- ============================================================================
-- Rollback manual da Migration 0006
-- ============================================================================

BEGIN;

DROP FUNCTION IF EXISTS public.is_store_operational(UUID);
DELETE FROM public.system_metadata WHERE key = 'multi_tenant_context';
DELETE FROM public.schema_migrations WHERE version = '0006';

COMMIT;

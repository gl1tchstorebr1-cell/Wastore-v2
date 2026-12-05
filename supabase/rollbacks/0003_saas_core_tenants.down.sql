-- ============================================================================
-- Rollback manual da Migration 0003 (reversibilidade controlada)
-- ATENÇÃO: executar SOMENTE após o rollback 0004 e apenas quando for seguro
-- remover as tabelas do núcleo SaaS (ex.: ambiente de desenvolvimento/testes).
-- ============================================================================

BEGIN;

DROP TABLE IF EXISTS public.store_domains;
DROP TABLE IF EXISTS public.store_settings;
DROP TABLE IF EXISTS public.store_members;
DROP TABLE IF EXISTS public.stores;
DROP TABLE IF EXISTS public.platform_roles;
DROP TABLE IF EXISTS public.profiles;

DELETE FROM public.system_metadata WHERE key = 'saas_core_schema';
DELETE FROM public.schema_migrations WHERE version = '0003';

COMMIT;

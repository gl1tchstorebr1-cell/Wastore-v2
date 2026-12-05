-- Rollback manual da Migration 0010 (executar apenas se necessário reverter)
DROP POLICY IF EXISTS platform_audit_logs_owner_insert ON public.platform_audit_logs;
DROP POLICY IF EXISTS platform_audit_logs_owner_select ON public.platform_audit_logs;
DROP POLICY IF EXISTS platform_settings_owner_update ON public.platform_settings;
DROP POLICY IF EXISTS platform_settings_owner_select ON public.platform_settings;

DROP TRIGGER IF EXISTS trg_platform_audit_logs_immutable ON public.platform_audit_logs;
DROP FUNCTION IF EXISTS public.prevent_platform_audit_log_mutation();
DROP TABLE IF EXISTS public.platform_audit_logs;

DROP TRIGGER IF EXISTS trg_platform_settings_set_updated_at ON public.platform_settings;
DROP TABLE IF EXISTS public.platform_settings;

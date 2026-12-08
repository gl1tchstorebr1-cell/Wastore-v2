-- Rollback da Migration 0012: Infraestrutura de Notificações Push Web

DELETE FROM public.system_metadata WHERE key = 'pwa_push_notifications';

DROP TABLE IF EXISTS public.push_notification_preferences;
DROP TABLE IF EXISTS public.push_subscriptions;
DROP FUNCTION IF EXISTS public.prevent_push_store_id_change();

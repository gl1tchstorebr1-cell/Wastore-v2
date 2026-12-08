-- ============================================================================
-- Migration 0012: Infraestrutura de Notificações Push Web (VAPID) Multi-Tenant
-- Escopo:
--   1. Cria public.push_subscriptions (inscrições de dispositivos de lojistas e clientes)
--   2. Cria public.push_notification_preferences (preferências por usuário e loja)
--   3. Garante imutabilidade de store_id e políticas RLS estritas de menor privilégio
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  audience TEXT NOT NULL CHECK (audience IN ('merchant', 'customer')),
  order_reference TEXT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth_secret TEXT NOT NULL,
  device_label TEXT NULL,
  user_agent TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  failure_count INTEGER NOT NULL DEFAULT 0 CHECK (failure_count >= 0),
  last_error TEXT NULL,
  last_sent_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_push_subscriptions_store_endpoint UNIQUE (store_id, endpoint),
  CONSTRAINT chk_push_subscriptions_audience_binding CHECK (
    (audience = 'merchant' AND user_id IS NOT NULL)
    OR (audience = 'customer' AND order_reference IS NOT NULL AND length(trim(order_reference)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_store_audience_active
  ON public.push_subscriptions (store_id, audience, is_active);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_store
  ON public.push_subscriptions (user_id, store_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_customer_order
  ON public.push_subscriptions (store_id, order_reference)
  WHERE audience = 'customer' AND is_active = TRUE;

CREATE TABLE IF NOT EXISTS public.push_notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  new_order BOOLEAN NOT NULL DEFAULT TRUE,
  order_canceled BOOLEAN NOT NULL DEFAULT TRUE,
  payment_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  low_stock BOOLEAN NOT NULL DEFAULT TRUE,
  new_review BOOLEAN NOT NULL DEFAULT TRUE,
  system_updates BOOLEAN NOT NULL DEFAULT TRUE,
  admin_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_push_preferences_store_user UNIQUE (store_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_push_preferences_store_user
  ON public.push_notification_preferences (store_id, user_id);

-- Imutabilidade de store_id após criação
CREATE OR REPLACE FUNCTION public.prevent_push_store_id_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.store_id IS DISTINCT FROM OLD.store_id THEN
    RAISE EXCEPTION 'store_id é imutável nas tabelas de notificações push';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_subscriptions_immutable_store_id ON public.push_subscriptions;
CREATE TRIGGER trg_push_subscriptions_immutable_store_id
  BEFORE UPDATE ON public.push_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_push_store_id_change();

DROP TRIGGER IF EXISTS trg_push_preferences_immutable_store_id ON public.push_notification_preferences;
CREATE TRIGGER trg_push_preferences_immutable_store_id
  BEFORE UPDATE ON public.push_notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_push_store_id_change();

-- Permissões mínimas e RLS estrito
REVOKE ALL ON public.push_subscriptions FROM anon;
REVOKE ALL ON public.push_notification_preferences FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_notification_preferences TO authenticated;

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.push_notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_notification_preferences FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS push_subscriptions_select_policy ON public.push_subscriptions;
CREATE POLICY push_subscriptions_select_policy
  ON public.push_subscriptions
  FOR SELECT
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND audience = 'merchant'
      AND user_id = auth.uid()
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS push_subscriptions_insert_policy ON public.push_subscriptions;
CREATE POLICY push_subscriptions_insert_policy
  ON public.push_subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND audience = 'merchant'
      AND user_id = auth.uid()
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS push_subscriptions_update_policy ON public.push_subscriptions;
CREATE POLICY push_subscriptions_update_policy
  ON public.push_subscriptions
  FOR UPDATE
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND audience = 'merchant'
      AND user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND audience = 'merchant'
      AND user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS push_subscriptions_delete_policy ON public.push_subscriptions;
CREATE POLICY push_subscriptions_delete_policy
  ON public.push_subscriptions
  FOR DELETE
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      audience = 'merchant'
      AND user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS push_preferences_select_policy ON public.push_notification_preferences;
CREATE POLICY push_preferences_select_policy
  ON public.push_notification_preferences
  FOR SELECT
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND user_id = auth.uid()
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS push_preferences_insert_policy ON public.push_notification_preferences;
CREATE POLICY push_preferences_insert_policy
  ON public.push_notification_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND user_id = auth.uid()
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS push_preferences_update_policy ON public.push_notification_preferences;
CREATE POLICY push_preferences_update_policy
  ON public.push_notification_preferences
  FOR UPDATE
  TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND user_id = auth.uid()
    )
  );

INSERT INTO public.system_metadata (key, value)
VALUES (
  'pwa_push_notifications',
  jsonb_build_object(
    'version', '1.0.0',
    'tables', jsonb_build_array('push_subscriptions', 'push_notification_preferences'),
    'rls_enforced', true,
    'updated_at', NOW()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = NOW();

-- ============================================================================
-- Migration 0015: Persistência Real de Catálogo, Pedidos, Cupons, Avaliações,
--                 Fidelidade, CRM e Regras de Entrega/Funcionamento + Realtime
-- Escopo:
--   1. Cria tabelas relacionais com store_id + RLS estrita (ENABLE + FORCE):
--      - public.store_categories
--      - public.store_products
--      - public.store_coupons
--      - public.store_orders
--      - public.store_reviews
--      - public.store_customer_points
--      - public.store_crm_profiles
--      - public.store_commerce_config
--   2. Triggers de imutabilidade de store_id e updated_at automático
--   3. Políticas RBAC de menor privilégio para os 5 papéis da loja
--   4. Publicação segura em supabase_realtime (quando disponível) para
--      atualização instantânea de pedidos e catálogo entre dispositivos
-- ============================================================================

-- Função genérica reutilizável para proteger store_id e atualizar updated_at
CREATE OR REPLACE FUNCTION public.prevent_commerce_store_id_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.store_id IS DISTINCT FROM OLD.store_id THEN
    RAISE EXCEPTION 'store_id é imutável em %', TG_TABLE_NAME;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

-- 1. Categorias do catálogo
CREATE TABLE IF NOT EXISTS public.store_categories (
  id TEXT NOT NULL,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  order_index INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, id)
);

CREATE INDEX IF NOT EXISTS idx_store_categories_store_order
  ON public.store_categories (store_id, order_index ASC, name ASC);

DROP TRIGGER IF EXISTS trg_store_categories_immutable_store_id ON public.store_categories;
CREATE TRIGGER trg_store_categories_immutable_store_id
  BEFORE UPDATE ON public.store_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_commerce_store_id_change();

-- 2. Produtos do catálogo
CREATE TABLE IF NOT EXISTS public.store_products (
  id TEXT NOT NULL,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  category_name TEXT NOT NULL DEFAULT 'Geral',
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 180),
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  promotion_price NUMERIC(12, 2) NULL CHECK (promotion_price IS NULL OR promotion_price >= 0),
  image_url TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  on_offer BOOLEAN NOT NULL DEFAULT FALSE,
  is_upsell_featured BOOLEAN NOT NULL DEFAULT FALSE,
  ref TEXT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, id)
);

CREATE INDEX IF NOT EXISTS idx_store_products_store_active
  ON public.store_products (store_id, active, category_name);

DROP TRIGGER IF EXISTS trg_store_products_immutable_store_id ON public.store_products;
CREATE TRIGGER trg_store_products_immutable_store_id
  BEFORE UPDATE ON public.store_products
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_commerce_store_id_change();

-- 3. Cupons de desconto
CREATE TABLE IF NOT EXISTS public.store_coupons (
  id TEXT NOT NULL,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (length(trim(code)) BETWEEN 1 AND 64),
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(12, 2) NOT NULL CHECK (discount_value >= 0),
  max_discount_value NUMERIC(12, 2) NULL CHECK (max_discount_value IS NULL OR max_discount_value >= 0),
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  expires_at TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_store_coupons_store_code_upper
  ON public.store_coupons (store_id, upper(code));

DROP TRIGGER IF EXISTS trg_store_coupons_immutable_store_id ON public.store_coupons;
CREATE TRIGGER trg_store_coupons_immutable_store_id
  BEFORE UPDATE ON public.store_coupons
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_commerce_store_id_change();

-- 4. Pedidos da loja (Realtime habilitado)
CREATE TABLE IF NOT EXISTS public.store_orders (
  id TEXT NOT NULL,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL CHECK (length(trim(customer_name)) BETWEEN 1 AND 160),
  customer_phone TEXT NULL,
  method TEXT NOT NULL CHECK (method IN ('delivery', 'pickup')),
  status TEXT NOT NULL DEFAULT 'Novo' CHECK (
    status IN ('Novo', 'Em Preparação', 'Saiu para Entrega', 'Concluído', 'Cancelado')
  ),
  payment_method TEXT NOT NULL DEFAULT 'A combinar',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid')),
  total_value NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_value >= 0),
  delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  discount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  final_value NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (final_value >= 0),
  coupon_code TEXT NULL,
  scheduled_for TEXT NULL,
  estimated_delivery_text TEXT NULL,
  delivery_distance_km NUMERIC(8, 2) NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, id)
);

CREATE INDEX IF NOT EXISTS idx_store_orders_store_created
  ON public.store_orders (store_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_store_orders_store_status
  ON public.store_orders (store_id, status, created_at DESC);

DROP TRIGGER IF EXISTS trg_store_orders_immutable_store_id ON public.store_orders;
CREATE TRIGGER trg_store_orders_immutable_store_id
  BEFORE UPDATE ON public.store_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_commerce_store_id_change();

-- 5. Avaliações de produtos
CREATE TABLE IF NOT EXISTS public.store_reviews (
  id TEXT NOT NULL,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  product_name TEXT NULL,
  order_id TEXT NULL,
  customer_name TEXT NOT NULL CHECK (length(trim(customer_name)) BETWEEN 1 AND 120),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, id)
);

CREATE INDEX IF NOT EXISTS idx_store_reviews_store_product
  ON public.store_reviews (store_id, product_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_store_reviews_immutable_store_id ON public.store_reviews;
CREATE TRIGGER trg_store_reviews_immutable_store_id
  BEFORE UPDATE ON public.store_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_commerce_store_id_change();

-- 6. Pontos de fidelidade por cliente
CREATE TABLE IF NOT EXISTS public.store_customer_points (
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  phone TEXT NOT NULL CHECK (length(trim(phone)) BETWEEN 6 AND 32),
  customer_name TEXT NULL,
  points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  total_spent NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_spent >= 0),
  orders_count INTEGER NOT NULL DEFAULT 0 CHECK (orders_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, phone)
);

DROP TRIGGER IF EXISTS trg_store_customer_points_immutable_store_id ON public.store_customer_points;
CREATE TRIGGER trg_store_customer_points_immutable_store_id
  BEFORE UPDATE ON public.store_customer_points
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_commerce_store_id_change();

-- 7. Perfis CRM de clientes (tags, notas, último contato)
CREATE TABLE IF NOT EXISTS public.store_crm_profiles (
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  phone_key TEXT NOT NULL CHECK (length(trim(phone_key)) BETWEEN 1 AND 64),
  name TEXT NULL,
  display_phone TEXT NULL,
  notes TEXT NOT NULL DEFAULT '',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_contacted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, phone_key)
);

DROP TRIGGER IF EXISTS trg_store_crm_profiles_immutable_store_id ON public.store_crm_profiles;
CREATE TRIGGER trg_store_crm_profiles_immutable_store_id
  BEFORE UPDATE ON public.store_crm_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_commerce_store_id_change();

-- 8. Configurações operacionais comerciais (regras de entrega, horários, upsell, fidelidade)
CREATE TABLE IF NOT EXISTS public.store_commerce_config (
  store_id UUID PRIMARY KEY REFERENCES public.stores(id) ON DELETE CASCADE,
  settings_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_store_commerce_config_immutable_store_id ON public.store_commerce_config;
CREATE TRIGGER trg_store_commerce_config_immutable_store_id
  BEFORE UPDATE ON public.store_commerce_config
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_commerce_store_id_change();

-- ============================================================================
-- Permissões mínimas e RLS estrita (ENABLE + FORCE) em todas as tabelas
-- ============================================================================

REVOKE ALL ON public.store_categories FROM anon;
REVOKE ALL ON public.store_products FROM anon;
REVOKE ALL ON public.store_coupons FROM anon;
REVOKE ALL ON public.store_orders FROM anon;
REVOKE ALL ON public.store_reviews FROM anon;
REVOKE ALL ON public.store_customer_points FROM anon;
REVOKE ALL ON public.store_crm_profiles FROM anon;
REVOKE ALL ON public.store_commerce_config FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_coupons TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_reviews TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_customer_points TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_crm_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_commerce_config TO authenticated;

ALTER TABLE public.store_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_categories FORCE ROW LEVEL SECURITY;

ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_products FORCE ROW LEVEL SECURITY;

ALTER TABLE public.store_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_coupons FORCE ROW LEVEL SECURITY;

ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders FORCE ROW LEVEL SECURITY;

ALTER TABLE public.store_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_reviews FORCE ROW LEVEL SECURITY;

ALTER TABLE public.store_customer_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_customer_points FORCE ROW LEVEL SECURITY;

ALTER TABLE public.store_crm_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_crm_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.store_commerce_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_commerce_config FORCE ROW LEVEL SECURITY;

-- Policies: store_categories (leitura: todos da loja; escrita: owner, admin, manager)
DROP POLICY IF EXISTS store_categories_select_policy ON public.store_categories;
CREATE POLICY store_categories_select_policy ON public.store_categories
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_categories_write_policy ON public.store_categories;
CREATE POLICY store_categories_write_policy ON public.store_categories
  FOR ALL TO authenticated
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

-- Policies: store_products (leitura: todos da loja; escrita: owner, admin, manager)
DROP POLICY IF EXISTS store_products_select_policy ON public.store_products;
CREATE POLICY store_products_select_policy ON public.store_products
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_products_write_policy ON public.store_products;
CREATE POLICY store_products_write_policy ON public.store_products
  FOR ALL TO authenticated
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

-- Policies: store_coupons (leitura: todos da loja; escrita: owner, admin, manager)
DROP POLICY IF EXISTS store_coupons_select_policy ON public.store_coupons;
CREATE POLICY store_coupons_select_policy ON public.store_coupons
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_coupons_write_policy ON public.store_coupons;
CREATE POLICY store_coupons_write_policy ON public.store_coupons
  FOR ALL TO authenticated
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

-- Policies: store_orders (leitura/gestão: todos os papéis operacionais; exclusão em massa: owner/admin)
DROP POLICY IF EXISTS store_orders_select_policy ON public.store_orders;
CREATE POLICY store_orders_select_policy ON public.store_orders
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_orders_insert_update_policy ON public.store_orders;
CREATE POLICY store_orders_insert_update_policy ON public.store_orders
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_orders_update_policy ON public.store_orders;
CREATE POLICY store_orders_update_policy ON public.store_orders
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_orders_delete_policy ON public.store_orders;
CREATE POLICY store_orders_delete_policy ON public.store_orders
  FOR DELETE TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin'])
    )
  );

-- Policies: store_reviews
DROP POLICY IF EXISTS store_reviews_select_policy ON public.store_reviews;
CREATE POLICY store_reviews_select_policy ON public.store_reviews
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_reviews_write_policy ON public.store_reviews;
CREATE POLICY store_reviews_write_policy ON public.store_reviews
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant'])
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant'])
    )
  );

-- Policies: store_customer_points
DROP POLICY IF EXISTS store_customer_points_select_policy ON public.store_customer_points;
CREATE POLICY store_customer_points_select_policy ON public.store_customer_points
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_customer_points_write_policy ON public.store_customer_points;
CREATE POLICY store_customer_points_write_policy ON public.store_customer_points
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant'])
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant'])
    )
  );

-- Policies: store_crm_profiles
DROP POLICY IF EXISTS store_crm_profiles_select_policy ON public.store_crm_profiles;
CREATE POLICY store_crm_profiles_select_policy ON public.store_crm_profiles
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_crm_profiles_write_policy ON public.store_crm_profiles;
CREATE POLICY store_crm_profiles_write_policy ON public.store_crm_profiles
  FOR ALL TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant'])
    )
  )
  WITH CHECK (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant'])
    )
  );

-- Policies: store_commerce_config
DROP POLICY IF EXISTS store_commerce_config_select_policy ON public.store_commerce_config;
CREATE POLICY store_commerce_config_select_policy ON public.store_commerce_config
  FOR SELECT TO authenticated
  USING (
    public.is_platform_owner()
    OR (
      public.is_store_operational(store_id)
      AND public.has_store_role(store_id, ARRAY['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'])
    )
  );

DROP POLICY IF EXISTS store_commerce_config_write_policy ON public.store_commerce_config;
CREATE POLICY store_commerce_config_write_policy ON public.store_commerce_config
  FOR ALL TO authenticated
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

-- Habilita Supabase Realtime para pedidos e catálogo quando a publicação existir
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'store_orders'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.store_orders;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'store_products'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.store_products;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'store_categories'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.store_categories;
    END IF;
  END IF;
END
$$;

INSERT INTO public.system_metadata (key, value)
VALUES (
  'store_commerce_and_delivery',
  jsonb_build_object(
    'version', '1.0.0',
    'tables', jsonb_build_array(
      'store_categories',
      'store_products',
      'store_coupons',
      'store_orders',
      'store_reviews',
      'store_customer_points',
      'store_crm_profiles',
      'store_commerce_config'
    ),
    'rls_enforced', true,
    'realtime_enabled', true,
    'updated_at', NOW()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = NOW();

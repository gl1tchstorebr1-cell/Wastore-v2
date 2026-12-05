-- ============================================================================
-- Migration 0003: Modelagem do núcleo Multi-Tenant do SaaS
-- Escopo:
--   - Camada de identidade estendida do Supabase Auth: public.profiles
--   - Camada global da plataforma (separada dos tenants): public.platform_roles
--   - Camada de estabelecimentos (tenants): public.stores, public.store_members,
--     public.store_settings, public.store_domains
--
-- Regras de segurança aplicadas no schema:
--   - UUID em todas as chaves primárias e estrangeiras
--   - TIMESTAMPTZ em todos os timestamps
--   - Nenhuma senha armazenada manualmente (autenticação exclusiva via Supabase Auth)
--   - Slugs únicos (case-insensitive) e proteção contra slugs reservados de rotas
--   - Associação única por (store_id, user_id) em store_members
--   - Separação estrita entre papéis globais da plataforma e papéis por loja
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. public.profiles (perfil estendido vinculado 1:1 ao Supabase Auth)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_profiles_full_name_length
    CHECK (char_length(btrim(full_name)) BETWEEN 2 AND 120),
  CONSTRAINT chk_profiles_phone_format
    CHECK (phone IS NULL OR phone ~ '^[0-9+\-\s()]{8,25}$')
);

-- Vincula profiles.id -> auth.users(id) quando o schema auth (Supabase) estiver presente
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'auth'
      AND table_name = 'users'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_profiles_auth_user'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT fk_profiles_auth_user
      FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END;
$$;

COMMENT ON TABLE public.profiles IS
  'Perfil estendido de usuários autenticados pelo Supabase Auth. Não armazena senhas nem papéis globais.';

CREATE INDEX IF NOT EXISTS idx_profiles_created_at
  ON public.profiles (created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. public.platform_roles (camada GLOBAL da plataforma — isolada de tenants)
--    Impede mistura de privilégios globais com dados comerciais e impede
--    auto-atribuição de platform_owner pelo cliente.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_roles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  granted_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_platform_roles_role_valid
    CHECK (role IN ('platform_owner', 'platform_admin', 'platform_support')),
  CONSTRAINT chk_platform_roles_status_valid
    CHECK (status IN ('active', 'revoked'))
);

COMMENT ON TABLE public.platform_roles IS
  'Papéis globais da plataforma (ex.: platform_owner). Isolada das tabelas de lojas e bloqueada para escrita via cliente.';

CREATE INDEX IF NOT EXISTS idx_platform_roles_active_role
  ON public.platform_roles (role)
  WHERE status = 'active';

-- ----------------------------------------------------------------------------
-- 3. public.stores (estabelecimentos / tenants independentes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'trial',
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_stores_slug UNIQUE (slug),
  CONSTRAINT chk_stores_name_length
    CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  CONSTRAINT chk_stores_slug_lowercase
    CHECK (slug = lower(slug)),
  CONSTRAINT chk_stores_slug_format
    CHECK (char_length(slug) BETWEEN 3 AND 63 AND slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT chk_stores_slug_not_reserved
    CHECK (
      slug NOT IN (
        'admin', 'api', 'app', 'assets', 'auth', 'billing', 'checkout',
        'dashboard', 'docs', 'health', 'help', 'login', 'logout', 'owner',
        'pedido', 'pedidos', 'platform', 'pricing', 'public', 'register',
        'root', 'settings', 'signup', 'static', 'status', 'store', 'stores',
        'superadmin', 'support', 'system', 'webhooks', 'www'
      )
    ),
  CONSTRAINT chk_stores_status_valid
    CHECK (status IN ('trial', 'active', 'suspended', 'archived'))
);

COMMENT ON TABLE public.stores IS
  'Estabelecimentos (tenants) independentes da plataforma SaaS.';

CREATE UNIQUE INDEX IF NOT EXISTS idx_stores_slug_lower_unique
  ON public.stores (lower(slug));

CREATE INDEX IF NOT EXISTS idx_stores_owner_id
  ON public.stores (owner_id);

CREATE INDEX IF NOT EXISTS idx_stores_status
  ON public.stores (status);

CREATE INDEX IF NOT EXISTS idx_stores_created_at
  ON public.stores (created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. public.store_members (associação usuário <-> loja e papel no tenant)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_store_members_store_user UNIQUE (store_id, user_id),
  CONSTRAINT chk_store_members_role_valid
    CHECK (role IN ('owner', 'manager', 'staff')),
  CONSTRAINT chk_store_members_status_valid
    CHECK (status IN ('invited', 'active', 'suspended', 'removed'))
);

COMMENT ON TABLE public.store_members IS
  'Vínculo entre usuários e estabelecimentos com papel restrito ao escopo do tenant (nunca platform_owner).';

CREATE INDEX IF NOT EXISTS idx_store_members_user_id
  ON public.store_members (user_id);

CREATE INDEX IF NOT EXISTS idx_store_members_store_status
  ON public.store_members (store_id, status);

CREATE INDEX IF NOT EXISTS idx_store_members_active_lookup
  ON public.store_members (user_id, store_id, role)
  WHERE status = 'active';

-- ----------------------------------------------------------------------------
-- 5. public.store_settings (identidade visual, aparência e configurações gerais 1:1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  logo_url TEXT NULL,
  primary_color TEXT NOT NULL DEFAULT '#0012d5',
  secondary_color TEXT NOT NULL DEFAULT '#111827',
  accent_color TEXT NOT NULL DEFAULT '#16a34a',
  font_family TEXT NOT NULL DEFAULT 'DM Sans',
  appearance_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  general_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_store_settings_store_id UNIQUE (store_id),
  CONSTRAINT chk_store_settings_logo_url
    CHECK (logo_url IS NULL OR logo_url ~ '^https?://'),
  CONSTRAINT chk_store_settings_primary_color_hex
    CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT chk_store_settings_secondary_color_hex
    CHECK (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT chk_store_settings_accent_color_hex
    CHECK (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT chk_store_settings_font_family_length
    CHECK (char_length(btrim(font_family)) BETWEEN 2 AND 80),
  CONSTRAINT chk_store_settings_appearance_json_object
    CHECK (jsonb_typeof(appearance_config) = 'object'),
  CONSTRAINT chk_store_settings_general_json_object
    CHECK (jsonb_typeof(general_config) = 'object')
);

COMMENT ON TABLE public.store_settings IS
  'Identidade visual independente, aparência e configurações gerais de cada estabelecimento (relação 1:1 com stores).';

-- ----------------------------------------------------------------------------
-- 6. public.store_domains (subdomínios e domínios personalizados por loja)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  hostname TEXT NOT NULL,
  domain_type TEXT NOT NULL DEFAULT 'subdomain',
  verification_status TEXT NOT NULL DEFAULT 'pending',
  is_primary BOOLEAN NOT NULL DEFAULT false,
  verified_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_store_domains_hostname UNIQUE (hostname),
  CONSTRAINT chk_store_domains_hostname_lowercase
    CHECK (hostname = lower(hostname)),
  CONSTRAINT chk_store_domains_hostname_format
    CHECK (
      char_length(hostname) BETWEEN 4 AND 253
      AND hostname ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$'
    ),
  CONSTRAINT chk_store_domains_type_valid
    CHECK (domain_type IN ('subdomain', 'custom')),
  CONSTRAINT chk_store_domains_verification_status_valid
    CHECK (verification_status IN ('pending', 'verified', 'failed', 'disabled')),
  CONSTRAINT chk_store_domains_verified_at_consistency
    CHECK (verification_status <> 'verified' OR verified_at IS NOT NULL)
);

COMMENT ON TABLE public.store_domains IS
  'Domínios e subdomínios vinculados a cada estabelecimento para resolução multi-tenant por host.';

CREATE INDEX IF NOT EXISTS idx_store_domains_store_id
  ON public.store_domains (store_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_store_domains_one_primary_per_store
  ON public.store_domains (store_id)
  WHERE is_primary = true;

CREATE INDEX IF NOT EXISTS idx_store_domains_verified_hostname
  ON public.store_domains (hostname)
  WHERE verification_status = 'verified';

-- Registra metadado de evolução do schema
INSERT INTO public.system_metadata (key, value)
VALUES (
  'saas_core_schema',
  jsonb_build_object(
    'stage', '2.2',
    'tables', jsonb_build_array(
      'profiles',
      'platform_roles',
      'stores',
      'store_members',
      'store_settings',
      'store_domains'
    ),
    'created_at', now()
  )
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = now();

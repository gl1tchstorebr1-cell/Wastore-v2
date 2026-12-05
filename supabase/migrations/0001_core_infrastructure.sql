-- ============================================================================
-- Migration 0001: Infraestrutura inicial e núcleo do banco PostgreSQL/Supabase
-- Escopo: APENAS extensões, controle de migrations, função utilitária e
-- metadados internos do sistema. Nenhuma tabela comercial é criada nesta etapa.
-- ============================================================================

-- 1. Extensão padrão para geração de UUIDs seguros (gen_random_uuid)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Tabela de controle de migrations versionadas (idempotente)
CREATE TABLE IF NOT EXISTS public.schema_migrations (
  version TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  checksum TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Protege contra acesso público via PostgREST (acessível apenas via servidor/service_role)
ALTER TABLE public.schema_migrations ENABLE ROW LEVEL SECURITY;

-- 3. Função padrão para atualização automática de colunas updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 4. Tabela interna de metadados de infraestrutura (sem dados comerciais)
CREATE TABLE IF NOT EXISTS public.system_metadata (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.system_metadata ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_system_metadata_updated_at'
  ) THEN
    CREATE TRIGGER trg_system_metadata_updated_at
    BEFORE UPDATE ON public.system_metadata
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();
  END IF;
END;
$$;

INSERT INTO public.system_metadata (key, value)
VALUES (
  'core_infrastructure',
  jsonb_build_object(
    'stage', '2.1',
    'initialized_at', now()
  )
)
ON CONFLICT (key) DO NOTHING;

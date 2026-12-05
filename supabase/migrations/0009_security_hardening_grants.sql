-- Migration 0009: Endurecimento de privilégios SQL (menor privilégio estrito)
-- Remove permissões residuais amplas (incluindo limpeza em massa fora da RLS)
-- herdadas dos defaults do PostgreSQL/Supabase para os papéis anon e authenticated,
-- e concede apenas as operações mínimas necessárias sob Row Level Security (RLS).

-- 1. Revoga todos os privilégios de tabela no schema public para anon e authenticated
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- 2. Bloqueia acesso de PUBLIC às tabelas internas de controle da plataforma
REVOKE ALL ON TABLE public.schema_migrations FROM PUBLIC;
REVOKE ALL ON TABLE public.system_metadata FROM PUBLIC;

-- 3. Impede que novas tabelas criadas nas próximas fases herdem privilégios amplos por padrão
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;

-- 4. Garante USAGE no schema public apenas para o papel authenticated (sempre filtrado por RLS)
GRANT USAGE ON SCHEMA public TO authenticated;

-- 5. Concede exclusivamente privilégios mínimos por tabela para authenticated (sob RLS ativa):
--    - platform_roles: somente leitura da própria função global (escrita bloqueada por RLS + trigger)
GRANT SELECT ON TABLE public.platform_roles TO authenticated;

--    - profiles: leitura, criação e atualização do próprio perfil (sem remoção direta)
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

--    - stores: leitura, criação e atualização sob RLS (sem remoção física; usar status canceled)
GRANT SELECT, INSERT, UPDATE ON TABLE public.stores TO authenticated;

--    - store_members: gestão de equipe sob RLS e triggers de hierarquia
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.store_members TO authenticated;

--    - store_settings: personalização visual e configurações da loja sob RLS (sem remoção direta)
GRANT SELECT, INSERT, UPDATE ON TABLE public.store_settings TO authenticated;

--    - store_domains: cadastro, verificação e remoção de domínios sob RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.store_domains TO authenticated;

--    - store_owner_invitations: somente leitura sob RLS (criação e aceite executados pelo servidor)
GRANT SELECT ON TABLE public.store_owner_invitations TO authenticated;

-- Rollback manual da Migration 0009 (executar apenas se necessário reverter)
-- Restaura os privilégios anteriores de authenticated definidos na migration 0006.

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.stores,
  public.store_members,
  public.store_settings,
  public.store_domains
TO authenticated;
GRANT SELECT ON TABLE public.platform_roles TO authenticated;
GRANT SELECT ON TABLE public.store_owner_invitations TO authenticated;

/**
 * Barrel de retrocompatibilidade na raiz.
 * O cliente Supabase do frontend (estritamente chave pública) reside em `src/lib/supabase.ts`.
 */
export {
  supabase,
  getSupabaseClient,
  requireSupabaseClient,
  getSupabaseClientStatus,
  getSupabaseStorageBucket,
  isSupabaseConfigured,
  SUPABASE_STORAGE_BUCKETS,
} from './src/lib/supabase';

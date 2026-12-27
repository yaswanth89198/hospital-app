/**
 * Frontend-safe Supabase Free configuration check.
 * NEVER reads or bundles SUPABASE_SERVICE_ROLE_KEY in client code.
 */
export interface SupabaseClientConfig {
  url: string | null;
  anonKey: string | null;
  configured: boolean;
}

export function getSupabaseClientConfig(): SupabaseClientConfig {
  const url = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim() || null;
  const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim() || null;
  return {
    url,
    anonKey,
    configured: Boolean(url && anonKey),
  };
}

export function getStorageModeLabel(): string {
  return getSupabaseClientConfig().configured
    ? 'Supabase Free configured (requires login & cloud storage consent)'
    : 'Local browser storage only (cloud database not configured)';
}

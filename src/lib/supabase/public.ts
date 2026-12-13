import { createClient as createSupabaseClient } from '@supabase/supabase-js'

/**
 * Cookie-free anon client for reading public data (published newsletters) in
 * server code that must be cacheable: pages, sitemap and metadata. Subject to
 * RLS exactly like an anonymous visitor.
 */
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * Cookie-bound Supabase client that acts as the signed-in user and is subject
 * to Row Level Security. It uses the public anon key on purpose: the service
 * role key must never be the fallback for anonymous requests.
 *
 * For operations that genuinely need to bypass RLS, use createAdminClient()
 * from '@/lib/supabase/admin' after an explicit authorization check.
 */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Called from a Server Component - cookies can't be set, that's fine
          }
        },
      },
    }
  )
}

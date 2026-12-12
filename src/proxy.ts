import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Sub-admins only reach the admin sections they have been granted. This mirrors
// the sidebar in src/app/admin/layout.tsx, but is enforced on the server so that
// typing the URL does not bypass it.
const ADMIN_SECTION_PERMISSIONS: Array<[prefix: string, permission: string]> = [
  ['/admin/batches', 'manage_courses'],
  ['/admin/students', 'manage_students'],
  ['/admin/registrations', 'view_registrations'],
  ['/admin/newsletter', 'manage_newsletters'],
  ['/admin/settings', 'manage_site_settings'],
]

function matchesSection(path: string, prefix: string) {
  return path === prefix || path.startsWith(prefix + '/')
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh session if expired
  const { data: { user } } = await supabase.auth.getUser()

  const path = request.nextUrl.pathname

  // Not logged in: redirect to login
  if (!user && (path.startsWith('/dashboard') || path.startsWith('/admin'))) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Logged in but accessing /admin: check if actually admin
  if (user && path.startsWith('/admin')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, admin_role, permissions')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }

    // Same default as the admin UI: a missing admin_role counts as super admin.
    const isSuperAdmin = (profile.admin_role ?? 'super_admin') === 'super_admin'

    if (!isSuperAdmin) {
      const permissions = (profile.permissions ?? {}) as Record<string, boolean>
      const superOnly = matchesSection(path, '/admin/sub-admins')
      const section = ADMIN_SECTION_PERMISSIONS.find(([prefix]) =>
        matchesSection(path, prefix)
      )
      if (superOnly || (section && permissions[section[1]] !== true)) {
        return NextResponse.redirect(new URL('/admin', request.url))
      }
    }
  }

  // Already logged in, trying to visit login/register: redirect to dashboard
  if (user && (path === '/login' || path === '/register')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    return NextResponse.redirect(
      new URL(profile?.role === 'admin' ? '/admin' : '/dashboard', request.url)
    )
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*',
    '/login',
    '/register',
  ],
}
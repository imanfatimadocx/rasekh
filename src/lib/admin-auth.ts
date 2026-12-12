import 'server-only'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { PermissionKey } from '@/app/hooks/useAdminRole'

export interface AdminContext {
  userId: string
  adminRole: 'super_admin' | 'sub_admin'
  permissions: Record<string, boolean>
}

/**
 * Resolves the signed-in admin from the session cookie. Returns null when
 * nobody is signed in or the user is not an admin.
 */
export async function getAdminContext(): Promise<AdminContext | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, admin_role, permissions')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') return null

  return {
    userId: user.id,
    // Same default as the admin UI (useAdminRole) so behaviour stays consistent.
    adminRole: (profile.admin_role as AdminContext['adminRole']) ?? 'super_admin',
    permissions: (profile.permissions as Record<string, boolean>) ?? {},
  }
}

export function adminCan(ctx: AdminContext, permission: PermissionKey): boolean {
  return ctx.adminRole === 'super_admin' || ctx.permissions[permission] === true
}

/**
 * Use at the top of an admin-only route handler:
 *
 *   const auth = await requireAdmin('manage_students')
 *   if (!auth.ok) return auth.response
 */
export async function requireAdmin(
  permission?: PermissionKey,
): Promise<
  { ok: true; ctx: AdminContext } | { ok: false; response: NextResponse }
> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  const ctx = await getAdminContext()
  if (!ctx || (permission && !adminCan(ctx, permission))) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }
  return { ok: true, ctx }
}

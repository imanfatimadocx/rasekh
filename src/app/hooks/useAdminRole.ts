// hooks/useAdminRole.ts
// Returns the current admin's role + permissions, and helpers to check access.
// Usage:
//   const { adminRole, can, loading } = useAdminRole()
//   if (!can('manage_newsletters')) return <Forbidden />

"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type AdminRole = "super_admin" | "sub_admin";

export interface AdminProfile {
  id: string;
  full_name: string;
  email: string;
  adminRole: AdminRole;
  permissions: Record<string, boolean>;
}

// All toggleable permissions for sub_admins
export const ALL_PERMISSIONS = [
  { key: "manage_newsletters", label: "Manage newsletters" },
  { key: "view_registrations", label: "View registrations" },
  { key: "manage_courses", label: "Manage courses & batches" },
  { key: "manage_students", label: "Manage students & enrollments" },
  { key: "manage_site_settings", label: "Manage site settings" },
] as const;

export type PermissionKey = (typeof ALL_PERMISSIONS)[number]["key"];

export function useAdminRole() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, email, admin_role, permissions")
        .eq("id", user.id)
        .single();

      if (data) {
        setProfile({
          id: data.id,
          full_name: data.full_name ?? "",
          email: data.email ?? user.email ?? "",
          adminRole: (data.admin_role as AdminRole) ?? "super_admin",
          permissions: (data.permissions as Record<string, boolean>) ?? {},
        });
      }
      setLoading(false);
    }
    fetch();
  }, []);

  /** Super admins can do everything. Sub admins need explicit permission. */
  function can(permission: PermissionKey): boolean {
    if (!profile) return false;
    if (profile.adminRole === "super_admin") return true;
    return profile.permissions[permission] === true;
  }

  const isSuperAdmin = profile?.adminRole === "super_admin";

  return { profile, adminRole: profile?.adminRole, can, isSuperAdmin, loading };
}

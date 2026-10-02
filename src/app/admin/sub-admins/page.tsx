"use client";

// app/admin/sub-admins/page.tsx
// Super admin only — assign admin_role + permissions to other admin users

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  useAdminRole,
  ALL_PERMISSIONS,
  type AdminRole,
  type PermissionKey,
} from "@/app/hooks/useAdminRole";

interface AdminUser {
  id: string;
  full_name: string | null;
  email: string | null;
  admin_role: AdminRole;
  permissions: Record<string, boolean>;
}

export default function AdminSubAdminsPage() {
  const { isSuperAdmin, loading: roleLoading } = useAdminRole();
  // const { isSuperAdmin, loading: roleLoading } = useAdminRole();
  console.log("role check:", { isSuperAdmin, roleLoading });
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, email, admin_role, permissions")
        .eq("role", "admin")
        .order("full_name");
      if (!cancelled) {
        setAdmins((data ?? []) as AdminUser[]);
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function updateAdmin(
    id: string,
    patch: { admin_role?: AdminRole; permissions?: Record<string, boolean> },
  ) {
    setSaving(id);
    const supabase = createClient();
    await supabase.from("profiles").update(patch).eq("id", id);
    setAdmins((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    );
    setSaving(null);
  }

  function togglePermission(admin: AdminUser, key: PermissionKey) {
    const next = { ...admin.permissions, [key]: !admin.permissions[key] };
    void updateAdmin(admin.id, { permissions: next });
  }

  function toggleRole(admin: AdminUser) {
    const nextRole: AdminRole =
      admin.admin_role === "super_admin" ? "sub_admin" : "super_admin";
    // If promoting to super_admin, clear specific permissions (they get everything)
    const nextPerms = nextRole === "super_admin" ? {} : admin.permissions;
    void updateAdmin(admin.id, {
      admin_role: nextRole,
      permissions: nextPerms,
    });
  }

  if (roleLoading || loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="w-8 h-8 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="py-24 text-center">
        <p className="text-chocolate-500">
          You don&apos;t have access to this page.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-chocolate-700">Admin Users</h1>
        <p className="text-sm text-chocolate-500 mt-0.5">
          Manage roles and permissions for admin accounts. Create users first in
          Supabase Auth, then assign their role here.
        </p>
      </div>

      {/* Legend */}
      <div className="bg-beige-200 rounded-xl px-5 py-4 text-sm text-chocolate-600 space-y-1">
        <p>
          <span className="font-semibold">Super Admin</span> — full access to
          everything, no restrictions.
        </p>
        <p>
          <span className="font-semibold">Sub Admin</span> — limited access;
          tick which sections they can use.
        </p>
      </div>

      {/* Admin list */}
      <div className="space-y-4">
        {admins.map((admin) => {
          const isSubAdmin = admin.admin_role === "sub_admin";
          const isBusy = saving === admin.id;
          return (
            <div
              key={admin.id}
              className="bg-white border border-beige-300 rounded-2xl p-6 space-y-4"
            >
              {/* User info + role toggle */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <p className="font-semibold text-chocolate-700">
                    {admin.full_name ?? "(no name)"}
                  </p>
                  <p className="text-sm text-chocolate-400">
                    {admin.email ?? admin.id}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      isSubAdmin
                        ? "bg-beige-300 text-chocolate-600"
                        : "bg-forest-100 text-forest-700"
                    }`}
                  >
                    {isSubAdmin ? "Sub Admin" : "Super Admin"}
                  </span>
                  <button
                    onClick={() => toggleRole(admin)}
                    disabled={isBusy}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border border-beige-300 hover:border-forest-400 text-chocolate-600 hover:text-forest-700 transition disabled:opacity-50"
                  >
                    {isBusy
                      ? "…"
                      : isSubAdmin
                        ? "↑ Promote to Super Admin"
                        : "↓ Demote to Sub Admin"}
                  </button>
                </div>
              </div>

              {/* Permissions (only shown for sub_admin) */}
              {isSubAdmin && (
                <div>
                  <p className="text-xs font-semibold text-chocolate-500 uppercase tracking-wide mb-3">
                    Permissions
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_PERMISSIONS.map((p) => {
                      const enabled = admin.permissions[p.key] === true;
                      return (
                        <label
                          key={p.key}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition ${
                            enabled
                              ? "bg-forest-50 border-forest-300 text-forest-700"
                              : "bg-beige-100 border-beige-200 text-chocolate-500"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={enabled}
                            disabled={isBusy}
                            onChange={() =>
                              togglePermission(admin, p.key as PermissionKey)
                            }
                            className="h-4 w-4 rounded border-beige-400 text-forest-600 focus:ring-forest-400 disabled:opacity-50"
                          />
                          <span className="text-sm font-medium">{p.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {admins.length === 0 && (
        <div className="bg-white border border-beige-300 rounded-2xl py-16 text-center text-chocolate-500 text-sm">
          No admin users found. Create users in Supabase Auth and set their
          profile role to &apos;admin&apos;.
        </div>
      )}
    </div>
  );
}

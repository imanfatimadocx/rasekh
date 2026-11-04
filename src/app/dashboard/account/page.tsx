"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function AccountPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (newPassword.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setStatus("loading");
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      setErrorMsg(error.message);
      setStatus("error");
    } else {
      setStatus("success");
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  return (
    <div className="space-y-8 max-w-lg">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700 mb-1">Account</h2>
        <p className="text-sm text-chocolate-500">
          Manage your account settings
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-beige-200">
          <h3 className="font-semibold text-chocolate-700">Change Password</h3>
          <p className="text-xs text-chocolate-500 mt-0.5">
            Choose a strong password at least 8 characters long
          </p>
        </div>

        {status === "success" ? (
          <div className="px-6 py-8 text-center">
            <div className="w-14 h-14 rounded-full bg-forest-100 text-forest-600 flex items-center justify-center mx-auto mb-4 text-2xl">
              ✓
            </div>
            <p className="font-semibold text-chocolate-700 mb-1">
              Password updated!
            </p>
            <p className="text-sm text-chocolate-500 mb-5">
              Your password has been changed successfully.
            </p>
            <button
              onClick={() => setStatus("idle")}
              className="text-sm text-forest-600 hover:underline font-medium"
            >
              Change again
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
            {/* New Password */}
            <div>
              <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                  className="w-full px-4 py-2.5 pr-10 rounded-xl border border-beige-300 bg-beige-50 text-chocolate-700 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400 focus:border-transparent placeholder:text-chocolate-300"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-chocolate-400 hover:text-chocolate-600 text-sm"
                >
                  {showNew ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                  className="w-full px-4 py-2.5 pr-10 rounded-xl border border-beige-300 bg-beige-50 text-chocolate-700 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400 focus:border-transparent placeholder:text-chocolate-300"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-chocolate-400 hover:text-chocolate-600 text-sm"
                >
                  {showConfirm ? "Hide" : "Show"}
                </button>
              </div>
              {/* Password match indicator */}
              {confirmPassword.length > 0 && (
                <p
                  className={`text-xs mt-1.5 ${newPassword === confirmPassword ? "text-forest-600" : "text-red-500"}`}
                >
                  {newPassword === confirmPassword
                    ? "✓ Passwords match"
                    : "✗ Passwords do not match"}
                </p>
              )}
            </div>

            {/* Error message */}
            {(status === "error" || errorMsg) && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <p className="text-sm text-red-700">{errorMsg}</p>
              </div>
            )}

            {/* Submit */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={status === "loading"}
                className="w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition"
              >
                {status === "loading" ? "Updating…" : "Update Password"}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="pt-1">
        <Link
          href="/dashboard"
          className="text-sm text-forest-600 hover:underline font-medium"
        >
          ← Back to Course
        </Link>
      </div>
    </div>
  );
}

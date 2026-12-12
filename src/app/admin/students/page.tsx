"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types";

// Uses the browser's cryptographically secure generator (not Math.random).
function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

function generatePassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const special = "@#$!%&";
  const all = upper + lower + digits + special;
  const pick = (set: string) => set[randomInt(set.length)];

  const pwd = [pick(upper), pick(lower), pick(digits), pick(special)];
  for (let i = 0; i < 8; i++) pwd.push(pick(all));

  // Fisher-Yates shuffle
  for (let i = pwd.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [pwd[i], pwd[j]] = [pwd[j], pwd[i]];
  }
  return pwd.join("");
}

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: generatePassword(),
  });
  const [showPassword, setShowPassword] = useState(true);
  const [formStatus, setFormStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [formError, setFormError] = useState("");

  async function fetchStudents() {
    const supabase = createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("role", "student")
      .order("created_at", { ascending: false });
    setStudents(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    fetchStudents();
  }, []);

  function openForm() {
    setForm({
      full_name: "",
      email: "",
      phone: "",
      password: generatePassword(),
    });
    setFormError("");
    setFormStatus("idle");
    setShowForm(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormStatus("loading");
    setFormError("");

    const res = await fetch("/api/admin/create-student", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();

    if (!res.ok) {
      setFormError(data.error || "Failed to create student.");
      setFormStatus("error");
      return;
    }

    setFormStatus("success");
    setForm({
      full_name: "",
      email: "",
      phone: "",
      password: generatePassword(),
    });
    setShowForm(false);
    fetchStudents();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-chocolate-700 mb-1">
            Students
          </h2>
          <p className="text-sm text-chocolate-500">
            Manage all registered students.
          </p>
        </div>
        <button
          onClick={openForm}
          className="bg-forest-600 hover:bg-forest-700 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition flex items-center gap-2"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Add Student
        </button>
      </div>

      {/* Create student form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-chocolate-700">
              Create New Student Account
            </h3>
            <p className="text-xs text-chocolate-400">
              Credentials will be emailed to the student automatically.
            </p>
          </div>
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Full Name
              </label>
              <input
                required
                type="text"
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="Fatima Ahmed"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Email
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="fatima@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Phone (optional)
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="03XX XXXXXXX"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Temporary Password
                <span className="ml-2 text-xs text-chocolate-400 font-normal">
                  (auto-generated, editable)
                </span>
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100 font-mono"
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-chocolate-400 hover:text-chocolate-700 text-xs"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, password: generatePassword() })
                  }
                  className="shrink-0 px-3 py-2.5 bg-beige-200 hover:bg-beige-300 text-chocolate-700 text-xs rounded-lg transition font-medium"
                >
                  Regenerate
                </button>
              </div>
            </div>

            {formError && (
              <div className="sm:col-span-2 text-red-600 text-sm bg-red-50 border border-red-200 px-4 py-3 rounded-lg">
                {formError}
              </div>
            )}

            <div className="sm:col-span-2 flex gap-3 items-center">
              <button
                type="submit"
                disabled={formStatus === "loading"}
                className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
              >
                {formStatus === "loading"
                  ? "Creating & Sending Email..."
                  : "Add Student"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="bg-beige-200 hover:bg-beige-300 text-chocolate-700 font-medium px-6 py-2.5 rounded-lg text-sm transition"
              >
                Cancel
              </button>
              <p className="text-xs text-chocolate-400 ml-2">
                Login credentials will be sent to the student&apos;s email
                automatically.
              </p>
            </div>
          </form>
        </div>
      )}

      {/* Students table */}
      <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-chocolate-500 text-sm">
            Loading students...
          </div>
        ) : students.length === 0 ? (
          <div className="py-16 text-center text-chocolate-500 text-sm">
            No students yet. Add one above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-beige-100 text-left">
                  <th className="px-6 py-3 font-semibold text-chocolate-600">
                    Name
                  </th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">
                    Email
                  </th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">
                    Phone
                  </th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">
                    Joined
                  </th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-beige-100 transition">
                    <td className="px-6 py-4 font-medium text-chocolate-700">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-forest-100 text-forest-700 flex items-center justify-center text-xs font-bold shrink-0">
                          {s.full_name[0]?.toUpperCase()}
                        </div>
                        {s.full_name}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-chocolate-600">{s.email}</td>
                    <td className="px-6 py-4 text-chocolate-600">
                      {s.phone || "-"}
                    </td>
                    <td className="px-6 py-4 text-chocolate-500">
                      {new Date(s.created_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-6 py-4">
                      <a
                        href={`/admin/students/${s.id}`}
                        className="text-forest-600 hover:text-forest-700 font-medium text-sm hover:underline"
                      >
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

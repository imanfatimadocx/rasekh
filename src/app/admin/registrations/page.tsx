"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { safeHttpUrl } from "@/lib/utils";

type Registration = {
  id: string;
  form_type: string;
  name: string;
  whatsapp: string;
  email: string;
  can_afford: "yes" | "no" | null;
  age_group: string | null;
  receipt_url: string | null;
  id_proof_url: string | null;
  affordable_amount: string | null;
  free_slot_reason: string | null;
  course_interest?: string;
  heard_from?: string;
  queries?: string;
  is_waitlist: boolean;
  created_at: string;
};

const TABS = [
  { key: "workshop", label: "Workshop" },
  { key: "web_dev", label: "Web Dev" },
  { key: "programming", label: "Programming" },
  { key: "cyber", label: "Cyber Security" },
  { key: "adv_web", label: "Adv. Web Tech" },
  { key: "cyber_range", label: "Cyber Range" },
  { key: "ml", label: "ML" },
  { key: "waitlist", label: "Waitlist" },
];

const COURSE_LABELS: Record<string, string> = {
  workshop: "Workshop",
  web_dev: "Web Dev",
  programming: "Programming",
  cyber: "Cyber Security",
  adv_web: "Adv. Web Tech",
  cyber_range: "Cyber Range",
  ml: "Machine Learning",
};

const WAITLIST_FILTER_OPTIONS = [
  { key: "all", label: "All Courses" },
  { key: "workshop", label: "Workshop" },
  { key: "web_dev", label: "Web Dev" },
  { key: "programming", label: "Programming" },
  { key: "cyber", label: "Cyber Security" },
  { key: "adv_web", label: "Adv. Web Tech" },
  { key: "cyber_range", label: "Cyber Range" },
  { key: "ml", label: "Machine Learning" },
];

// Tabs where "Add Student" button makes sense
const COURSE_TABS = [
  "web_dev",
  "programming",
  "cyber",
  "adv_web",
  "cyber_range",
  "ml",
];

type ColKey = "name" | "whatsapp" | "email" | "status" | "age_group" | "date";

function generatePassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const special = "@#$!%&";
  const all = upper + lower + digits + special;
  const pwd = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    digits[Math.floor(Math.random() * digits.length)],
    special[Math.floor(Math.random() * special.length)],
  ];
  for (let i = 0; i < 8; i++)
    pwd.push(all[Math.floor(Math.random() * all.length)]);
  return pwd.sort(() => Math.random() - 0.5).join("");
}

function ColHeader({
  col,
  label,
  copiedCol,
  onCopy,
}: {
  col: ColKey;
  label: string;
  copiedCol: ColKey | null;
  onCopy: (col: ColKey) => void;
}) {
  return (
    <th className="px-5 py-3 text-left whitespace-nowrap">
      <button
        onClick={() => onCopy(col)}
        title={`Copy all ${label} values`}
        className="flex items-center gap-1.5 group"
      >
        <span className="font-semibold text-chocolate-600 group-hover:text-forest-600 transition text-sm">
          {label}
        </span>
        <span
          className={`text-xs transition ${copiedCol === col ? "text-forest-600" : "text-chocolate-300 group-hover:text-forest-400"}`}
        >
          {copiedCol === col ? "✓ copied" : "⎘"}
        </span>
      </button>
    </th>
  );
}

export default function RegistrationsPage() {
  const supabase = createClient();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("workshop");
  const [waitlistFilter, setWaitlistFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedCol, setCopiedCol] = useState<ColKey | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const hasFetched = useRef(false);

  // Add Student modal state
  const [addStudentModal, setAddStudentModal] = useState<{
    reg: Registration;
    form: { full_name: string; email: string; phone: string; password: string };
    status: "idle" | "loading" | "success" | "error";
    error: string;
    showPassword: boolean;
  } | null>(null);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    const run = async () => {
      const { data } = await supabase
        .from("registrations")
        .select("*")
        .order("created_at", { ascending: false });
      setRegistrations((data ?? []) as Registration[]);
      setLoading(false);
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function deleteRegistration(id: string) {
    if (!confirm("Delete this registration? This cannot be undone.")) return;
    setDeletingId(id);
    await supabase.from("registrations").delete().eq("id", id);
    setRegistrations((prev) => prev.filter((r) => r.id !== id));
    setSelected((prev) => {
      const s = new Set(prev);
      s.delete(id);
      return s;
    });
    setDeletingId(null);
    if (expandedId === id) setExpandedId(null);
  }

  async function bulkDelete() {
    if (selected.size === 0) return;
    if (
      !confirm(
        `Delete ${selected.size} registration${selected.size !== 1 ? "s" : ""}? This cannot be undone.`,
      )
    )
      return;
    setBulkDeleting(true);
    const ids = [...selected];
    await supabase.from("registrations").delete().in("id", ids);
    setRegistrations((prev) => prev.filter((r) => !selected.has(r.id)));
    setSelected(new Set());
    if (expandedId && ids.includes(expandedId)) setExpandedId(null);
    setBulkDeleting(false);
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  }

  function toggleSelectAll() {
    if (selected.size === filtered.length && filtered.length > 0) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((r) => r.id)));
    }
  }

  function openAddStudent(reg: Registration) {
    setAddStudentModal({
      reg,
      form: {
        full_name: reg.name,
        email: reg.email,
        phone: reg.whatsapp,
        password: generatePassword(),
      },
      status: "idle",
      error: "",
      showPassword: true,
    });
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!addStudentModal) return;
    setAddStudentModal((prev) =>
      prev ? { ...prev, status: "loading", error: "" } : null,
    );

    const res = await fetch("/api/admin/create-student", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(addStudentModal.form),
    });
    const data = await res.json();

    if (!res.ok) {
      setAddStudentModal((prev) =>
        prev
          ? {
              ...prev,
              status: "error",
              error: data.error || "Failed to create student.",
            }
          : null,
      );
      return;
    }

    setAddStudentModal((prev) =>
      prev ? { ...prev, status: "success" } : null,
    );
  }

  const filtered = (() => {
    if (activeTab === "waitlist") {
      const waitlist = registrations.filter((r) => r.is_waitlist);
      if (waitlistFilter === "all") return waitlist;
      return waitlist.filter((r) => r.form_type === waitlistFilter);
    }
    return registrations.filter(
      (r) => r.form_type === activeTab && !r.is_waitlist,
    );
  })();

  const countFor = (key: string) => {
    if (key === "waitlist")
      return registrations.filter((r) => r.is_waitlist).length;
    return registrations.filter((r) => r.form_type === key && !r.is_waitlist)
      .length;
  };

  // Receipts and ID proofs live in a private bucket. Newer rows store the
  // storage path; older rows store the old public URL, so handle both and open
  // the file through a short-lived signed URL.
  async function openStoredFile(value: string) {
    const marker = "/registrations/";
    const isUrl = /^https?:\/\//i.test(value);
    const idx = value.indexOf(marker);
    const path =
      isUrl && idx !== -1
        ? decodeURIComponent(value.slice(idx + marker.length).split("?")[0])
        : value;

    const win = window.open("about:blank", "_blank");
    const { data } = await supabase.storage
      .from("registrations")
      .createSignedUrl(path, 300);
    const target = data?.signedUrl ?? (isUrl ? safeHttpUrl(value) : null);
    if (!target || !win) {
      win?.close();
      alert("Could not open this file.");
      return;
    }
    win.opener = null;
    win.location.href = target;
  }

  function copyColumn(col: ColKey) {
    const values = filtered
      .map((reg) => {
        switch (col) {
          case "name":
            return reg.name;
          case "whatsapp":
            return reg.whatsapp;
          case "email":
            return reg.email;
          case "status":
            return reg.can_afford === "yes"
              ? "Paid"
              : reg.can_afford === "no"
                ? "Free Slot"
                : "-";
          case "age_group":
            return reg.age_group === "under_16"
              ? "16 or under"
              : reg.age_group === "above_16"
                ? "Above 16"
                : "-";
          case "date":
            return new Date(reg.created_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });
          default:
            return "";
        }
      })
      .join("\n");
    navigator.clipboard.writeText(values);
    setCopiedCol(col);
    setTimeout(() => setCopiedCol(null), 2000);
  }

  const showStatus = activeTab !== "waitlist" && activeTab !== "workshop";
  const showAgeGroup =
    activeTab === "web_dev" ||
    activeTab === "programming" ||
    activeTab === "cyber";
  const showCourse = activeTab === "waitlist";
  const showAddStudent = COURSE_TABS.includes(activeTab);

  if (loading)
    return (
      <div className="py-16 text-center text-chocolate-500 text-sm">
        Loading...
      </div>
    );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700">Registrations</h2>
        <p className="text-sm text-chocolate-500 mt-1">
          {registrations.length} total · Click any column header to copy all
          values in that column
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 flex-wrap border-b border-beige-300 pb-0">
        {TABS.map((tab) => {
          const count = countFor(tab.key);
          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setExpandedId(null);
                setSelected(new Set());
              }}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition whitespace-nowrap ${
                activeTab === tab.key
                  ? "border-forest-600 text-forest-700"
                  : "border-transparent text-chocolate-500 hover:text-chocolate-700"
              }`}
            >
              {tab.label}
              <span
                className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.key
                    ? "bg-forest-100 text-forest-700"
                    : "bg-beige-200 text-chocolate-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Waitlist course filter */}
      {activeTab === "waitlist" && (
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-chocolate-600 shrink-0">
            Filter by course:
          </label>
          <select
            value={waitlistFilter}
            onChange={(e) => {
              setWaitlistFilter(e.target.value);
              setExpandedId(null);
              setSelected(new Set());
            }}
            className="px-3 py-2 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white text-chocolate-700"
          >
            {WAITLIST_FILTER_OPTIONS.map((opt) => {
              const count =
                opt.key === "all"
                  ? registrations.filter((r) => r.is_waitlist).length
                  : registrations.filter(
                      (r) => r.is_waitlist && r.form_type === opt.key,
                    ).length;
              return (
                <option key={opt.key} value={opt.key}>
                  {opt.label} ({count})
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="flex items-center gap-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <span className="text-sm font-medium text-red-700">
            {selected.size} selected
          </span>
          <button
            onClick={bulkDelete}
            disabled={bulkDeleting}
            className="text-sm bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-medium px-4 py-1.5 rounded-lg transition"
          >
            {bulkDeleting ? "Deleting..." : `Delete ${selected.size}`}
          </button>
          <button
            onClick={() => setSelected(new Set())}
            className="text-sm text-red-600 hover:underline ml-auto"
          >
            Clear selection
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige-300 py-16 text-center text-chocolate-500 text-sm">
          No registrations in this category yet.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-beige-100 border-b border-beige-200">
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={
                        selected.size === filtered.length && filtered.length > 0
                      }
                      ref={(el) => {
                        if (el)
                          el.indeterminate =
                            selected.size > 0 &&
                            selected.size < filtered.length;
                      }}
                      onChange={toggleSelectAll}
                      className="accent-forest-600 w-4 h-4 cursor-pointer"
                    />
                  </th>
                  <ColHeader
                    col="name"
                    label="Name"
                    copiedCol={copiedCol}
                    onCopy={copyColumn}
                  />
                  <ColHeader
                    col="whatsapp"
                    label="WhatsApp"
                    copiedCol={copiedCol}
                    onCopy={copyColumn}
                  />
                  <ColHeader
                    col="email"
                    label="Email"
                    copiedCol={copiedCol}
                    onCopy={copyColumn}
                  />
                  {showCourse && (
                    <th className="px-5 py-3 text-left font-semibold text-chocolate-600 whitespace-nowrap text-sm">
                      Course
                    </th>
                  )}
                  {showStatus && (
                    <ColHeader
                      col="status"
                      label="Status"
                      copiedCol={copiedCol}
                      onCopy={copyColumn}
                    />
                  )}
                  {showAgeGroup && (
                    <ColHeader
                      col="age_group"
                      label="Age Group"
                      copiedCol={copiedCol}
                      onCopy={copyColumn}
                    />
                  )}
                  <ColHeader
                    col="date"
                    label="Date"
                    copiedCol={copiedCol}
                    onCopy={copyColumn}
                  />
                  <th className="px-5 py-3 text-left font-semibold text-chocolate-600 whitespace-nowrap text-sm">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-100">
                {filtered.map((reg) => (
                  <Fragment key={reg.id}>
                    <tr
                      className={`hover:bg-beige-50 transition ${expandedId === reg.id ? "bg-beige-50" : ""} ${selected.has(reg.id) ? "bg-red-50" : ""}`}
                    >
                      <td className="px-4 py-3 w-10">
                        <input
                          type="checkbox"
                          checked={selected.has(reg.id)}
                          onChange={() => toggleSelect(reg.id)}
                          className="accent-forest-600 w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="px-5 py-3 font-medium text-chocolate-700 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-forest-100 text-forest-700 flex items-center justify-center text-xs font-bold shrink-0">
                            {reg.name[0]?.toUpperCase()}
                          </div>
                          {reg.name}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-chocolate-600 whitespace-nowrap">
                        <a
                          href={`https://wa.me/${reg.whatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-forest-600 hover:underline"
                        >
                          {reg.whatsapp}
                        </a>
                      </td>
                      <td className="px-5 py-3 text-chocolate-600 whitespace-nowrap">
                        <a
                          href={`mailto:${reg.email}`}
                          className="hover:underline"
                        >
                          {reg.email}
                        </a>
                      </td>
                      {showCourse && (
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className="text-xs font-semibold px-2 py-1 rounded-full bg-beige-200 text-chocolate-600">
                            {COURSE_LABELS[reg.form_type] ?? reg.form_type}
                          </span>
                        </td>
                      )}
                      {showStatus && (
                        <td className="px-5 py-3 whitespace-nowrap">
                          {reg.can_afford === "yes" ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full bg-forest-100 text-forest-700">
                              ✓ Paid
                            </span>
                          ) : reg.can_afford === "no" ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                              Free Slot
                            </span>
                          ) : (
                            <span className="text-xs text-chocolate-400">
                              -
                            </span>
                          )}
                        </td>
                      )}
                      {showAgeGroup && (
                        <td className="px-5 py-3 whitespace-nowrap">
                          {reg.age_group === "under_16" ? (
                            <span className="text-xs font-medium text-chocolate-600">
                              16 or under
                            </span>
                          ) : reg.age_group === "above_16" ? (
                            <span className="text-xs font-medium text-chocolate-600">
                              Above 16
                            </span>
                          ) : (
                            <span className="text-xs text-chocolate-400">
                              -
                            </span>
                          )}
                        </td>
                      )}
                      <td className="px-5 py-3 text-chocolate-500 whitespace-nowrap text-xs">
                        {new Date(reg.created_at).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {showAddStudent && (
                            <button
                              onClick={() => openAddStudent(reg)}
                              className="text-xs bg-forest-600 hover:bg-forest-700 text-white px-2.5 py-1 rounded-lg font-medium transition"
                            >
                              + Student
                            </button>
                          )}
                          <button
                            onClick={() =>
                              setExpandedId(
                                expandedId === reg.id ? null : reg.id,
                              )
                            }
                            className="text-xs text-forest-600 hover:underline font-medium"
                          >
                            {expandedId === reg.id ? "Hide" : "Details"}
                          </button>
                          <button
                            onClick={() => deleteRegistration(reg.id)}
                            disabled={deletingId === reg.id}
                            className="text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-50"
                          >
                            {deletingId === reg.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {expandedId === reg.id && (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-5 py-4 bg-beige-50 border-t border-beige-200"
                        >
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            {reg.course_interest && (
                              <div>
                                <p className="text-xs font-semibold text-chocolate-500 mb-0.5">
                                  Course Interest
                                </p>
                                <p className="text-chocolate-700">
                                  {reg.course_interest}
                                </p>
                              </div>
                            )}
                            {reg.heard_from && (
                              <div>
                                <p className="text-xs font-semibold text-chocolate-500 mb-0.5">
                                  Heard From
                                </p>
                                <p className="text-chocolate-700">
                                  {reg.heard_from}
                                </p>
                              </div>
                            )}
                            {reg.queries && (
                              <div className="col-span-2 md:col-span-3">
                                <p className="text-xs font-semibold text-chocolate-500 mb-0.5">
                                  Queries
                                </p>
                                <p className="text-chocolate-700">
                                  {reg.queries}
                                </p>
                              </div>
                            )}
                            {reg.receipt_url && (
                              <div>
                                <p className="text-xs font-semibold text-chocolate-500 mb-1">
                                  Payment Receipt
                                </p>
                                <button
                                  type="button"
                                  onClick={() => openStoredFile(reg.receipt_url!)}
                                  className="inline-flex items-center gap-1.5 text-xs bg-forest-600 text-white px-3 py-1.5 rounded-lg hover:bg-forest-700 transition"
                                >
                                  View Receipt
                                </button>
                              </div>
                            )}
                            {reg.id_proof_url && (
                              <div>
                                <p className="text-xs font-semibold text-chocolate-500 mb-1">
                                  B-Form / Smart Card
                                </p>
                                <button
                                  type="button"
                                  onClick={() => openStoredFile(reg.id_proof_url!)}
                                  className="inline-flex items-center gap-1.5 text-xs bg-chocolate-600 text-white px-3 py-1.5 rounded-lg hover:bg-chocolate-700 transition"
                                >
                                  View ID Proof
                                </button>
                              </div>
                            )}
                            {reg.can_afford === "no" && (
                              <div className="col-span-2 md:col-span-3 bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
                                <p className="text-xs font-semibold text-amber-800">
                                  Free Slot Application
                                </p>
                                {reg.affordable_amount && (
                                  <div>
                                    <p className="text-xs font-semibold text-chocolate-500">
                                      Can pay
                                    </p>
                                    <p className="text-sm text-chocolate-700">
                                      {reg.affordable_amount}
                                    </p>
                                  </div>
                                )}
                                {reg.free_slot_reason && (
                                  <div>
                                    <p className="text-xs font-semibold text-chocolate-500">
                                      Why they deserve a free slot
                                    </p>
                                    <p className="text-sm text-chocolate-700 whitespace-pre-wrap">
                                      {reg.free_slot_reason}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {addStudentModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() =>
            addStudentModal.status !== "loading" && setAddStudentModal(null)
          }
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-beige-200 bg-forest-50 rounded-t-2xl flex items-start justify-between">
              <div>
                <h3 className="font-bold text-chocolate-700">
                  Create Student Account
                </h3>
                <p className="text-xs text-chocolate-500 mt-0.5">
                  Pre-filled from registration · Edit if needed · Credentials
                  emailed automatically
                </p>
              </div>
              <button
                onClick={() => setAddStudentModal(null)}
                className="text-chocolate-400 hover:text-chocolate-700 text-xl leading-none ml-4"
              >
                ✕
              </button>
            </div>

            {addStudentModal.status === "success" ? (
              <div className="px-6 py-10 text-center">
                <div className="w-14 h-14 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="h-7 w-7 text-forest-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <p className="font-bold text-forest-700 text-lg">
                  Student account created!
                </p>
                <p className="text-sm text-chocolate-500 mt-1">
                  Login credentials have been emailed to{" "}
                  {addStudentModal.form.email}
                </p>
                <button
                  onClick={() => setAddStudentModal(null)}
                  className="mt-6 text-sm text-forest-600 hover:underline"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleAddStudent} className="px-6 py-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    type="text"
                    value={addStudentModal.form.full_name}
                    onChange={(e) =>
                      setAddStudentModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              form: { ...prev.form, full_name: e.target.value },
                            }
                          : null,
                      )
                    }
                    className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-1">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={addStudentModal.form.email}
                    onChange={(e) =>
                      setAddStudentModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              form: { ...prev.form, email: e.target.value },
                            }
                          : null,
                      )
                    }
                    className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-1">
                    WhatsApp / Phone
                  </label>
                  <input
                    type="tel"
                    value={addStudentModal.form.phone}
                    onChange={(e) =>
                      setAddStudentModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              form: { ...prev.form, phone: e.target.value },
                            }
                          : null,
                      )
                    }
                    className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-1">
                    Password{" "}
                    <span className="text-chocolate-400 font-normal text-xs">
                      (auto-generated, editable)
                    </span>
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        required
                        type={
                          addStudentModal.showPassword ? "text" : "password"
                        }
                        value={addStudentModal.form.password}
                        onChange={(e) =>
                          setAddStudentModal((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  form: {
                                    ...prev.form,
                                    password: e.target.value,
                                  },
                                }
                              : null,
                          )
                        }
                        className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100 font-mono"
                        minLength={8}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setAddStudentModal((prev) =>
                            prev
                              ? { ...prev, showPassword: !prev.showPassword }
                              : null,
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-chocolate-400 hover:text-chocolate-700 text-xs"
                      >
                        {addStudentModal.showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAddStudentModal((prev) =>
                          prev
                            ? {
                                ...prev,
                                form: {
                                  ...prev.form,
                                  password: generatePassword(),
                                },
                              }
                            : null,
                        )
                      }
                      className="shrink-0 px-3 py-2.5 bg-beige-200 hover:bg-beige-300 text-chocolate-700 text-xs rounded-lg transition font-medium"
                    >
                      Regenerate
                    </button>
                  </div>
                </div>

                {addStudentModal.error && (
                  <p className="text-red-600 text-sm bg-red-50 border border-red-200 px-4 py-3 rounded-lg">
                    {addStudentModal.error}
                  </p>
                )}

                <div className="flex gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={addStudentModal.status === "loading"}
                    className="flex-1 bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium py-2.5 rounded-lg text-sm transition"
                  >
                    {addStudentModal.status === "loading"
                      ? "Creating & Emailing..."
                      : "Create & Send Credentials"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddStudentModal(null)}
                    className="px-4 py-2.5 bg-beige-200 hover:bg-beige-300 text-chocolate-700 rounded-lg text-sm transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

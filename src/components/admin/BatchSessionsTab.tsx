"use client";

// Admin tab: add / edit / remove the live-session meeting links of one batch.
// Adding (or changing the link or time of) a session notifies every student
// enrolled in the batch, in the bell and as a browser push.

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { safeHttpsUrl } from "@/lib/utils";

interface BatchSession {
  id: string;
  batch_id: string;
  title: string;
  meeting_url: string;
  starts_at: string;
  notes: string | null;
}

interface FormState {
  title: string;
  startsAt: string; // value of <input type="datetime-local">
  meetingUrl: string;
  notes: string;
}

const EMPTY_FORM: FormState = { title: "", startsAt: "", meetingUrl: "", notes: "" };

function toInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export default function BatchSessionsTab({ batchId }: { batchId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [sessions, setSessions] = useState<BatchSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("batch_sessions")
      .select("id, batch_id, title, meeting_url, starts_at, notes")
      .eq("batch_id", batchId)
      .order("starts_at", { ascending: false })
      .then(({ data }) => {
        if (cancelled) return;
        setSessions((data ?? []) as BatchSession[]);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, batchId, reloadKey]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEdit(s: BatchSession) {
    setEditingId(s.id);
    setForm({
      title: s.title,
      startsAt: toInputValue(s.starts_at),
      meetingUrl: s.meeting_url,
      notes: s.notes ?? "",
    });
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!safeHttpsUrl(form.meetingUrl)) {
      setError("The meeting link must be a valid https:// URL.");
      return;
    }
    const when = new Date(form.startsAt);
    if (Number.isNaN(when.getTime())) {
      setError("Choose the session date and time.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/batch-sessions", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : { batchId }),
          title: form.title,
          meetingUrl: form.meetingUrl,
          startsAt: when.toISOString(),
          notes: form.notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not save the session.");
        return;
      }
      setNotice(
        editingId
          ? data.notified
            ? "Session updated. Students in this batch were notified of the change."
            : "Session updated."
          : data.notified
            ? "Session added. Every student in this batch has been notified."
            : "Session added, but the notification could not be sent.",
      );
      closeForm();
      setReloadKey((k) => k + 1);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this session link? Students will no longer see it.")) return;
    setNotice("");
    const res = await fetch("/api/admin/batch-sessions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not delete the session.");
      return;
    }
    setReloadKey((k) => k + 1);
  }

  const now = Date.now();
  const inputClass =
    "w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-chocolate-500">
          Add the meeting link for each live session. Students in this batch are
          notified as soon as a link is added.
        </p>
        <button
          onClick={openNew}
          className="shrink-0 bg-forest-600 hover:bg-forest-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
        >
          Add Session
        </button>
      </div>

      {notice && (
        <div className="bg-forest-50 border border-forest-200 text-forest-700 text-sm px-4 py-3 rounded-lg">
          {notice}
        </div>
      )}
      {error && !showForm && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-beige-300 p-5 space-y-4"
        >
          <h4 className="font-semibold text-chocolate-700">
            {editingId ? "Edit Session" : "New Session"}
          </h4>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Session title <span className="text-red-500">*</span>
            </label>
            <input
              required
              maxLength={150}
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputClass}
              placeholder="e.g. Week 3: CSS Flexbox live class"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Date and time <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Meeting link <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="url"
                maxLength={2048}
                value={form.meetingUrl}
                onChange={(e) => setForm({ ...form, meetingUrl: e.target.value })}
                className={inputClass}
                placeholder="https://meet.google.com/abc-defg-hij"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Notes for students{" "}
              <span className="font-normal text-chocolate-400">(optional)</span>
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass + " resize-none"}
              placeholder="e.g. Keep your camera on. Bring your laptop."
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Add and Notify Students"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="bg-beige-200 text-chocolate-700 text-sm font-medium px-4 py-2.5 rounded-lg transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="py-10 text-center text-chocolate-500 text-sm">
            Loading sessions...
          </div>
        ) : sessions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-beige-300 py-12 text-center text-chocolate-500 text-sm">
            No sessions yet.
          </div>
        ) : (
          sessions.map((s) => {
            const upcoming = new Date(s.starts_at).getTime() >= now - 3 * 3600_000;
            return (
              <div
                key={s.id}
                className="bg-white rounded-xl border border-beige-300 p-5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-chocolate-700">{s.title}</p>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${upcoming ? "bg-forest-100 text-forest-700" : "bg-beige-200 text-chocolate-500"}`}
                    >
                      {upcoming ? "Upcoming" : "Past"}
                    </span>
                  </div>
                  <p className="text-sm text-chocolate-500 mt-1">
                    {formatWhen(s.starts_at)}
                  </p>
                  {safeHttpsUrl(s.meeting_url) && (
                    <a
                      href={safeHttpsUrl(s.meeting_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-forest-600 hover:underline break-all"
                    >
                      {hostOf(s.meeting_url)}
                    </a>
                  )}
                  {s.notes && (
                    <p className="text-xs text-chocolate-400 mt-2 whitespace-pre-wrap">
                      {s.notes}
                    </p>
                  )}
                </div>
                <div className="flex gap-3 shrink-0">
                  <button
                    onClick={() => openEdit(s)}
                    className="text-forest-600 hover:underline text-sm font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

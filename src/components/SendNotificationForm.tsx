// src/components/admin/SendNotificationForm.tsx
// Add this to the admin dashboard — lectures upload page, announcements, etc.
"use client";

import { useState } from "react";

type Props = {
  // Pre-fill these when calling from lecture upload so admin doesn't have to retype
  defaultTitle?: string;
  defaultBody?: string;
  defaultType?: "lecture" | "announcement" | "general";
  defaultLink?: string;
};

export default function SendNotificationForm({
  defaultTitle = "",
  defaultBody = "",
  defaultType = "general",
  defaultLink = "",
}: Props) {
  const [form, setForm] = useState({
    title: defaultTitle,
    body: defaultBody,
    type: defaultType,
    link: defaultLink,
  });
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    const res = await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setStatus(res.ok ? "success" : "error");
    if (res.ok) {
      setTimeout(() => setStatus("idle"), 3000);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-beige-200 p-6">
      <h3 className="font-semibold text-chocolate-700 mb-4">
        Send Notification
      </h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-chocolate-500 mb-1">
              Type
            </label>
            <select
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-beige-200 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400"
            >
              <option value="lecture">🎓 New Lecture</option>
              <option value="announcement">📢 Announcement</option>
              <option value="general">🔔 General</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-chocolate-500 mb-1">
              Link{" "}
              <span className="font-normal text-chocolate-400">(optional)</span>
            </label>
            <input
              type="text"
              value={form.link}
              onChange={(e) => set("link", e.target.value)}
              placeholder="/dashboard/lectures"
              className="w-full px-3 py-2 rounded-xl border border-beige-200 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-chocolate-500 mb-1">
            Title
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="New lecture posted: Intro to Nmap"
            className="w-full px-3 py-2 rounded-xl border border-beige-200 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-chocolate-500 mb-1">
            Body
          </label>
          <textarea
            required
            rows={2}
            value={form.body}
            onChange={(e) => set("body", e.target.value)}
            placeholder="Week 3 lecture for Cyber Security is now available in your dashboard."
            className="w-full px-3 py-2 rounded-xl border border-beige-200 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl transition text-sm"
        >
          {status === "loading"
            ? "Sending…"
            : status === "success"
              ? "✓ Sent!"
              : "Send to All Students"}
        </button>
        {status === "error" && (
          <p className="text-red-500 text-xs text-center">
            Something went wrong. Try again.
          </p>
        )}
      </form>
    </div>
  );
}

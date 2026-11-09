"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = { onClose: () => void };

const PROJECT_TYPES = [
  "Business website",
  "E-commerce store",
  "Web application",
  "Landing page",
  "Redesign / rebuild",
  "Other",
];

const BUDGETS = [
  "Under ₨50,000",
  "₨50,000 – ₨1,00,000",
  "₨1,00,000 – ₨2,50,000",
  "₨2,50,000+",
  "Not sure yet",
];

export default function ClientLeadModal({ onClose }: Props) {
  const supabase = createClient();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    business: "",
    project_type: "",
    budget: "",
    message: "",
  });
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    const { error } = await supabase.from("client_leads").insert({
      name: form.name,
      email: form.email,
      phone: form.phone || null,
      business: form.business || null,
      project_type: form.project_type || null,
      budget: form.budget || null,
      message: form.message || null,
    });

    if (error) {
      setErrorMsg("Something went wrong. Please try again.");
      setStatus("error");
      return;
    }
    setStatus("success");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-xl relative flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 pt-8 pb-6 shrink-0 border-b border-beige-200">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-chocolate-400 hover:text-chocolate-700 transition"
            aria-label="Close"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
          <h2 className="text-xl font-bold text-chocolate-700">Get in Touch</h2>
          <p className="text-sm text-chocolate-500 mt-1">
            Tell us about your project and we&apos;ll get back to you within 24
            hours.
          </p>
        </div>

        {status === "success" ? (
          <div className="px-8 py-12 text-center">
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
            <p className="font-bold text-chocolate-700 text-lg">
              Message received!
            </p>
            <p className="text-sm text-chocolate-500 mt-1 mb-6">
              We&apos;ll reach out within 24 hours, in sha Allah.
            </p>
            <button
              onClick={onClose}
              className="text-sm text-forest-600 hover:underline font-medium"
            >
              Close
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="overflow-y-auto flex-1 px-8 py-6 space-y-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-beige-100 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-forest-300 [&::-webkit-scrollbar-thumb]:rounded-full"
          >
            {/* Name + Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                  Full Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Fatima Ahmed"
                  className="w-full px-4 py-2.5 rounded-xl border border-beige-300 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400 placeholder:text-chocolate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                  Email <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="fatima@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-beige-300 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400 placeholder:text-chocolate-300"
                />
              </div>
            </div>

            {/* Phone + Business */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                  WhatsApp Number{" "}
                  <span className="text-chocolate-400 font-normal">
                    (optional)
                  </span>
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="03XX XXXXXXX"
                  className="w-full px-4 py-2.5 rounded-xl border border-beige-300 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400 placeholder:text-chocolate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                  Business / Brand Name{" "}
                  <span className="text-chocolate-400 font-normal">
                    (optional)
                  </span>
                </label>
                <input
                  type="text"
                  value={form.business}
                  onChange={(e) => set("business", e.target.value)}
                  placeholder="Rasekh"
                  className="w-full px-4 py-2.5 rounded-xl border border-beige-300 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400 placeholder:text-chocolate-300"
                />
              </div>
            </div>

            {/* Project type + Budget */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                  Project Type
                </label>
                <select
                  value={form.project_type}
                  onChange={(e) => set("project_type", e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-beige-300 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400"
                >
                  <option value="">Select type</option>
                  {PROJECT_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                  Budget Range
                </label>
                <select
                  value={form.budget}
                  onChange={(e) => set("budget", e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-beige-300 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400"
                >
                  <option value="">Select range</option>
                  {BUDGETS.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-semibold text-chocolate-600 mb-1.5">
                Tell us about your project
              </label>
              <textarea
                rows={4}
                value={form.message}
                onChange={(e) => set("message", e.target.value)}
                placeholder="What do you need built? Any specific features, deadlines, or references?"
                className="w-full px-4 py-2.5 rounded-xl border border-beige-300 bg-beige-50 text-sm text-chocolate-700 focus:outline-none focus:ring-2 focus:ring-forest-400 placeholder:text-chocolate-300 resize-none"
              />
            </div>

            {errorMsg && (
              <p className="text-red-500 text-sm" role="alert">
                {errorMsg}
              </p>
            )}

            {/* Footer */}
            <div className="pt-1 pb-2">
              <button
                type="submit"
                disabled={status === "loading"}
                className="w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition text-sm"
              >
                {status === "loading" ? "Sending…" : "Send Message →"}
              </button>
              <p className="text-xs text-chocolate-400 text-center mt-3">
                We reply within 24 hours via email or WhatsApp.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

interface Newsletter {
  id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  status: "draft" | "published";
  published_at: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export default function AdminNewsletterListPage() {
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("newsletters")
        .select("*")
        .order("created_at", { ascending: false });
      if (!cancelled) {
        setNewsletters((data ?? []) as Newsletter[]);
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setDeleting(id);
    const supabase = createClient();
    await supabase.from("newsletters").delete().eq("id", id);
    setNewsletters((prev) => prev.filter((n) => n.id !== id));
    setDeleting(null);
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-chocolate-700">Newsletter</h1>
          <p className="text-sm text-chocolate-500 mt-0.5">
            Create and manage newsletter issues
          </p>
        </div>
        <Link
          href="/admin/newsletter/new"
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
          New Issue
        </Link>
      </div>

      {/* Stats row */}
      {!loading && newsletters.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Issues", value: newsletters.length },
            {
              label: "Published",
              value: newsletters.filter((n) => n.status === "published").length,
            },
            {
              label: "Drafts",
              value: newsletters.filter((n) => n.status === "draft").length,
            },
          ].map((s) => (
            <div
              key={s.label}
              className="bg-white border border-beige-300 rounded-xl p-4 text-center"
            >
              <p className="text-2xl font-bold text-chocolate-700">{s.value}</p>
              <p className="text-xs text-chocolate-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
        </div>
      ) : newsletters.length === 0 ? (
        <div className="bg-white border border-beige-300 rounded-2xl py-20 text-center">
          <div className="w-16 h-16 bg-beige-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="h-8 w-8 text-chocolate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
              />
            </svg>
          </div>
          <p className="font-semibold text-chocolate-700 mb-1">
            No newsletters yet
          </p>
          <p className="text-sm text-chocolate-500 mb-6">
            Create your first issue to get started.
          </p>
          <Link
            href="/admin/newsletter/new"
            className="inline-flex items-center gap-2 bg-forest-600 hover:bg-forest-700 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition"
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
            New Issue
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {newsletters.map((n) => (
            <div
              key={n.id}
              className="bg-white border border-beige-300 rounded-2xl p-5 flex items-center gap-5 hover:border-forest-300 hover:shadow-sm transition"
            >
              {/* Cover thumbnail */}
              {n.cover_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={n.cover_image_url}
                  alt=""
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-beige-200"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-beige-200 flex items-center justify-center shrink-0">
                  <svg
                    className="h-7 w-7 text-chocolate-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                    />
                  </svg>
                </div>
              )}

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      n.status === "published"
                        ? "bg-forest-100 text-forest-700"
                        : "bg-beige-300 text-chocolate-600"
                    }`}
                  >
                    {n.status === "published" ? "Published" : "Draft"}
                  </span>
                  {n.sent_at && (
                    <span className="text-xs text-chocolate-400">
                      ✉ Sent {formatDate(n.sent_at)}
                    </span>
                  )}
                </div>
                <p className="font-semibold text-chocolate-700 truncate">
                  {n.title}
                </p>
                <p className="text-xs text-chocolate-400 mt-0.5">
                  {n.status === "published" && n.published_at
                    ? `Published ${formatDate(n.published_at)}`
                    : `Last edited ${formatDate(n.updated_at)}`}
                  {" · "}
                  <span className="font-mono">/{n.slug}</span>
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {n.status === "published" && (
                  <Link
                    href={`/newsletter/${n.slug}`}
                    target="_blank"
                    className="text-xs text-forest-600 hover:text-forest-800 font-medium px-3 py-1.5 rounded-lg border border-forest-200 hover:border-forest-400 transition"
                  >
                    View ↗
                  </Link>
                )}
                <Link
                  href={`/admin/newsletter/${n.id}/edit`}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-beige-300 hover:border-forest-400 text-chocolate-600 hover:text-forest-700 transition"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(n.id, n.title)}
                  disabled={deleting === n.id}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-beige-300 hover:border-red-300 text-chocolate-400 hover:text-red-600 transition disabled:opacity-50"
                >
                  {deleting === n.id ? "…" : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

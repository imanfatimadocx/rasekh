"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

interface Newsletter {
  id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  published_at: string;
}

export default function PublicNewsletterListPage() {
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [subState, setSubState] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [subError, setSubError] = useState("");

  useEffect(() => {
    async function fetch() {
      const supabase = createClient();
      const { data } = await supabase
        .from("newsletters")
        .select("id, title, slug, cover_image_url, published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false });
      setNewsletters((data ?? []) as Newsletter[]);
      setLoading(false);
    }
    fetch();
  }, []);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    setSubState("loading");
    setSubError("");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        throw new Error(j.error ?? "Something went wrong");
      }
      setSubState("success");
    } catch (err) {
      setSubError(err instanceof Error ? err.message : "Something went wrong");
      setSubState("error");
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  return (
    <div className="min-h-screen bg-beige-100">
      {/* Hero */}
      <div className="relative bg-[url('/images/newsletter.jpeg')] bg-cover bg-center text-white py-20 px-6 text-center">
        <div className="absolute inset-0 bg-black/65" />
        <div className="relative z-10">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">
            A Letter For You
          </h1>
          <p className="text-forest-300 text-lg max-w-xl mx-auto leading-relaxed">
            Once a month, we sit down and write to you like a friend would.
            About girlhood, faith, the things we&apos;re figuring out, and the
            purpose Allah ﷻ has given us. You&apos;re not just a reader here.
            You&apos;re one of us.
          </p>
          <div className="mt-10 max-w-md mx-auto">
            {subState === "success" ? (
              <div className="bg-forest-800 rounded-2xl px-6 py-5 flex items-center gap-3">
                <span className="text-2xl"></span>
                <p className="text-forest-200 text-sm text-left">
                  You&apos;re subscribed! You&apos;ll get the next issue
                  straight in your inbox.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your@email.com"
                  className="flex-1 bg-forest-800 border border-forest-700 rounded-xl px-4 py-3 text-white placeholder-forest-500 text-sm focus:outline-none focus:border-forest-400 transition"
                />
                <button
                  type="submit"
                  disabled={subState === "loading"}
                  className="bg-forest-500 hover:bg-forest-400 text-white font-semibold px-5 py-3 rounded-xl text-sm transition disabled:opacity-60 whitespace-nowrap"
                >
                  {subState === "loading" ? "Subscribing…" : "Subscribe"}
                </button>
              </form>
            )}
            {subState === "error" && (
              <p className="text-red-400 text-xs mt-2">{subError}</p>
            )}
          </div>{" "}
          {/* ← closes max-w-md */}
        </div>{" "}
        {/* ← closes relative z-10 */}
      </div>{" "}
      {/* ← closes hero */}
      {/* Issues grid */}
      <div className="max-w-5xl mx-auto px-6 py-16">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
          </div>
        ) : newsletters.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-chocolate-500 text-lg">
              No issues published yet, check back soon!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {newsletters.map((n) => (
              <Link
                key={n.id}
                href={`/newsletter/${n.slug}`}
                className="group bg-white rounded-2xl overflow-hidden border border-beige-300 hover:border-forest-300 hover:shadow-lg transition"
              >
                {/* Cover */}
                {n.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={n.cover_image_url}
                    alt={n.title}
                    className="w-full h-48 object-cover"
                  />
                ) : (
                  <div className="w-full h-48 bg--to-br from-forest-800 to-forest-600 flex items-center justify-center">
                    <svg
                      className="h-12 w-12 text-forest-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                      />
                    </svg>
                  </div>
                )}
                {/* Info */}
                <div className="p-5">
                  <p className="text-xs text-chocolate-400 mb-2">
                    {formatDate(n.published_at)}
                  </p>
                  <h2 className="font-bold text-chocolate-700 text-lg leading-snug group-hover:text-forest-700 transition">
                    {n.title}
                  </h2>
                  <p className="text-xs text-forest-600 font-medium mt-3 group-hover:underline">
                    Read issue →
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

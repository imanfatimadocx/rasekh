"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { generateHTML } from "@tiptap/html";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Link_ from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";

interface Newsletter {
  id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  content: object;
  published_at: string;
}

// Render TipTap JSON → HTML
function renderContent(json: object): string {
  try {
    return generateHTML(json as Parameters<typeof generateHTML>[0], [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      FontFamily,
      Link_,
      Image,
    ]);
  } catch {
    return "<p>Unable to render content.</p>";
  }
}

export default function PublicNewsletterIssuePage() {
  const params = useParams();
  const slug = params?.slug as string;
  const [newsletter, setNewsletter] = useState<Newsletter | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [email, setEmail] = useState("");
  const [subState, setSubState] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");

  useEffect(() => {
    if (!slug) return;
    async function fetch() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("newsletters")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .single();
      if (error || !data) {
        setNotFound(true);
      } else {
        setNewsletter(data as Newsletter);
      }
      setLoading(false);
    }
    fetch();
  }, [slug]);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    setSubState("loading");
    try {
      const res = await window.fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error();
      setSubState("success");
    } catch {
      setSubState("error");
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound || !newsletter) {
    return (
      <div className="min-h-screen bg-beige-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-6xl mb-4">📭</p>
          <h1 className="text-2xl font-bold text-chocolate-700 mb-2">
            Issue not found
          </h1>
          <p className="text-chocolate-500 mb-6">
            This newsletter issue doesn&apos;t exist or isn&apos;t published
            yet.
          </p>
          <Link
            href="/newsletter"
            className="text-forest-600 hover:underline font-medium"
          >
            ← Back to all issues
          </Link>
        </div>
      </div>
    );
  }

  const htmlContent = renderContent(newsletter.content);

  return (
    <div className="min-h-screen bg-beige-100">
      {/* Back nav */}
      <div className="max-w-3xl mx-auto px-6 pt-8">
        <Link
          href="/newsletter"
          className="text-sm text-chocolate-500 hover:text-forest-700 transition font-medium flex items-center gap-1"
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
              d="M15 19l-7-7 7-7"
            />
          </svg>
          All issues
        </Link>
      </div>

      {/* Cover image */}
      {newsletter.cover_image_url && (
        <div className="max-w-3xl mx-auto px-6 mt-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={newsletter.cover_image_url}
            alt={newsletter.title}
            className="w-full rounded-2xl object-cover max-h-80"
          />
        </div>
      )}

      {/* Article */}
      <article className="max-w-3xl mx-auto px-6 py-10">
        <header className="mb-10">
          <p className="text-sm text-chocolate-400 mb-3">
            {formatDate(newsletter.published_at)}
          </p>
          <h1 className="text-3xl md:text-4xl font-bold text-chocolate-800 leading-tight">
            {newsletter.title}
          </h1>
        </header>

        {/* Rich content */}
        <div
          className="prose prose-lg prose-chocolate max-w-none
            prose-headings:font-bold prose-headings:text-chocolate-800
            prose-p:text-chocolate-700 prose-p:leading-relaxed
            prose-a:text-forest-600 prose-a:no-underline hover:prose-a:underline
            prose-img:rounded-xl prose-img:shadow-md
            prose-blockquote:border-forest-400 prose-blockquote:text-chocolate-600
            prose-strong:text-chocolate-800
            prose-code:text-forest-700 prose-code:bg-beige-200 prose-code:px-1 prose-code:rounded
            prose-hr:border-beige-300"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      </article>

      {/* Subscribe CTA at bottom */}
      <div className="bg-forest-900 text-white py-16 mt-8">
        <div className="max-w-xl mx-auto px-6 text-center">
          <h2 className="text-2xl font-bold mb-2">Want more like this?</h2>
          <p className="text-forest-300 mb-8 text-sm">
            Subscribe to get the next issue delivered straight to your inbox.
          </p>
          {subState === "success" ? (
            <p className="text-forest-300">
              🎉 You&apos;re subscribed! See you in the next issue.
            </p>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="flex gap-2 max-w-sm mx-auto"
            >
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
                className="bg-forest-500 hover:bg-forest-400 text-white font-semibold px-5 py-3 rounded-xl text-sm transition disabled:opacity-60"
              >
                {subState === "loading" ? "…" : "Subscribe"}
              </button>
            </form>
          )}
          {subState === "error" && (
            <p className="text-red-400 text-xs mt-2">
              Something went wrong. Try again?
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

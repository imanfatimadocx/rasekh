"use client";

// Student dashboard card: upcoming live sessions (with join links) for every
// batch the student is enrolled in. Row Level Security guarantees a student can
// only ever read sessions of their own batches.

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { safeHttpsUrl } from "@/lib/utils";

interface Session {
  id: string;
  batch_id: string;
  title: string;
  meeting_url: string;
  starts_at: string;
  notes: string | null;
}

interface BatchRef {
  id: string;
  label: string;
}

const LIVE_WINDOW_MS = 3 * 3600_000; // a session counts as "live" for 3 hours

function relativeStart(startMs: number, nowMs: number): string {
  const diff = startMs - nowMs;
  if (diff <= 0) return "Live now";
  const mins = Math.round(diff / 60_000);
  if (mins < 60) return `Starts in ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Starts in ${hours} h`;
  const days = Math.floor(hours / 24);
  return `Starts in ${days} day${days === 1 ? "" : "s"}`;
}

export default function LiveSessions({ batches }: { batches: BatchRef[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const batchKey = batches.map((b) => b.id).join(",");
  const labelById = useMemo(
    () => new Map(batches.map((b) => [b.id, b.label])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [batchKey],
  );

  // Keep the countdown labels fresh.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  // Load sessions, and reload when an admin adds / changes one.
  useEffect(() => {
    if (!batchKey) return;
    let cancelled = false;
    const cutoff = new Date(Date.now() - LIVE_WINDOW_MS).toISOString();
    supabase
      .from("batch_sessions")
      .select("id, batch_id, title, meeting_url, starts_at, notes")
      .in("batch_id", batchKey.split(","))
      .gte("starts_at", cutoff)
      .order("starts_at", { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        setSessions((data ?? []) as Session[]);
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, batchKey, reloadKey]);

  useEffect(() => {
    const channel = supabase
      .channel("student-batch-sessions")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "batch_sessions" },
        () => setReloadKey((k) => k + 1),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  if (batches.length === 0) return null;

  return (
    <section
      aria-labelledby="live-sessions-heading"
      className="bg-white rounded-2xl border border-beige-300 p-6"
    >
      <h3
        id="live-sessions-heading"
        className="text-lg font-bold text-chocolate-700 mb-4"
      >
        Live Sessions
      </h3>

      {!loaded ? (
        <p className="text-sm text-chocolate-400">Loading...</p>
      ) : sessions.length === 0 ? (
        <p className="text-sm text-chocolate-400">
          No upcoming sessions yet. You will be notified when a link is added.
        </p>
      ) : (
        <ul className="space-y-3">
          {sessions.map((s) => {
            const startMs = new Date(s.starts_at).getTime();
            const url = safeHttpsUrl(s.meeting_url);
            const live = startMs <= now;
            return (
              <li
                key={s.id}
                className={`rounded-xl border p-4 flex items-start justify-between gap-4 flex-wrap ${
                  live
                    ? "border-forest-400 bg-forest-50"
                    : "border-beige-300 bg-beige-50"
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-chocolate-700">{s.title}</p>
                  {batches.length > 1 && (
                    <p className="text-xs text-chocolate-400 mt-0.5">
                      {labelById.get(s.batch_id)}
                    </p>
                  )}
                  <p className="text-sm text-chocolate-500 mt-1">
                    {new Date(s.starts_at).toLocaleString("en-GB", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })}
                    <span
                      className={`ml-2 text-xs font-semibold ${live ? "text-forest-700" : "text-chocolate-400"}`}
                    >
                      {relativeStart(startMs, now)}
                    </span>
                  </p>
                  {s.notes && (
                    <p className="text-xs text-chocolate-500 mt-2 whitespace-pre-wrap">
                      {s.notes}
                    </p>
                  )}
                </div>
                {url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 bg-forest-600 hover:bg-forest-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                  >
                    Join session
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

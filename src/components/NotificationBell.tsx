// src/components/NotificationBell.tsx
// Drop this in the student dashboard header.
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Notification = {
  id: string;
  created_at: string;
  title: string;
  body: string;
  type: string;
  link: string | null;
  read_by: string[];
};

export default function NotificationBell({ userId }: { userId: string }) {
  const supabase = createClient();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const unread = notifications.filter(
    (n) => !n.read_by.includes(userId),
  ).length;

  // Initial fetch
  useEffect(() => {
    supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (data) setNotifications(data as Notification[]);
      });
  }, [supabase]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload) => {
          setNotifications((prev) => [payload.new as Notification, ...prev]);
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  async function markRead(id: string, readBy: string[]) {
    if (readBy.includes(userId)) return;
    const updated = [...readBy, userId];
    await supabase
      .from("notifications")
      .update({ read_by: updated })
      .eq("id", id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read_by: updated } : n)),
    );
  }

  async function markAllRead() {
    const unreadItems = notifications.filter(
      (n) => !n.read_by.includes(userId),
    );
    await Promise.all(
      unreadItems.map((n) =>
        supabase
          .from("notifications")
          .update({ read_by: [...n.read_by, userId] })
          .eq("id", n.id),
      ),
    );
    setNotifications((prev) =>
      prev.map((n) =>
        n.read_by.includes(userId)
          ? n
          : { ...n, read_by: [...n.read_by, userId] },
      ),
    );
  }

  const ICONS: Record<string, string> = {
    lecture: "🎓",
    announcement: "📢",
    general: "🔔",
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 rounded-xl hover:bg-beige-100 transition text-chocolate-600"
        aria-label="Notifications"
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
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unread > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-beige-200 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-beige-100">
            <p className="font-semibold text-chocolate-700 text-sm">
              Notifications
            </p>
            {unread > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-forest-600 hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-beige-100 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-beige-300 [&::-webkit-scrollbar-thumb]:rounded-full">
            {notifications.length === 0 && (
              <p className="text-center text-chocolate-400 text-sm py-8">
                No notifications yet
              </p>
            )}
            {notifications.map((n) => {
              const isUnread = !n.read_by.includes(userId);
              const time = new Date(n.created_at).toLocaleDateString("en-PK", {
                day: "numeric",
                month: "short",
              });
              return (
                <div
                  key={n.id}
                  onClick={() => {
                    markRead(n.id, n.read_by);
                    if (n.link) window.location.href = n.link;
                  }}
                  className={`px-4 py-3 cursor-pointer hover:bg-beige-50 transition ${isUnread ? "bg-forest-50" : ""}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-base mt-0.5 shrink-0">
                      {ICONS[n.type] ?? "🔔"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm leading-tight ${isUnread ? "font-semibold text-chocolate-800" : "text-chocolate-600"}`}
                      >
                        {n.title}
                      </p>
                      <p className="text-xs text-chocolate-500 mt-0.5 line-clamp-2">
                        {n.body}
                      </p>
                      <p className="text-[11px] text-chocolate-400 mt-1">
                        {time}
                      </p>
                    </div>
                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-forest-500 shrink-0 mt-1.5" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

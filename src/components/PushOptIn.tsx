"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

type State = "loading" | "unsupported" | "denied" | "subscribed" | "idle";

function getInitialState(): State {
  if (typeof window === "undefined") return "loading";
  if (!("serviceWorker" in navigator) || !("PushManager" in window))
    return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "loading";
}

export default function PushOptIn({ userId }: { userId: string }) {
  const [state, setState] = useState<State>(getInitialState);

  useEffect(() => {
    if (state === "unsupported" || state === "denied") return;

    navigator.serviceWorker.ready.then(async (reg) => {
      const existing = await reg.pushManager.getSubscription();
      setState(existing ? "subscribed" : "idle");
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function subscribe() {
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
      });
      const { endpoint, keys } = sub.toJSON() as {
        endpoint: string;
        keys: { p256dh: string; auth: string };
      };
      const supabase = createClient();
      await supabase
        .from("push_subscriptions")
        .upsert(
          { user_id: userId, endpoint, p256dh: keys.p256dh, auth: keys.auth },
          { onConflict: "endpoint" },
        );
      setState("subscribed");
    } catch {
      setState("idle");
    }
  }

  async function unsubscribe() {
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe();
        const supabase = createClient();
        await supabase
          .from("push_subscriptions")
          .delete()
          .eq("endpoint", sub.endpoint);
      }
      setState("idle");
    } catch {
      setState("subscribed");
    }
  }

  if (state === "unsupported")
    return (
      <p className="text-xs text-chocolate-400">
        Push notifications aren&apos;t supported in this browser.
      </p>
    );
  if (state === "denied")
    return (
      <p className="text-xs text-red-400">
        Notifications are blocked. Enable them in your browser settings.
      </p>
    );

  return (
    <div className="flex items-center gap-3">
      <div>
        <p className="text-sm font-medium text-chocolate-700">
          Browser notifications
        </p>
        <p className="text-xs text-chocolate-400">
          {state === "subscribed"
            ? "You'll be notified when new lectures are posted."
            : "Get notified when new lectures are posted."}
        </p>
      </div>
      <button
        onClick={state === "subscribed" ? unsubscribe : subscribe}
        disabled={state === "loading"}
        className={`shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition disabled:opacity-50 ${
          state === "subscribed"
            ? "bg-beige-200 text-chocolate-600 hover:bg-beige-300"
            : "bg-forest-600 text-white hover:bg-forest-700"
        }`}
      >
        {state === "loading"
          ? "…"
          : state === "subscribed"
            ? "Turn off"
            : "Turn on"}
      </button>
    </div>
  );
}

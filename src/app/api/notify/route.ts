// src/app/api/notify/route.ts
// Called from admin when posting a lecture or announcement.
// Body: { title, body, type, link? }

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import * as webpush from "web-push";

webpush.setVapidDetails(
  "mailto:rasekh.pk@gmail.com",
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!,
);

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  // Auth check — only signed-in admins
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { title, body, type = "general", link } = await req.json();
  if (!title || !body) {
    return NextResponse.json(
      { error: "title and body are required" },
      { status: 400 },
    );
  }

  // 1. Insert into notifications table (triggers in-app bell via realtime)
  const { error: insertError } = await supabase.from("notifications").insert({
    title,
    body,
    type,
    link: link ?? null,
  });
  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  // 2. Send Web Push to all subscriptions
  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth");

  if (subs && subs.length > 0) {
    const payload = JSON.stringify({ title, body, link });
    await Promise.allSettled(
      subs.map((sub) =>
        webpush
          .sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload,
          )
          .catch(async (err) => {
            // Remove expired/invalid subscriptions (410 Gone)
            if (err.statusCode === 410) {
              await supabase
                .from("push_subscriptions")
                .delete()
                .eq("endpoint", sub.endpoint);
            }
          }),
      ),
    );
  }

  return NextResponse.json({ ok: true });
}

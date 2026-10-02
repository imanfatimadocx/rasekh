// app/api/newsletter/subscribe/route.ts

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const { email } = (await req.json()) as { email?: string };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Valid email required" },
        { status: 400 },
      );
    }

    const supabase = await createClient();

    // Upsert: if already subscribed, re-activate (clear unsubscribed_at)
    const { error } = await supabase
      .from("newsletter_subscribers")
      .upsert(
        { email, unsubscribed_at: null },
        { onConflict: "email", ignoreDuplicates: false },
      );

    if (error) {
      console.error("[subscribe]", error);
      return NextResponse.json(
        { error: "Could not subscribe. Try again." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[subscribe]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

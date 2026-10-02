// app/api/newsletter/unsubscribe/route.ts
// One-click unsubscribe via token in email footer link

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return new NextResponse("Invalid unsubscribe link.", { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("newsletter_subscribers")
    .update({ unsubscribed_at: new Date().toISOString() })
    .eq("token", token)
    .is("unsubscribed_at", null)
    .select("email")
    .single();

  if (error || !data) {
    // Either already unsubscribed or token not found — show success anyway
    return new NextResponse(unsubscribedHtml("You are already unsubscribed."), {
      headers: { "Content-Type": "text/html" },
    });
  }

  return new NextResponse(
    unsubscribedHtml(`${data.email} has been unsubscribed.`),
    {
      headers: { "Content-Type": "text/html" },
    },
  );
}

function unsubscribedHtml(message: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Unsubscribed</title>
  <style>
    body { margin: 0; font-family: Georgia, serif; background: #f5f1ea; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .card { background: #fff; border-radius: 16px; padding: 48px 40px; max-width: 420px; text-align: center; box-shadow: 0 2px 16px rgba(0,0,0,.06); }
    h1 { margin: 0 0 12px; font-size: 22px; color: #1a3a2a; }
    p { margin: 0; color: #7a6a5a; font-size: 14px; line-height: 1.6; font-family: sans-serif; }
    a { color: #2d5a3d; }
  </style>
</head>
<body>
  <div class="card">
    <div style="font-size:40px;margin-bottom:16px;">👋</div>
    <h1>Unsubscribed</h1>
    <p>${message}</p>
    <p style="margin-top:16px;"><a href="/">Back to Rasekh</a></p>
  </div>
</body>
</html>`;
}

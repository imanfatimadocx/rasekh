// app/api/newsletter/unsubscribe/route.ts
// Unsubscribe via the token in the email footer link.
//
// GET only shows a confirmation page. The change itself happens on POST, so
// mail scanners and link previewers that open every link in an email can no
// longer unsubscribe people by accident.

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml } from "@/lib/utils";

const TOKEN = /^[\w\-.+/=]{8,200}$/;

function page(html: string, status = 200) {
  return new NextResponse(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
    },
  });
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  if (!TOKEN.test(token)) {
    return page(
      shell("<h1>Invalid link</h1><p>This unsubscribe link is not valid.</p>"),
      400,
    );
  }
  return page(
    shell(`
    <h1>Unsubscribe from the Rasekh newsletter?</h1>
    <p>You will stop receiving new issues by email.</p>
    <form method="POST" action="/api/newsletter/unsubscribe?token=${escapeHtml(encodeURIComponent(token))}">
      <button type="submit">Yes, unsubscribe me</button>
    </form>
    <p style="margin-top:16px;"><a href="/">Keep me subscribed</a></p>`),
  );
}

export async function POST(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  if (!TOKEN.test(token)) {
    return page(
      shell("<h1>Invalid link</h1><p>This unsubscribe link is not valid.</p>"),
      400,
    );
  }

  // Public endpoint, authorized by the unguessable per-subscriber token.
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("newsletter_subscribers")
    .update({ unsubscribed_at: new Date().toISOString() })
    .eq("token", token)
    .is("unsubscribed_at", null)
    .select("email")
    .maybeSingle();

  // Same answer whether the token was new, already used, or unknown.
  return page(
    shell(
      `<h1>Unsubscribed</h1><p>${
        data ? `${escapeHtml(data.email)} has been unsubscribed.` : "You are unsubscribed."
      }</p><p style="margin-top:16px;"><a href="/">Back to Rasekh</a></p>`,
    ),
  );
}

function shell(inner: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>Newsletter</title>
  <style>
    body { margin: 0; font-family: Georgia, serif; background: #f5f1ea; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .card { background: #fff; border-radius: 16px; padding: 48px 40px; max-width: 420px; text-align: center; box-shadow: 0 2px 16px rgba(0,0,0,.06); }
    h1 { margin: 0 0 12px; font-size: 22px; color: #1a3a2a; }
    p { margin: 0; color: #7a6a5a; font-size: 14px; line-height: 1.6; font-family: sans-serif; }
    a { color: #2d5a3d; }
    button { margin-top: 20px; background: #2d5a3d; color: #fff; border: 0; border-radius: 10px; padding: 12px 24px; font-size: 14px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">${inner}</div>
</body>
</html>`;
}

// app/api/newsletter/send/route.ts
// Called by NewsletterEditorPage when admin clicks "Publish & Send"

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/admin-auth";
import { escapeHtml, safeHttpUrl, siteUrl } from "@/lib/utils";

const resend = new Resend(process.env.RESEND_API_KEY);

// Your Resend verified "from" address — update to match your domain
const FROM = "Rasekh <noreply@rasekh.pk>";
// Base URL for unsubscribe links
const BASE_URL = siteUrl();

export async function POST(req: NextRequest) {
  // Must be an admin with the "manage newsletters" permission.
  const auth = await requireAdmin("manage_newsletters");
  if (!auth.ok) return auth.response;

  try {
    const { newsletterId } = (await req.json()) as { newsletterId?: string };
    if (!newsletterId) {
      return NextResponse.json(
        { error: "newsletterId required" },
        { status: 400 },
      );
    }

    const supabase = await createClient();

    // Fetch the newsletter
    const { data: newsletter, error: nlErr } = await supabase
      .from("newsletters")
      .select("*")
      .eq("id", newsletterId)
      .single();

    if (nlErr || !newsletter) {
      return NextResponse.json(
        { error: "Newsletter not found" },
        { status: 404 },
      );
    }

    // Guard against sending the same issue twice (double click / retry).
    if (newsletter.sent_at) {
      return NextResponse.json(
        { error: "This newsletter has already been sent." },
        { status: 409 },
      );
    }

    // Fetch all active subscribers
    const { data: subscribers } = await supabase
      .from("newsletter_subscribers")
      .select("email, token")
      .is("unsubscribed_at", null);

    if (!subscribers || subscribers.length === 0) {
      // Mark sent anyway (no subscribers yet — ok)
      await supabase
        .from("newsletters")
        .update({ sent_at: new Date().toISOString() })
        .eq("id", newsletterId);
      return NextResponse.json({ sent: 0 });
    }

    // Build email HTML
    // We render the TipTap JSON server-side to HTML with @tiptap/html
    // (This import is dynamic so it doesn't blow up the edge bundle)
    const { generateHTML } = await import("@tiptap/html");
    const StarterKit = (await import("@tiptap/starter-kit")).default;
    const Underline = (await import("@tiptap/extension-underline")).default;
    const TextAlign = (await import("@tiptap/extension-text-align")).default;
    const { TextStyle } = (await import("@tiptap/extension-text-style")) as {
      TextStyle: Parameters<typeof generateHTML>[1][number];
    };
    const { Color } = await import("@tiptap/extension-color");
    const FontFamily = (await import("@tiptap/extension-font-family")).default;
    const Link_ = (await import("@tiptap/extension-link")).default;
    const Image_ = (await import("@tiptap/extension-image")).default;

    let bodyHtml = "";
    try {
      bodyHtml = generateHTML(newsletter.content, [
        StarterKit,
        Underline,
        TextAlign.configure({ types: ["heading", "paragraph"] }),
        TextStyle,
        Color,
        FontFamily,
        Link_,
        Image_,
      ]);
    } catch {
      bodyHtml = "<p>Unable to render content.</p>";
    }

    const coverUrl = safeHttpUrl(newsletter.cover_image_url);
    const coverImg = coverUrl
      ? `<img src="${escapeHtml(coverUrl)}" style="width:100%;max-height:300px;object-fit:cover;border-radius:12px;margin-bottom:28px;" alt="" />`
      : "";

    // Send in batches of 50 (Resend limit per batch call)
    const BATCH_SIZE = 50;
    let sent = 0;

    for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
      const batch = subscribers.slice(i, i + BATCH_SIZE);
      const emails = batch.map((sub) => {
        const unsubLink = `${BASE_URL}/api/newsletter/unsubscribe?token=${encodeURIComponent(sub.token)}`;
        return {
          from: FROM,
          to: sub.email,
          subject: newsletter.title,
          html: buildEmailHtml({
            title: escapeHtml(newsletter.title),
            coverImg,
            bodyHtml,
            unsubLink,
            viewLink: `${BASE_URL}/newsletter/${encodeURIComponent(newsletter.slug)}`,
          }),
        };
      });

      await resend.batch.send(emails);
      sent += batch.length;
    }

    // Mark as sent
    await supabase
      .from("newsletters")
      .update({ sent_at: new Date().toISOString() })
      .eq("id", newsletterId);

    return NextResponse.json({ sent });
  } catch (err) {
    console.error("[newsletter/send]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

function buildEmailHtml({
  title,
  coverImg,
  bodyHtml,
  unsubLink,
  viewLink,
}: {
  title: string;
  coverImg: string;
  bodyHtml: string;
  unsubLink: string;
  viewLink: string;
}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f5f1ea;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f1ea;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.06);">

        <!-- Header -->
        <tr>
          <td style="background:#1a3a2a;padding:28px 40px;text-align:center;">
            <p style="margin:0;color:#a8c5a0;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-family:sans-serif;">Rasekh</p>
            <h1 style="margin:8px 0 0;color:#ffffff;font-size:26px;line-height:1.3;font-family:Georgia,serif;">${title}</h1>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:40px 40px 32px;">
            ${coverImg}
            <div style="color:#3b2a1a;font-size:16px;line-height:1.8;">
              ${bodyHtml}
            </div>
          </td>
        </tr>

        <!-- Read online CTA -->
        <tr>
          <td style="padding:0 40px 32px;text-align:center;">
            <a href="${viewLink}"
              style="display:inline-block;background:#2d5a3d;color:#fff;text-decoration:none;font-size:14px;font-family:sans-serif;font-weight:600;padding:12px 28px;border-radius:10px;">
              Read online
            </a>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f5f1ea;padding:24px 40px;text-align:center;border-top:1px solid #e8e0d4;">
            <p style="margin:0 0 8px;color:#7a6a5a;font-size:12px;font-family:sans-serif;">
              You&apos;re receiving this because you subscribed to the Rasekh newsletter.
            </p>
            <a href="${unsubLink}"
              style="color:#7a6a5a;font-size:12px;font-family:sans-serif;text-decoration:underline;">
              Unsubscribe
            </a>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

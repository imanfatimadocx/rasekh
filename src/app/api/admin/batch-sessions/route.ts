// Admin API for per-batch live session links.
//   POST   { batchId, title, meetingUrl, startsAt, notes? }  create + notify
//   PATCH  { id, title?, meetingUrl?, startsAt?, notes? }     update (+ notify if link/time changed)
//   DELETE { id }

import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendNotification } from "@/lib/notifications";
import { safeHttpsUrl } from "@/lib/utils";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DISPLAY_TZ = "Asia/Karachi";

function formatWhen(iso: string): string {
  return (
    new Date(iso).toLocaleString("en-GB", {
      timeZone: DISPLAY_TZ,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }) + " PKT"
  );
}

type Fields = {
  title?: string;
  meeting_url?: string;
  starts_at?: string;
  notes?: string | null;
};

/** Validates the editable fields; only fields present in `input` are returned. */
function parseFields(
  input: Record<string, unknown>,
  requireAll: boolean,
): { ok: true; fields: Fields } | { ok: false; error: string } {
  const fields: Fields = {};

  if (requireAll || input.title !== undefined) {
    const title = typeof input.title === "string" ? input.title.trim() : "";
    if (title.length < 1 || title.length > 150) {
      return { ok: false, error: "Title is required (max 150 characters)." };
    }
    fields.title = title;
  }

  if (requireAll || input.meetingUrl !== undefined) {
    const raw = typeof input.meetingUrl === "string" ? input.meetingUrl : "";
    const url = safeHttpsUrl(raw);
    if (!url || url.length > 2048) {
      return { ok: false, error: "Meeting link must be a valid https:// URL." };
    }
    fields.meeting_url = url;
  }

  if (requireAll || input.startsAt !== undefined) {
    const d = new Date(String(input.startsAt ?? ""));
    if (Number.isNaN(d.getTime())) {
      return { ok: false, error: "A valid start date and time is required." };
    }
    fields.starts_at = d.toISOString();
  }

  if (input.notes !== undefined) {
    const notes = typeof input.notes === "string" ? input.notes.trim() : "";
    if (notes.length > 500) {
      return { ok: false, error: "Notes can be at most 500 characters." };
    }
    fields.notes = notes || null;
  }

  return { ok: true, fields };
}

async function readJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin("manage_courses");
  if (!auth.ok) return auth.response;

  const input = await readJson(req);
  if (!input) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const batchId = typeof input.batchId === "string" ? input.batchId : "";
  if (!UUID.test(batchId)) {
    return NextResponse.json({ error: "Invalid batchId" }, { status: 400 });
  }

  const parsed = parseFields(input, true);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const admin = createAdminClient();

  const { data: batch } = await admin
    .from("batches")
    .select("id, name")
    .eq("id", batchId)
    .maybeSingle();
  if (!batch) return NextResponse.json({ error: "Batch not found" }, { status: 404 });

  const { data: session, error } = await admin
    .from("batch_sessions")
    .insert({ ...parsed.fields, batch_id: batchId, created_by: auth.ctx.userId })
    .select("*")
    .single();
  if (error || !session) {
    console.error("[batch-sessions] insert failed", error?.message);
    return NextResponse.json({ error: "Could not save the session" }, { status: 500 });
  }

  // Notify every student enrolled in this batch right away.
  // The link itself is not put in the message; students open it from their dashboard.
  const notified = await sendNotification({
    title: `New live session: ${session.title}`,
    body: `${batch.name} - ${formatWhen(session.starts_at)}. Open your dashboard to join.`,
    type: "session",
    link: "/dashboard",
    batchId,
  });

  return NextResponse.json({
    ok: true,
    session,
    notified: notified.ok,
    pushed: notified.ok ? notified.pushed : 0,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin("manage_courses");
  if (!auth.ok) return auth.response;

  const input = await readJson(req);
  if (!input) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const id = typeof input.id === "string" ? input.id : "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const parsed = parseFields(input, false);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (Object.keys(parsed.fields).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: before } = await admin
    .from("batch_sessions")
    .select("*, batch:batches(name)")
    .eq("id", id)
    .maybeSingle();
  if (!before) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  const { data: session, error } = await admin
    .from("batch_sessions")
    .update({ ...parsed.fields, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !session) {
    console.error("[batch-sessions] update failed", error?.message);
    return NextResponse.json({ error: "Could not update the session" }, { status: 500 });
  }

  const changed =
    (parsed.fields.meeting_url && parsed.fields.meeting_url !== before.meeting_url) ||
    (parsed.fields.starts_at && parsed.fields.starts_at !== before.starts_at);

  let notified = false;
  if (changed) {
    const batchName = (before.batch as { name?: string } | null)?.name ?? "Your batch";
    const result = await sendNotification({
      title: `Session updated: ${session.title}`,
      body: `${batchName} - ${formatWhen(session.starts_at)}. Check your dashboard for the latest link.`,
      type: "session",
      link: "/dashboard",
      batchId: before.batch_id,
    });
    notified = result.ok;
  }

  return NextResponse.json({ ok: true, session, notified });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin("manage_courses");
  if (!auth.ok) return auth.response;

  const input = await readJson(req);
  const id = typeof input?.id === "string" ? input.id : "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const admin = createAdminClient();
  const { error } = await admin.from("batch_sessions").delete().eq("id", id);
  if (error) {
    console.error("[batch-sessions] delete failed", error.message);
    return NextResponse.json({ error: "Could not delete the session" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

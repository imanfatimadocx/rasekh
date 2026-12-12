// Called from the admin panel to broadcast an announcement.
// Body: { title, body, type?, link?, batchId? }

import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  NOTIFICATION_TYPES,
  sendNotification,
  type NotificationType,
} from "@/lib/notifications";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  // Only admins may broadcast. Previously any signed-in user could.
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { title, body, type, link, batchId } = payload;
  if (typeof title !== "string" || typeof body !== "string" || !title.trim() || !body.trim()) {
    return NextResponse.json(
      { error: "title and body are required" },
      { status: 400 },
    );
  }
  if (batchId != null && (typeof batchId !== "string" || !UUID.test(batchId))) {
    return NextResponse.json({ error: "Invalid batchId" }, { status: 400 });
  }

  const result = await sendNotification({
    title,
    body,
    type: NOTIFICATION_TYPES.includes(type as NotificationType)
      ? (type as NotificationType)
      : "general",
    link: typeof link === "string" ? link : null,
    batchId: (batchId as string | null | undefined) ?? null,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, pushed: result.pushed });
}

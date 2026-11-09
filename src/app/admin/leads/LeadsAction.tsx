"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Status = "new" | "contacted" | "closed";

export default function LeadActions({
  id,
  phone,
  initialStatus,
}: {
  id: string;
  phone: string | null;
  initialStatus: Status;
}) {
  const [status, setStatus] = useState<Status>(initialStatus);
  const [deleted, setDeleted] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function cycleStatus() {
    const next: Record<Status, Status> = {
      new: "contacted",
      contacted: "closed",
      closed: "new",
    };
    const nextStatus = next[status];
    const supabase = createClient();
    await supabase
      .from("client_leads")
      .update({ status: nextStatus })
      .eq("id", id);
    setStatus(nextStatus);
  }

  async function deleteLead() {
    const supabase = createClient();
    await supabase.from("client_leads").delete().eq("id", id);
    setDeleted(true);
  }

  if (deleted) {
    return <span className="text-xs text-chocolate-400 italic">Deleted</span>;
  }

  const statusLabel: Record<Status, string> = {
    new: "Mark Contacted",
    contacted: "Mark Closed",
    closed: "Reopen",
  };

  const statusColor: Record<Status, string> = {
    new: "bg-amber-100 text-amber-700",
    contacted: "bg-blue-100 text-blue-700",
    closed: "bg-forest-100 text-forest-700",
  };

  return (
    <div className="flex flex-col gap-2 items-start">
      {/* Status badge */}
      <span
        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColor[status]}`}
      >
        {status}
      </span>

      {/* WhatsApp link */}
      {phone && (
        <a
          href={`https://wa.me/92${phone.replace(/^0/, "")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-green-600 hover:underline font-medium"
        >
          WhatsApp
        </a>
      )}

      {/* Cycle status */}
      <button
        onClick={cycleStatus}
        className="text-xs text-forest-600 hover:text-forest-800 font-medium underline"
      >
        {statusLabel[status]}
      </button>

      {/* Delete */}
      {confirmDelete ? (
        <div className="flex items-center gap-2">
          <button
            onClick={deleteLead}
            className="text-xs text-red-600 hover:text-red-800 font-semibold underline"
          >
            Confirm
          </button>
          <button
            onClick={() => setConfirmDelete(false)}
            className="text-xs text-chocolate-400 hover:text-chocolate-600 underline"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setConfirmDelete(true)}
          className="text-xs text-red-400 hover:text-red-600 font-medium underline"
        >
          Delete
        </button>
      )}
    </div>
  );
}

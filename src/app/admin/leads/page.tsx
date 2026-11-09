// src/app/admin/leads/page.tsx
import { createClient } from "@/lib/supabase/server";
import LeadActions from "./LeadsAction";

type Lead = {
  id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string | null;
  business: string | null;
  project_type: string | null;
  budget: string | null;
  message: string | null;
  status: "new" | "contacted" | "closed";
};

const STATUS_STYLES = {
  new: "bg-amber-100 text-amber-700",
  contacted: "bg-blue-100 text-blue-700",
  closed: "bg-forest-100 text-forest-700",
};

export default async function AdminLeadsPage() {
  const supabase = await createClient();
  const { data: leads } = await supabase
    .from("client_leads")
    .select("*")
    .order("created_at", { ascending: false });

  const counts = {
    new: leads?.filter((l) => l.status === "new").length ?? 0,
    contacted: leads?.filter((l) => l.status === "contacted").length ?? 0,
    closed: leads?.filter((l) => l.status === "closed").length ?? 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700">Client Leads</h2>
        <p className="text-sm text-chocolate-500 mt-1">
          Enquiries from the portfolio page contact form
        </p>
      </div>

      {/* Counts */}
      <div className="grid grid-cols-3 gap-4">
        {(["new", "contacted", "closed"] as const).map((s) => (
          <div
            key={s}
            className="bg-white rounded-xl border border-beige-200 px-5 py-4"
          >
            <p className="text-2xl font-bold text-chocolate-700">{counts[s]}</p>
            <p className="text-xs text-chocolate-500 capitalize mt-0.5">{s}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-beige-200 overflow-hidden">
        {!leads || leads.length === 0 ? (
          <p className="text-center text-chocolate-400 py-16 text-sm">
            No leads yet
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-beige-50 border-b border-beige-200">
                <tr>
                  {[
                    "Date",
                    "Name",
                    "Email",
                    "Business",
                    "Project",
                    "Budget",
                    "Status",
                    "",
                  ].map((h) => (
                    <th
                      key={h}
                      className="text-left px-5 py-3 text-xs font-semibold text-chocolate-500 uppercase tracking-wide whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-100">
                {(leads as Lead[]).map((lead) => (
                  <LeadRow key={lead.id} lead={lead} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Lead Row (client component for status update) ──────────────────────────────

// Split into a separate file: src/app/admin/leads/LeadRow.tsx
// Inlined here for simplicity — move it if the file gets large.

function LeadRow({ lead }: { lead: Lead }) {
  const date = new Date(lead.created_at).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <tr className="hover:bg-beige-50 transition group">
      <td className="px-5 py-4 text-chocolate-500 whitespace-nowrap">{date}</td>
      <td className="px-5 py-4 font-medium text-chocolate-700 whitespace-nowrap">
        {lead.name}
      </td>
      <td className="px-5 py-4 text-chocolate-600">
        <a href={`mailto:${lead.email}`} className="hover:underline">
          {lead.email}
        </a>
      </td>
      <td className="px-5 py-4 text-chocolate-500">{lead.business ?? "—"}</td>
      <td className="px-5 py-4 text-chocolate-500 whitespace-nowrap">
        {lead.project_type ?? "—"}
      </td>
      <td className="px-5 py-4 text-chocolate-500 whitespace-nowrap">
        {lead.budget ?? "—"}
      </td>
      <td className="px-5 py-4">
        <span
          className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[lead.status]}`}
        >
          {lead.status}
        </span>
      </td>
      <td className="px-5 py-4">
        <LeadActions
          id={lead.id}
          initialStatus={lead.status as "new" | "contacted" | "closed"}
          phone={lead.phone}
        />
      </td>
    </tr>
  );
}

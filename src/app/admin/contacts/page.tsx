import { createClient } from '@/lib/supabase/server'

export default async function AdminContactsPage() {
  const supabase = await createClient()
  const { data: contacts } = await supabase
    .from('contact_submissions')
    .select('*')
    .order('submitted_at', { ascending: false })

  const COURSE_LABELS: Record<string, string> = {
    web: 'Web Development',
    programming: 'Programming - Intro to AI',
    cyber: 'Cybersecurity',
    workshop: 'Workshop',
    resources: 'Learning Resources',
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700 mb-1">Contact Submissions</h2>
        <p className="text-sm text-chocolate-500">All enquiries submitted via the landing page contact form.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-beige-300 overflow-hidden">
        {!contacts || contacts.length === 0 ? (
          <div className="px-6 py-16 text-center text-chocolate-500 text-sm">No submissions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-beige-100 text-left">
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Name</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Email</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Phone</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Course</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {contacts.map((c: any) => (
                  <tr key={c.id} className="hover:bg-beige-100 transition">
                    <td className="px-6 py-4 font-medium text-chocolate-700">{c.name}</td>
                    <td className="px-6 py-4 text-chocolate-600">
                      <a href={`mailto:${c.email}`} className="hover:text-forest-600 transition">{c.email}</a>
                    </td>
                    <td className="px-6 py-4 text-chocolate-600">{c.phone || '—'}</td>
                    <td className="px-6 py-4">
                      <span className="bg-forest-100 text-forest-700 text-xs px-2 py-1 rounded-full font-medium">
                        {COURSE_LABELS[c.course] ?? c.course}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-chocolate-500">
                      {new Date(c.submitted_at).toLocaleDateString('en-GB', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-chocolate-400">
        Total: {contacts?.length ?? 0} submissions
      </p>
    </div>
  )
}
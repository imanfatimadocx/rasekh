import { createClient } from '@/lib/supabase/server'
import SendNotificationForm from '@/components/SendNotificationForm'

async function getStats() {
  const supabase = await createClient()
  const [students, batches, contacts, reviews] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact' }).eq('role', 'student'),
    supabase.from('batches').select('id', { count: 'exact' }).eq('is_active', true),
    supabase.from('contact_submissions').select('id', { count: 'exact' }),
    supabase.from('reviews').select('id', { count: 'exact' }).eq('approved', false),
  ])
  return {
    students: students.count ?? 0,
    batches: batches.count ?? 0,
    contacts: contacts.count ?? 0,
    pendingReviews: reviews.count ?? 0,
  }
}

async function getRecentContacts() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('contact_submissions')
    .select('*')
    .order('submitted_at', { ascending: false })
    .limit(5)
  return data ?? []
}

export default async function AdminPage() {
  const [stats, recentContacts] = await Promise.all([getStats(), getRecentContacts()])

  const statCards = [
    { label: 'Total Students', value: stats.students, color: 'bg-forest-100 text-forest-700',
      icon: <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg> },
    { label: 'Active Batches', value: stats.batches, color: 'bg-beige-300 text-chocolate-600',
      icon: <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg> },
    { label: 'Contact Enquiries', value: stats.contacts, color: 'bg-blue-100 text-blue-700',
      icon: <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg> },
    { label: 'Pending Reviews', value: stats.pendingReviews, color: 'bg-yellow-100 text-yellow-700',
      icon: <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg> },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700 mb-1">Dashboard Overview</h2>
        <p className="text-sm text-chocolate-500">Welcome back. Here&apos;s what&apos;s happening at Rasekh.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map(card => (
          <div key={card.label} className="bg-white rounded-2xl p-6 shadow-sm border border-beige-300">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${card.color}`}>
              {card.icon}
            </div>
            <p className="text-3xl font-bold text-chocolate-700">{card.value}</p>
            <p className="text-sm text-chocolate-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Broadcast an announcement to all students */}
      <SendNotificationForm defaultType="announcement" />

      {/* Recent Contact Submissions */}
      <div className="bg-white rounded-2xl shadow-sm border border-beige-300 overflow-hidden">
        <div className="px-6 py-5 border-b border-beige-200 flex items-center justify-between">
          <h3 className="font-semibold text-chocolate-700">Recent Contact Submissions</h3>
          <a href="/admin/contacts" className="text-sm text-forest-600 hover:underline font-medium">View all</a>
        </div>
        {recentContacts.length === 0 ? (
          <div className="px-6 py-10 text-center text-chocolate-500 text-sm">No submissions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-beige-100 text-left">
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Name</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Email</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Course</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {recentContacts.map((c: any) => (
                  <tr key={c.id} className="hover:bg-beige-100 transition">
                    <td className="px-6 py-4 font-medium text-chocolate-700">{c.name}</td>
                    <td className="px-6 py-4 text-chocolate-600">{c.email}</td>
                    <td className="px-6 py-4">
                      <span className="bg-forest-100 text-forest-700 text-xs px-2 py-1 rounded-full font-medium">{c.course}</span>
                    </td>
                    <td className="px-6 py-4 text-chocolate-500">
                      {new Date(c.submitted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
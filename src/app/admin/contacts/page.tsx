'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Contact = {
  id: string
  name: string
  email: string
  phone: string | null
  course: string
  message: string | null
  submitted_at: string
}

const COURSE_LABELS: Record<string, string> = {
  web: 'Web Development',
  'Web Development': 'Web Development',
  programming: 'Programming - Intro to AI',
  'Programming - Intro to AI': 'Programming - Intro to AI',
  cyber: 'Cybersecurity',
  'Cyber Security': 'Cyber Security',
  workshop: 'Workshop',
  'Free Workshop': 'Free Workshop',
  resources: 'Learning Resources',
  'Advanced Web Technologies': 'Advanced Web Technologies',
  'Cyber Range': 'Cyber Range',
  'Web Development Services': 'Web Dev Services',
}

export default function AdminContactsPage() {
  const supabase = createClient()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const hasFetched = useRef(false)

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true
    const run = async () => {
      const { data } = await supabase
        .from('contact_submissions')
        .select('*')
        .order('submitted_at', { ascending: false })
      setContacts((data ?? []) as Contact[])
      setLoading(false)
    }
    run()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function deleteContact(id: string) {
    if (!confirm('Delete this submission? This cannot be undone.')) return
    setDeletingId(id)
    await supabase.from('contact_submissions').delete().eq('id', id)
    setContacts(prev => prev.filter(c => c.id !== id))
    setDeletingId(null)
    if (expandedId === id) setExpandedId(null)
  }

  if (loading) return <div className="py-16 text-center text-chocolate-500 text-sm">Loading...</div>

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700 mb-1">Contact Submissions</h2>
        <p className="text-sm text-chocolate-500">All enquiries submitted via the landing page contact form.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-beige-300 overflow-hidden">
        {contacts.length === 0 ? (
          <div className="px-6 py-16 text-center text-chocolate-500 text-sm">No submissions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-beige-100 text-left border-b border-beige-200">
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Name</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Email</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Phone</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Course</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Date</th>
                  <th className="px-6 py-3 font-semibold text-chocolate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-100">
                {contacts.map(c => (
                  <Fragment key={c.id}>
                    <tr className={`hover:bg-beige-50 transition ${expandedId === c.id ? 'bg-beige-50' : ''}`}>
                      <td className="px-6 py-4 font-medium text-chocolate-700 whitespace-nowrap">{c.name}</td>
                      <td className="px-6 py-4 text-chocolate-600 whitespace-nowrap">
                        <a href={`mailto:${c.email}`} className="hover:text-forest-600 transition">{c.email}</a>
                      </td>
                      <td className="px-6 py-4 text-chocolate-600 whitespace-nowrap">
                        {c.phone
                          ? <a href={`https://wa.me/${c.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="hover:text-forest-600 transition">{c.phone}</a>
                          : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="bg-forest-100 text-forest-700 text-xs px-2 py-1 rounded-full font-medium">
                          {COURSE_LABELS[c.course] ?? c.course}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-chocolate-500 whitespace-nowrap text-xs">
                        {new Date(c.submitted_at).toLocaleDateString('en-GB', {
                          day: 'numeric', month: 'short', year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {c.message && (
                            <button
                              onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}
                              className="text-xs text-forest-600 hover:underline font-medium">
                              {expandedId === c.id ? 'Hide' : 'Message'}
                            </button>
                          )}
                          <button
                            onClick={() => deleteContact(c.id)}
                            disabled={deletingId === c.id}
                            className="text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-50">
                            {deletingId === c.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded message row */}
                    {expandedId === c.id && c.message && (
                      <tr>
                        <td colSpan={6} className="px-6 py-3 bg-beige-50 border-t border-beige-200">
                          <p className="text-xs font-semibold text-chocolate-500 mb-1">Message</p>
                          <p className="text-sm text-chocolate-700 whitespace-pre-wrap">{c.message}</p>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-chocolate-400">Total: {contacts.length} submission{contacts.length !== 1 ? 's' : ''}</p>
    </div>
  )
}
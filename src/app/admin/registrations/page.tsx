'use client'
import { Fragment, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Registration = {
  id: string
  form_type: string
  name: string
  whatsapp: string
  email: string
  can_afford: 'yes' | 'no' | null
  age_group: string | null
  receipt_url: string | null
  id_proof_url: string | null
  affordable_amount: string | null
  free_slot_reason: string | null
  course_interest?: string
  heard_from?: string
  queries?: string
  is_waitlist: boolean
  created_at: string
}

const TABS = [
  { key: 'workshop', label: 'Workshop' },
  { key: 'web_dev', label: 'Web Dev' },
  { key: 'programming', label: 'Programming' },
  { key: 'cyber', label: 'Cyber Security' },
  { key: 'adv_web', label: 'Adv. Web Tech' },
  { key: 'cyber_range', label: 'Cyber Range' },
  { key: 'ml', label: 'ML' },
  { key: 'waitlist', label: 'Waitlist' },
]

const COURSE_LABELS: Record<string, string> = {
  workshop: 'Workshop',
  web_dev: 'Web Dev',
  programming: 'Programming',
  cyber: 'Cyber Security',
  adv_web: 'Adv. Web Tech',
  cyber_range: 'Cyber Range',
  ml: 'Machine Learning',
}

type ColKey = 'name' | 'whatsapp' | 'email' | 'status' | 'age_group' | 'date'

function ColHeader({ col, label, copiedCol, onCopy }: {
  col: ColKey; label: string; copiedCol: ColKey | null; onCopy: (col: ColKey) => void
}) {
  return (
    <th className="px-5 py-3 text-left whitespace-nowrap">
      <button onClick={() => onCopy(col)} title={`Copy all ${label} values`} className="flex items-center gap-1.5 group">
        <span className="font-semibold text-chocolate-600 group-hover:text-forest-600 transition text-sm">{label}</span>
        <span className={`text-xs transition ${copiedCol === col ? 'text-forest-600' : 'text-chocolate-300 group-hover:text-forest-400'}`}>
          {copiedCol === col ? '✓ copied' : '⎘'}
        </span>
      </button>
    </th>
  )
}

export default function RegistrationsPage() {
  const supabase = createClient()
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('workshop')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [copiedCol, setCopiedCol] = useState<ColKey | null>(null)
  const hasFetched = useRef(false)

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true
    const run = async () => {
      const { data } = await supabase
        .from('registrations')
        .select('*')
        .order('created_at', { ascending: false })
      setRegistrations((data ?? []) as Registration[])
      setLoading(false)
    }
    run()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function deleteRegistration(id: string) {
    if (!confirm('Delete this registration? This cannot be undone.')) return
    setDeletingId(id)
    await supabase.from('registrations').delete().eq('id', id)
    setRegistrations(prev => prev.filter(r => r.id !== id))
    setDeletingId(null)
    if (expandedId === id) setExpandedId(null)
  }

  // For waitlist tab: show all waitlist entries (any course)
  // For course tabs: show paid + free slot for that course (no separate free_slot tab)
  const filtered = (() => {
    if (activeTab === 'waitlist') return registrations.filter(r => r.is_waitlist)
    return registrations.filter(r => r.form_type === activeTab && !r.is_waitlist)
  })()

  const countFor = (key: string) => {
    if (key === 'waitlist') return registrations.filter(r => r.is_waitlist).length
    return registrations.filter(r => r.form_type === key && !r.is_waitlist).length
  }

  function copyColumn(col: ColKey) {
    const values = filtered.map(reg => {
      switch (col) {
        case 'name': return reg.name
        case 'whatsapp': return reg.whatsapp
        case 'email': return reg.email
        case 'status': return reg.can_afford === 'yes' ? 'Paid' : reg.can_afford === 'no' ? 'Free Slot' : '-'
        case 'age_group': return reg.age_group === 'under_16' ? '16 or under' : reg.age_group === 'above_16' ? 'Above 16' : '-'
        case 'date': return new Date(reg.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        default: return ''
      }
    }).join('\n')
    navigator.clipboard.writeText(values)
    setCopiedCol(col)
    setTimeout(() => setCopiedCol(null), 2000)
  }

  const showStatus = activeTab !== 'waitlist' && activeTab !== 'workshop'
  const showAgeGroup = activeTab === 'web_dev' || activeTab === 'programming' || activeTab === 'cyber'
  const showCourse = activeTab === 'waitlist'

  if (loading) return <div className="py-16 text-center text-chocolate-500 text-sm">Loading...</div>

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700">Registrations</h2>
        <p className="text-sm text-chocolate-500 mt-1">
          {registrations.length} total · Click any column header to copy all values in that column
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 flex-wrap border-b border-beige-300 pb-0">
        {TABS.map(tab => {
          const count = countFor(tab.key)
          return (
            <button key={tab.key} onClick={() => { setActiveTab(tab.key); setExpandedId(null) }}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition whitespace-nowrap ${
                activeTab === tab.key
                  ? 'border-forest-600 text-forest-700'
                  : 'border-transparent text-chocolate-500 hover:text-chocolate-700'
              }`}>
              {tab.label}
              <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                activeTab === tab.key ? 'bg-forest-100 text-forest-700' : 'bg-beige-200 text-chocolate-500'
              }`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige-300 py-16 text-center text-chocolate-500 text-sm">
          No registrations in this category yet.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-beige-100 border-b border-beige-200">
                  <ColHeader col="name" label="Name" copiedCol={copiedCol} onCopy={copyColumn} />
                  <ColHeader col="whatsapp" label="WhatsApp" copiedCol={copiedCol} onCopy={copyColumn} />
                  <ColHeader col="email" label="Email" copiedCol={copiedCol} onCopy={copyColumn} />
                  {showCourse && (
                    <th className="px-5 py-3 text-left font-semibold text-chocolate-600 whitespace-nowrap text-sm">Course</th>
                  )}
                  {showStatus && <ColHeader col="status" label="Status" copiedCol={copiedCol} onCopy={copyColumn} />}
                  {showAgeGroup && <ColHeader col="age_group" label="Age Group" copiedCol={copiedCol} onCopy={copyColumn} />}
                  <ColHeader col="date" label="Date" copiedCol={copiedCol} onCopy={copyColumn} />
                  <th className="px-5 py-3 text-left font-semibold text-chocolate-600 whitespace-nowrap text-sm">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-100">
                {filtered.map(reg => (
                  <Fragment key={reg.id}>
                    <tr className={`hover:bg-beige-50 transition ${expandedId === reg.id ? 'bg-beige-50' : ''}`}>
                      <td className="px-5 py-3 font-medium text-chocolate-700 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-forest-100 text-forest-700 flex items-center justify-center text-xs font-bold shrink-0">
                            {reg.name[0]?.toUpperCase()}
                          </div>
                          {reg.name}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-chocolate-600 whitespace-nowrap">
                        <a href={`https://wa.me/${reg.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                          className="text-forest-600 hover:underline">{reg.whatsapp}</a>
                      </td>
                      <td className="px-5 py-3 text-chocolate-600 whitespace-nowrap">
                        <a href={`mailto:${reg.email}`} className="hover:underline">{reg.email}</a>
                      </td>

                      {/* Waitlist: show which course */}
                      {showCourse && (
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className="text-xs font-semibold px-2 py-1 rounded-full bg-beige-200 text-chocolate-600">
                            {COURSE_LABELS[reg.form_type] ?? reg.form_type}
                          </span>
                        </td>
                      )}

                      {/* Course tabs: show paid/free slot tag */}
                      {showStatus && (
                        <td className="px-5 py-3 whitespace-nowrap">
                          {reg.can_afford === 'yes' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full bg-forest-100 text-forest-700">✓ Paid</span>
                          ) : reg.can_afford === 'no' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">🎓 Free Slot</span>
                          ) : (
                            <span className="text-xs text-chocolate-400">-</span>
                          )}
                        </td>
                      )}

                      {showAgeGroup && (
                        <td className="px-5 py-3 whitespace-nowrap">
                          {reg.age_group === 'under_16' ? (
                            <span className="text-xs font-medium text-chocolate-600">16 or under</span>
                          ) : reg.age_group === 'above_16' ? (
                            <span className="text-xs font-medium text-chocolate-600">Above 16</span>
                          ) : (
                            <span className="text-xs text-chocolate-400">-</span>
                          )}
                        </td>
                      )}

                      <td className="px-5 py-3 text-chocolate-500 whitespace-nowrap text-xs">
                        {new Date(reg.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <button onClick={() => setExpandedId(expandedId === reg.id ? null : reg.id)}
                            className="text-xs text-forest-600 hover:underline font-medium">
                            {expandedId === reg.id ? 'Hide' : 'Details'}
                          </button>
                          <button onClick={() => deleteRegistration(reg.id)} disabled={deletingId === reg.id}
                            className="text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-50">
                            {deletingId === reg.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {expandedId === reg.id && (
                      <tr>
                        <td colSpan={8} className="px-5 py-4 bg-beige-50 border-t border-beige-200">
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            {reg.course_interest && (
                              <div>
                                <p className="text-xs font-semibold text-chocolate-500 mb-0.5">Course Interest</p>
                                <p className="text-chocolate-700">{reg.course_interest}</p>
                              </div>
                            )}
                            {reg.heard_from && (
                              <div>
                                <p className="text-xs font-semibold text-chocolate-500 mb-0.5">Heard From</p>
                                <p className="text-chocolate-700">{reg.heard_from}</p>
                              </div>
                            )}
                            {reg.queries && (
                              <div className="col-span-2 md:col-span-3">
                                <p className="text-xs font-semibold text-chocolate-500 mb-0.5">Queries</p>
                                <p className="text-chocolate-700">{reg.queries}</p>
                              </div>
                            )}
                            {reg.receipt_url && (
                              <div>
                                <p className="text-xs font-semibold text-chocolate-500 mb-1">Payment Receipt</p>
                                <a href={reg.receipt_url} target="_blank" rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs bg-forest-600 text-white px-3 py-1.5 rounded-lg hover:bg-forest-700 transition">
                                  📄 View Receipt
                                </a>
                              </div>
                            )}
                            {reg.id_proof_url && (
                              <div>
                                <p className="text-xs font-semibold text-chocolate-500 mb-1">B-Form / Smart Card</p>
                                <a href={reg.id_proof_url} target="_blank" rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs bg-chocolate-600 text-white px-3 py-1.5 rounded-lg hover:bg-chocolate-700 transition">
                                  🪪 View ID Proof
                                </a>
                              </div>
                            )}
                            {reg.can_afford === 'no' && (
                              <div className="col-span-2 md:col-span-3 bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
                                <p className="text-xs font-semibold text-amber-800">Free Slot Application</p>
                                {reg.affordable_amount && (
                                  <div>
                                    <p className="text-xs font-semibold text-chocolate-500">Can pay</p>
                                    <p className="text-sm text-chocolate-700">{reg.affordable_amount}</p>
                                  </div>
                                )}
                                {reg.free_slot_reason && (
                                  <div>
                                    <p className="text-xs font-semibold text-chocolate-500">Why they deserve a free slot</p>
                                    <p className="text-sm text-chocolate-700 whitespace-pre-wrap">{reg.free_slot_reason}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
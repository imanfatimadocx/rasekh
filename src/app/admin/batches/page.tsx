'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import type { Batch, Course } from '@/types'

interface BatchWithCourse extends Batch {
  course: Course
}

export default function AdminBatchesPage() {
  const [batches, setBatches] = useState<BatchWithCourse[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ course_id: '', name: '', start_date: '', end_date: '' })
  const [formStatus, setFormStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [tab, setTab] = useState<'beginner' | 'advanced'>('beginner')
  const [togglingId, setTogglingId] = useState<string | null>(null)

  async function fetchData() {
    const supabase = createClient()
    const [batchRes, courseRes] = await Promise.all([
      supabase.from('batches').select('*, course:courses(*)').order('created_at', { ascending: false }),
      supabase.from('courses').select('*').eq('is_active', true).order('level'),
    ])
    setBatches((batchRes.data ?? []) as BatchWithCourse[])
    setCourses(courseRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setFormStatus('loading')
    const supabase = createClient()
    const { error } = await supabase.from('batches').insert({
      course_id: form.course_id,
      name: form.name,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
    })
    if (error) { setFormStatus('error'); return }
    setFormStatus('idle')
    setForm({ course_id: '', name: '', start_date: '', end_date: '' })
    setShowForm(false)
    fetchData()
  }

  async function toggleActive(batch: BatchWithCourse) {
    setTogglingId(batch.id)
    const supabase = createClient()
    await supabase.from('batches').update({ is_active: !batch.is_active }).eq('id', batch.id)
    setBatches(prev => prev.map(b => b.id === batch.id ? { ...b, is_active: !b.is_active } : b))
    setTogglingId(null)
  }

  const levelBatches = batches.filter(b => b.course?.level === tab)
  const activeBatches = levelBatches.filter(b => b.is_active)
  const inactiveBatches = levelBatches.filter(b => !b.is_active)

  function BatchCard({ batch }: { batch: BatchWithCourse }) {
    return (
      <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm hover:shadow-md hover:border-forest-300 transition relative">
        <div className="flex items-start justify-between mb-3">
          <Link href={`/admin/batches/${batch.id}`} className="flex-1 min-w-0">
            <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full mb-2 ${
              batch.course?.level === 'beginner' ? 'bg-forest-100 text-forest-700' : 'bg-chocolate-400 text-white'
            }`}>
              {batch.course?.level}
            </span>
            <h3 className="font-bold text-chocolate-700">{batch.name}</h3>
            <p className="text-sm text-chocolate-500 mt-0.5">{batch.course?.title}</p>
          </Link>
          {/* Toggle button */}
          <button
            onClick={(e) => { e.preventDefault(); toggleActive(batch) }}
            disabled={togglingId === batch.id}
            title={batch.is_active ? 'Mark as Inactive' : 'Mark as Active'}
            className={`ml-3 shrink-0 w-10 h-6 rounded-full transition-colors relative disabled:opacity-50 ${
              batch.is_active ? 'bg-forest-500' : 'bg-beige-400'
            }`}>
            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
              batch.is_active ? 'translate-x-5' : 'translate-x-1'
            }`} />
          </button>
        </div>
        {(batch.start_date || batch.end_date) && (
          <p className="text-xs text-chocolate-400 mb-3">
            {batch.start_date ? new Date(batch.start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '-'}
            {' → '}
            {batch.end_date ? new Date(batch.end_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Ongoing'}
          </p>
        )}
        <Link href={`/admin/batches/${batch.id}`} className="text-xs text-forest-600 font-medium hover:underline">
          View batch →
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-chocolate-700 mb-1">Batches</h2>
          <p className="text-sm text-chocolate-500">Manage course batches and student enrollments.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="bg-forest-600 hover:bg-forest-700 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition flex items-center gap-2">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Batch
        </button>
      </div>

      {/* Create batch form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm">
          <h3 className="font-semibold text-chocolate-700 mb-5">Create New Batch</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">Course</label>
              <select required value={form.course_id}
                onChange={e => setForm({ ...form, course_id: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100">
                <option value="" disabled>Select course</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title} ({c.level})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">Batch Name</label>
              <input required type="text" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="e.g. Web Dev Batch 4" />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">Start Date (optional)</label>
              <input type="date" value={form.start_date}
                onChange={e => setForm({ ...form, start_date: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">End Date (optional)</label>
              <input type="date" value={form.end_date}
                onChange={e => setForm({ ...form, end_date: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100" />
            </div>
            {formStatus === 'error' && (
              <p className="sm:col-span-2 text-red-600 text-sm">Failed to create batch. Try again.</p>
            )}
            <div className="sm:col-span-2 flex gap-3">
              <button type="submit" disabled={formStatus === 'loading'}
                className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition">
                {formStatus === 'loading' ? 'Creating...' : 'Create Batch'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="bg-beige-200 hover:bg-beige-300 text-chocolate-700 font-medium px-6 py-2.5 rounded-lg text-sm transition">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Level tabs */}
      <div className="flex gap-2">
        {(['beginner', 'advanced'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition capitalize ${
              tab === t ? 'bg-forest-600 text-white' : 'bg-white text-chocolate-600 border border-beige-300 hover:bg-beige-100'
            }`}>
            {t} Courses
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center text-chocolate-500 text-sm">Loading batches...</div>
      ) : levelBatches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige-300 py-16 text-center text-chocolate-500 text-sm">
          No {tab} batches yet.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Active batches */}
          {activeBatches.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="w-2 h-2 bg-forest-500 rounded-full" />
                <h3 className="font-semibold text-chocolate-700 text-sm uppercase tracking-wider">Active ({activeBatches.length})</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeBatches.map(batch => <BatchCard key={batch.id} batch={batch} />)}
              </div>
            </div>
          )}

          {/* Inactive batches */}
          {inactiveBatches.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="w-2 h-2 bg-beige-400 rounded-full" />
                <h3 className="font-semibold text-chocolate-500 text-sm uppercase tracking-wider">Inactive ({inactiveBatches.length})</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 opacity-75">
                {inactiveBatches.map(batch => <BatchCard key={batch.id} batch={batch} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
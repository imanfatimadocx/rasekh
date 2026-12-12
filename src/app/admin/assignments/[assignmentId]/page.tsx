'use client'

import { useEffect, useRef, useState } from 'react'
import { safeHttpUrl } from '@/lib/utils'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Assignment, AssignmentSubmission, Profile } from '@/types'

interface SubmissionWithStudent extends AssignmentSubmission {
  student: Profile
}

export default function AssignmentSubmissionsPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>()
  const supabase = createClient()

  const [assignment, setAssignment] = useState<Assignment | null>(null)
  const [submissions, setSubmissions] = useState<SubmissionWithStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [grading, setGrading] = useState<Record<string, { grade: string; feedback: string }>>({})
  const [saving, setSaving] = useState<string | null>(null)
  const hasFetched = useRef(false)

  const loadData = async () => {
    const [aRes, sRes] = await Promise.all([
      supabase.from('assignments').select('*').eq('id', assignmentId).single(),
      supabase.from('assignment_submissions')
        .select('*, student:profiles(*)')
        .eq('assignment_id', assignmentId)
        .order('submitted_at', { ascending: false }),
    ])
    setAssignment(aRes.data)
    const subs = (sRes.data ?? []) as SubmissionWithStudent[]
    setSubmissions(subs)
    const initialGrading: Record<string, { grade: string; feedback: string }> = {}
    subs.forEach(s => {
      initialGrading[s.id] = { grade: s.grade?.toString() ?? '', feedback: s.feedback ?? '' }
    })
    setGrading(initialGrading)
    setLoading(false)
  }

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true
    loadData()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function saveGrade(submission: SubmissionWithStudent) {
    const totalMarks = assignment?.total_marks ?? 100
    setSaving(submission.id)
    const g = grading[submission.id]
    const grade = parseInt(g.grade)
    if (isNaN(grade) || grade < 0 || grade > totalMarks) {
      alert(`Grade must be between 0 and ${totalMarks}`)
      setSaving(null)
      return
    }

    await supabase.from('assignment_submissions')
      .update({ grade, feedback: g.feedback || null })
      .eq('id', submission.id)

    await fetch('/api/recalculate-performance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: submission.student_id, assignmentId }),
    })

    setSaving(null)
    loadData()
  }

  if (loading) return <div className="py-16 text-center text-chocolate-500 text-sm">Loading...</div>
  if (!assignment) return <div className="py-16 text-center text-red-500 text-sm">Assignment not found.</div>

  const totalMarks = assignment.total_marks ?? 100
  const graded = submissions.filter(s => s.grade !== null && s.grade !== undefined)
  const avgGrade = graded.length
    ? Math.round(graded.reduce((sum, s) => sum + (s.grade ?? 0), 0) / graded.length)
    : null

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700 mb-1">{assignment.title}</h2>
        <p className="text-xs text-chocolate-400 mt-1">Total marks: {totalMarks}</p>
        {assignment.instructions && (
          <p className="text-sm text-chocolate-500 bg-beige-100 rounded-lg px-4 py-3 mt-2">{assignment.instructions}</p>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Submissions', value: submissions.length },
          { label: 'Graded', value: graded.length },
          { label: 'Avg Grade', value: avgGrade !== null ? `${avgGrade}/${totalMarks}` : '-' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-beige-300 p-4 text-center">
            <p className="text-2xl font-bold text-chocolate-700">{s.value}</p>
            <p className="text-xs text-chocolate-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {submissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige-300 py-16 text-center text-chocolate-500 text-sm">
          No submissions yet.
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-chocolate-500">{submissions.length} submission{submissions.length !== 1 ? 's' : ''}</p>
          {submissions.map(sub => (
            <div key={sub.id} className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="font-semibold text-chocolate-700">{sub.student?.full_name}</p>
                  <p className="text-xs text-chocolate-500">
                    {sub.student?.email} · Submitted {new Date(sub.submitted_at).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
                {sub.grade != null ? (
                  <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                    (sub.grade / totalMarks) >= 0.8 ? 'bg-forest-100 text-forest-700'
                    : (sub.grade / totalMarks) >= 0.5 ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700'
                  }`}>
                    {sub.grade}/{totalMarks}
                  </span>
                ) : (
                  <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full font-medium">Ungraded</span>
                )}
              </div>

              {sub.content && (
                <div className="bg-beige-100 rounded-lg p-4 mb-4">
                  <p className="text-xs font-semibold text-chocolate-600 mb-2">Submission</p>
                  <p className="text-sm text-chocolate-700 whitespace-pre-wrap">{sub.content}</p>
                  {/^https?:\/\//.test(sub.content.trim()) && (
                    <a href={safeHttpUrl(sub.content) ?? undefined} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-forest-600 hover:underline mt-1 block">
                      Open link →
                    </a>
                  )}
                </div>
              )}
              {sub.file_url && (
                <a href={safeHttpUrl(sub.file_url) ?? undefined} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-forest-600 hover:underline mb-4 font-medium">
                  View submitted file
                </a>
              )}

              <div className="border-t border-beige-200 pt-4 space-y-3">
                <p className="text-sm font-semibold text-chocolate-700">Grade this submission</p>
                <div className="flex gap-3 items-start">
                  <div className="w-32">
                    <label className="block text-xs text-chocolate-500 mb-1">Score /{totalMarks}</label>
                    <input type="number" min="0" max={totalMarks}
                      value={grading[sub.id]?.grade ?? ''}
                      onChange={e => setGrading(prev => ({ ...prev, [sub.id]: { ...prev[sub.id], grade: e.target.value } }))}
                      className="w-full px-3 py-2 rounded-lg border border-beige-400 outline-none text-sm bg-beige-100 focus:ring-2 focus:ring-forest-500" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-chocolate-500 mb-1">Feedback (optional)</label>
                    <textarea rows={2} value={grading[sub.id]?.feedback ?? ''}
                      onChange={e => setGrading(prev => ({ ...prev, [sub.id]: { ...prev[sub.id], feedback: e.target.value } }))}
                      className="w-full px-3 py-2 rounded-lg border border-beige-400 outline-none text-sm bg-beige-100 resize-none focus:ring-2 focus:ring-forest-500"
                      placeholder="Great work! Could improve on..." />
                  </div>
                </div>
                <button
                  onClick={() => saveGrade(sub)}
                  disabled={saving === sub.id}
                  className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white text-sm font-medium px-5 py-2 rounded-lg transition">
                  {saving === sub.id ? 'Saving...' : sub.grade != null ? 'Update Grade' : 'Save Grade'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
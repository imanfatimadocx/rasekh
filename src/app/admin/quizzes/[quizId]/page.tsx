'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import type { Quiz, QuizSubmission, QuizQuestion, Profile } from '@/types'

interface SubmissionWithStudent extends QuizSubmission {
  student: Profile
}

export default function QuizSubmissionsPage() {
  const { quizId } = useParams<{ quizId: string }>()
  const supabase = createClient()

  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [submissions, setSubmissions] = useState<SubmissionWithStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const hasFetched = useRef(false)

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true

    const run = async () => {
      const [qRes, sRes] = await Promise.all([
        supabase.from('quizzes').select('*').eq('id', quizId).single(),
        supabase
          .from('quiz_submissions')
          .select('*, student:profiles(*)')
          .eq('quiz_id', quizId)
          .order('submitted_at', { ascending: false }),
      ])
      setQuiz(qRes.data)
      setSubmissions((sRes.data ?? []) as SubmissionWithStudent[])
      setLoading(false)
    }

    run()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) return <div className="py-16 text-center text-chocolate-500 text-sm">Loading...</div>
  if (!quiz) return <div className="py-16 text-center text-red-500 text-sm">Quiz not found.</div>

  const questions: QuizQuestion[] = quiz.questions ?? []
  const totalMarks = quiz.total_marks ?? 100
  const avgScore = submissions.length
    ? Math.round(submissions.reduce((sum, s) => sum + (s.score ?? 0), 0) / submissions.length)
    : null
  const passed = submissions.filter(s => (s.score ?? 0) >= totalMarks * 0.5).length

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <Link href="/admin/batches" className="text-sm text-forest-600 hover:underline">← Back</Link>
        <h2 className="text-2xl font-bold text-chocolate-700 mt-1">{quiz.title}</h2>
        <p className="text-sm text-chocolate-500">{questions.length} questions · {totalMarks} total marks</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Submissions', value: submissions.length },
          { label: `Passed (≥${totalMarks * 0.5})`, value: passed },
          { label: 'Avg Score', value: avgScore !== null ? `${avgScore}/${totalMarks}` : '-' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-beige-300 p-4 text-center">
            <p className="text-2xl font-bold text-chocolate-700">{s.value}</p>
            <p className="text-xs text-chocolate-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Per-question difficulty */}
      {submissions.length > 0 && (
        <div className="bg-white rounded-2xl border border-beige-300 p-5 shadow-sm space-y-3">
          <p className="text-sm font-semibold text-chocolate-700">Question Difficulty</p>
          {questions.map((q, qi) => {
            const correct = submissions.filter(s => {
              const answers = s.answers as number[]
              return answers?.[qi] === q.answer
            }).length
            const pct = submissions.length ? Math.round((correct / submissions.length) * 100) : 0
            return (
              <div key={qi} className="space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-chocolate-600 flex-1 mr-4 truncate">Q{qi + 1}. {q.q}</p>
                  <span className={`text-xs font-semibold flex-shrink-0 ${
                    pct >= 70 ? 'text-forest-600' : pct >= 40 ? 'text-amber-600' : 'text-red-500'
                  }`}>{correct}/{submissions.length} correct ({pct}%)</span>
                </div>
                <div className="w-full bg-beige-200 rounded-full h-1.5">
                  <div className={`h-1.5 rounded-full transition-all ${
                    pct >= 70 ? 'bg-forest-500' : pct >= 40 ? 'bg-amber-400' : 'bg-red-400'
                  }`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Submissions list */}
      {submissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige-300 py-16 text-center text-chocolate-500 text-sm">
          No submissions yet.
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-chocolate-500 uppercase tracking-wide">All Submissions</p>
          {submissions.map(sub => {
            const answers = sub.answers as number[]
            const correctCount = questions.filter((q, i) => answers?.[i] === q.answer).length
            const scorePct = Math.round((sub.score / totalMarks) * 100)
            return (
              <div key={sub.id} className="bg-white rounded-xl border border-beige-300 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-forest-100 text-forest-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                      {sub.student?.full_name?.[0] ?? '?'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-chocolate-700">{sub.student?.full_name}</p>
                      <p className="text-xs text-chocolate-400">
                        {new Date(sub.submitted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {' · '}{correctCount}/{questions.length} correct
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                      scorePct >= 80 ? 'bg-forest-100 text-forest-700'
                      : scorePct >= 50 ? 'bg-amber-100 text-amber-700'
                      : 'bg-red-100 text-red-600'
                    }`}>
                      {sub.score}/{totalMarks}
                    </span>
                    <button
                      onClick={() => setExpandedId(expandedId === sub.id ? null : sub.id)}
                      className="text-xs text-forest-600 hover:underline font-medium">
                      {expandedId === sub.id ? 'Hide' : 'Details'}
                    </button>
                  </div>
                </div>

                {expandedId === sub.id && (
                  <div className="border-t border-beige-200 px-5 py-4 bg-beige-50 space-y-3">
                    <p className="text-xs font-semibold text-chocolate-600">Answer Breakdown</p>
                    {questions.map((q, qi) => {
                      const studentAns = answers?.[qi]
                      const isCorrect = studentAns === q.answer
                      const marksPerQ = Math.round(totalMarks / questions.length)
                      return (
                        <div key={qi} className={`rounded-lg p-3 border text-xs space-y-1 ${
                          isCorrect ? 'bg-forest-50 border-forest-200' : 'bg-red-50 border-red-200'
                        }`}>
                          <div className="flex items-start gap-2">
                            <span className={`flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center font-bold text-white mt-0.5 ${
                              isCorrect ? 'bg-forest-500' : 'bg-red-400'
                            }`}>
                              {isCorrect ? '✓' : '✕'}
                            </span>
                            <div className="flex-1 flex items-start justify-between gap-2">
                              <p className="font-medium text-chocolate-700">{qi + 1}. {q.q}</p>
                              <span className={`flex-shrink-0 font-semibold ${isCorrect ? 'text-forest-600' : 'text-red-500'}`}>
                                {isCorrect ? marksPerQ : 0}/{marksPerQ} marks
                              </span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-1 mt-1 pl-6">
                            {q.options.map((opt, oi) => (
                              <span key={oi} className={`px-2 py-1 rounded ${
                                oi === q.answer
                                  ? 'bg-forest-100 text-forest-700 font-semibold'
                                  : oi === studentAns && !isCorrect
                                    ? 'bg-red-100 text-red-700'
                                    : 'text-chocolate-500'
                              }`}>
                                {String.fromCharCode(65 + oi)}. {opt}
                                {oi === q.answer && ' ✓'}
                                {oi === studentAns && !isCorrect && ' ✕'}
                              </span>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
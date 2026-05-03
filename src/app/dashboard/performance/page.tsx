'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import type { Performance, Enrollment, Batch, Course, QuizSubmission, AssignmentSubmission } from '@/types'

interface QuizSubWithTitle extends QuizSubmission {
  quiz: { title: string; lecture: { title: string } }
}
interface AssignSubWithTitle extends AssignmentSubmission {
  assignment: { title: string; lecture: { title: string } }
}

export default function PerformancePage() {
  const [performance, setPerformance] = useState<Performance | null>(null)
  const [enrollment, setEnrollment] = useState<(Enrollment & { batch: Batch & { course: Course } }) | null>(null)
  const [quizSubs, setQuizSubs] = useState<QuizSubWithTitle[]>([])
  const [assignSubs, setAssignSubs] = useState<AssignSubWithTitle[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAll() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: enrollData } = await supabase
        .from('enrollments')
        .select('*, batch:batches(*, course:courses(*))')
        .eq('student_id', user.id)
        .order('enrolled_at', { ascending: false })
        .limit(1)
        .single()

      if (!enrollData) { setLoading(false); return }
      setEnrollment(enrollData as any)

      const { data: perfData } = await supabase
        .from('performance')
        .select('*')
        .eq('enrollment_id', enrollData.id)
        .single()
      setPerformance(perfData)

      // Quiz submissions with titles
      const { data: qSubs } = await supabase
        .from('quiz_submissions')
        .select('*, quiz:quizzes(title, lecture:lectures(title))')
        .eq('student_id', user.id)
        .order('submitted_at', { ascending: false })
      setQuizSubs((qSubs ?? []) as QuizSubWithTitle[])

      // Assignment submissions with titles (graded only)
      const { data: aSubs } = await supabase
        .from('assignment_submissions')
        .select('*, assignment:assignments(title, lecture:lectures(title))')
        .eq('student_id', user.id)
        .not('grade', 'is', null)
        .order('submitted_at', { ascending: false })
      setAssignSubs((aSubs ?? []) as AssignSubWithTitle[])

      setLoading(false)
    }
    fetchAll()
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="w-10 h-10 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
    </div>
  )

  if (!enrollment) return (
    <div className="py-16 text-center text-chocolate-500 text-sm">No enrollment found.</div>
  )

  const percent = performance?.overall_percent ?? 0
  const certUnlocked = performance?.certificate_unlocked ?? false

  // Circle progress
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const strokeDash = circumference - (percent / 100) * circumference

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700 mb-1">Your Performance</h2>
        <p className="text-sm text-chocolate-500">{enrollment.batch.course.title} · {enrollment.batch.name}</p>
      </div>

      {/* Overall score ring */}
      <div className="bg-white rounded-2xl border border-beige-300 p-8 shadow-sm flex flex-col md:flex-row items-center gap-8">
        {/* Circular progress */}
        <div className="flex-shrink-0">
          <svg width="140" height="140" viewBox="0 0 140 140">
            <circle cx="70" cy="70" r={radius} fill="none" stroke="#e8ebdf" strokeWidth="12" />
            <circle cx="70" cy="70" r={radius} fill="none"
              stroke={percent >= 80 ? '#5a8c2b' : percent >= 50 ? '#f59e0b' : '#ef4444'}
              strokeWidth="12"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDash}
              strokeLinecap="round"
              transform="rotate(-90 70 70)"
              style={{ transition: 'stroke-dashoffset 1s ease' }} />
            <text x="70" y="70" textAnchor="middle" dominantBaseline="central"
              className="font-bold" style={{ fontSize: '22px', fill: '#33332a', fontWeight: 700 }}>
              {percent}%
            </text>
          </svg>
        </div>
        <div className="flex-1 text-center md:text-left">
          <h3 className="text-xl font-bold text-chocolate-700 mb-2">Overall Score</h3>
          <p className="text-chocolate-500 text-sm mb-4">
            {percent < 100
              ? `You need ${100 - percent}% more to complete the course and unlock your certificate.`
              : 'You have completed the course! 🎉'}
          </p>
          <div className="w-full bg-beige-200 rounded-full h-3 mb-2">
            <div className="h-3 rounded-full transition-all duration-700"
              style={{
                width: `${percent}%`,
                backgroundColor: percent >= 80 ? '#5a8c2b' : percent >= 50 ? '#f59e0b' : '#ef4444'
              }} />
          </div>
          <div className="flex justify-between text-xs text-chocolate-400">
            <span>0%</span>
            <span>100% — Certificate</span>
          </div>
        </div>
      </div>

      {/* Certificate */}
      {certUnlocked ? (
        <div className="bg-gradient-to-r from-forest-800 to-forest-700 rounded-2xl p-8 text-white text-center">
          <div className="text-4xl mb-3">🏆</div>
          <h3 className="text-xl font-bold mb-2">Certificate of Completion</h3>
          <p className="text-beige-300 text-sm mb-6">
            This certifies that you have successfully completed {enrollment.batch.course.title}.
          </p>
          <button
            onClick={() => window.print()}
            className="bg-beige-400 hover:bg-beige-300 text-chocolate-700 font-semibold px-8 py-3 rounded-xl transition">
            Download Certificate
          </button>
        </div>
      ) : (
        <div className="bg-beige-200 border border-beige-300 rounded-2xl p-6 text-center">
          <div className="text-3xl mb-2">🔒</div>
          <p className="font-semibold text-chocolate-700">Certificate Locked</p>
          <p className="text-sm text-chocolate-500 mt-1">Complete all quizzes and assignments to unlock your certificate.</p>
        </div>
      )}

      {/* Quiz scores */}
      {quizSubs.length > 0 && (
        <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-beige-200">
            <h3 className="font-semibold text-chocolate-700">Quiz Results</h3>
          </div>
          <div className="divide-y divide-beige-100">
            {quizSubs.map(sub => (
              <div key={sub.id} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-chocolate-700">{sub.quiz?.title}</p>
                  <p className="text-xs text-chocolate-400">{sub.quiz?.lecture?.title}</p>
                </div>
                <span className={`text-sm font-bold px-3 py-1 rounded-full ${sub.score >= 80 ? 'bg-forest-100 text-forest-700' : sub.score >= 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                  {sub.score}/100
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assignment grades */}
      {assignSubs.length > 0 && (
        <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-beige-200">
            <h3 className="font-semibold text-chocolate-700">Assignment Grades</h3>
          </div>
          <div className="divide-y divide-beige-100">
            {assignSubs.map(sub => (
              <div key={sub.id} className="px-6 py-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-medium text-chocolate-700">{sub.assignment?.title}</p>
                    <p className="text-xs text-chocolate-400">{sub.assignment?.lecture?.title}</p>
                  </div>
                  <span className={`text-sm font-bold px-3 py-1 rounded-full ${(sub.grade ?? 0) >= 80 ? 'bg-forest-100 text-forest-700' : (sub.grade ?? 0) >= 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                    {sub.grade}/100
                  </span>
                </div>
                {sub.feedback && (
                  <div className="bg-forest-50 border border-forest-100 rounded-lg px-3 py-2">
                    <p className="text-xs text-forest-700"><span className="font-semibold">Feedback:</span> {sub.feedback}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {quizSubs.length === 0 && assignSubs.length === 0 && (
        <div className="bg-white rounded-2xl border border-beige-300 py-12 text-center text-chocolate-500 text-sm">
          No quiz or assignment results yet. Complete your lectures to see your scores here.
          <div className="mt-4">
            <Link href="/dashboard" className="text-forest-600 hover:underline font-medium text-sm">Go to Course →</Link>
          </div>
        </div>
      )}
    </div>
  )
}
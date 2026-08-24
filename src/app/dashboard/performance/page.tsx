'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { generateCertificate, downloadPdf } from '@/lib/generate-certificate'
import type { Performance, Enrollment, Batch, Course, QuizSubmission, AssignmentSubmission } from '@/types'

interface QuizSubWithTitle extends QuizSubmission {
  quiz: { title: string; total_marks: number | null; lecture: { title: string } }
}
interface AssignSubWithTitle extends AssignmentSubmission {
  assignment: { title: string; total_marks: number | null; lecture: { title: string } }
}

function scoreLabel(score: number, total: number | null | undefined): string {
  return total ? `${score}/${total}` : `${score}`
}
function scoreRatio(score: number, total: number | null | undefined): number {
  return total ? score / total : 1
}

export default function PerformancePage() {
  const [performance, setPerformance] = useState<Performance | null>(null)
  const [enrollment, setEnrollment] = useState<(Enrollment & { batch: Batch & { course: Course } }) | null>(null)
  const [quizSubs, setQuizSubs] = useState<QuizSubWithTitle[]>([])
  const [assignSubs, setAssignSubs] = useState<AssignSubWithTitle[]>([])
  const [studentName, setStudentName] = useState('')
  const [loading, setLoading] = useState(true)
  const [certLoading, setCertLoading] = useState(false)

  // Unlock checks
  const [totalLectures, setTotalLectures] = useState(0)
  const [totalQuizzes, setTotalQuizzes] = useState(0)
  const [totalAssignments, setTotalAssignments] = useState(0)

  useEffect(() => {
    async function fetchAll() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Get student name
      const { data: profile } = await supabase
        .from('profiles').select('full_name').eq('id', user.id).single()
      setStudentName(profile?.full_name ?? '')

      const { data: enrollData } = await supabase
        .from('enrollments')
        .select('*, batch:batches(*, course:courses(*))')
        .eq('student_id', user.id)
        .order('enrolled_at', { ascending: false })
        .limit(1)
        .single()

      if (!enrollData) { setLoading(false); return }
      setEnrollment(enrollData as Enrollment & { batch: Batch & { course: Course } })

      const { data: perfData } = await supabase
        .from('performance')
        .select('*')
        .eq('enrollment_id', enrollData.id)
        .single()
      setPerformance(perfData)

      // Get lecture/quiz/assignment counts for unlock check
      const { data: lectures } = await supabase
        .from('lectures')
        .select('id')
        .eq('batch_id', enrollData.batch_id)
      const lectureIds = (lectures ?? []).map(l => l.id)
      setTotalLectures(lectureIds.length)

      const [{ data: quizzes }, { data: assignments }] = await Promise.all([
        supabase.from('quizzes').select('id').in('lecture_id', lectureIds),
        supabase.from('assignments').select('id').in('lecture_id', lectureIds),
      ])
      setTotalQuizzes((quizzes ?? []).length)
      setTotalAssignments((assignments ?? []).length)

      // Quiz submissions with titles + total_marks
      const { data: qSubs } = await supabase
        .from('quiz_submissions')
        .select('*, quiz:quizzes(title, total_marks, lecture:lectures(title))')
        .eq('student_id', user.id)
        .order('submitted_at', { ascending: false })
      setQuizSubs((qSubs ?? []) as QuizSubWithTitle[])

      // Assignment submissions with titles + total_marks (graded only)
      const { data: aSubs } = await supabase
        .from('assignment_submissions')
        .select('*, assignment:assignments(title, total_marks, lecture:lectures(title))')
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

  // Unlock conditions:
  // 1. Batch has at least 8 lectures
  // 2. Student submitted all quizzes
  // 3. Student submitted all assignments (graded)
  const hasEnoughLectures = totalLectures >= 8
  const submittedAllQuizzes = totalQuizzes > 0 && quizSubs.length >= totalQuizzes
  const submittedAllAssignments = totalAssignments > 0 && assignSubs.length >= totalAssignments
  const conditionsMet = hasEnoughLectures && submittedAllQuizzes && submittedAllAssignments

  const radius = 54
  const circumference = 2 * Math.PI * radius
  const strokeDash = circumference - (percent / 100) * circumference

  async function handleDownload() {
    if (!studentName || !enrollment) return
    setCertLoading(true)
    const bytes = await generateCertificate(studentName, enrollment.batch.course.title)
    if (bytes) {
      const safeName = studentName.replace(/[^a-zA-Z0-9 _-]/g, '_')
      downloadPdf(bytes, `Certificate_${safeName}.pdf`)
    }
    setCertLoading(false)
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700 mb-1">Your Performance</h2>
        <p className="text-sm text-chocolate-500">{enrollment.batch.course.title} · {enrollment.batch.name}</p>
      </div>

      {/* Overall score ring */}
      <div className="bg-white rounded-2xl border border-beige-300 p-8 shadow-sm flex flex-col md:flex-row items-center gap-8">
        <div className="shrink-0">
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
              style={{ fontSize: '22px', fill: '#33332a', fontWeight: 700 }}>
              {percent}%
            </text>
          </svg>
        </div>
        <div className="flex-1 text-center md:text-left">
          <h3 className="text-xl font-bold text-chocolate-700 mb-2">Overall Score</h3>
          <p className="text-chocolate-500 text-sm mb-4">
            {conditionsMet
              ? certUnlocked
                ? 'You have completed the course! '
                : 'All conditions met - certificate being unlocked.'
              : `Complete all quizzes and assignments to unlock your certificate.`}
          </p>
          <div className="w-full bg-beige-200 rounded-full h-3 mb-2">
            <div className="h-3 rounded-full transition-all duration-700"
              style={{
                width: `${percent}%`,
                backgroundColor: percent >= 80 ? '#5a8c2b' : percent >= 50 ? '#f59e0b' : '#ef4444'
              }} />
          </div>

          {/* Unlock checklist */}
          <div className="mt-4 space-y-1.5">
            <ChecklistItem done={hasEnoughLectures} label={`At least 8 lectures in the batch (${totalLectures} total)`} />
            <ChecklistItem done={submittedAllQuizzes} label={`All quizzes submitted (${quizSubs.length}/${totalQuizzes})`} />
            <ChecklistItem done={submittedAllAssignments} label={`All assignments graded (${assignSubs.length}/${totalAssignments})`} />
          </div>
        </div>
      </div>

      {/* Certificate section */}
      {conditionsMet ? (
        <div className="bg-linear-to-r from-forest-800 to-forest-700 rounded-2xl p-8 text-white text-center">
          <div className="text-4xl mb-3"></div>
          <h3 className="text-xl font-bold mb-2">Certificate of Completion</h3>
          <p className="text-beige-300 text-sm mb-6">
            This certifies that you have successfully completed {enrollment.batch.course.title}.
          </p>
          <button
            onClick={handleDownload}
            disabled={certLoading}
            className="bg-beige-400 hover:bg-beige-300 disabled:opacity-60 text-chocolate-700 font-semibold px-8 py-3 rounded-xl transition">
            {certLoading ? 'Generating...' : '⬇ Download Certificate'}
          </button>
        </div>
      ) : (
        <div className="bg-beige-200 border border-beige-300 rounded-2xl p-6 text-center">
          <div className="text-3xl mb-2"></div>
          <p className="font-semibold text-chocolate-700">Certificate Locked</p>
          <p className="text-sm text-chocolate-500 mt-1">
            Complete all quizzes and assignments to unlock your certificate.
          </p>
        </div>
      )}

      {/* Quiz scores */}
      {quizSubs.length > 0 && (
        <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-beige-200">
            <h3 className="font-semibold text-chocolate-700">Quiz Results</h3>
          </div>
          <div className="divide-y divide-beige-100">
            {quizSubs.map(sub => {
              const total = sub.quiz?.total_marks ?? null
              const ratio = scoreRatio(sub.score, total)
              return (
                <div key={sub.id} className="px-6 py-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-chocolate-700">{sub.quiz?.title}</p>
                    <p className="text-xs text-chocolate-400">{sub.quiz?.lecture?.title}</p>
                  </div>
                  <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                    ratio >= 0.8 ? 'bg-forest-100 text-forest-700'
                    : ratio >= 0.5 ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700'
                  }`}>
                    {scoreLabel(sub.score, total)}
                  </span>
                </div>
              )
            })}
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
            {assignSubs.map(sub => {
              const total = sub.assignment?.total_marks ?? null
              const grade = sub.grade ?? 0
              const ratio = scoreRatio(grade, total)
              return (
                <div key={sub.id} className="px-6 py-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="text-sm font-medium text-chocolate-700">{sub.assignment?.title}</p>
                      <p className="text-xs text-chocolate-400">{sub.assignment?.lecture?.title}</p>
                    </div>
                    <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                      ratio >= 0.8 ? 'bg-forest-100 text-forest-700'
                      : ratio >= 0.5 ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-red-100 text-red-700'
                    }`}>
                      {scoreLabel(grade, total)}
                    </span>
                  </div>
                  {sub.feedback && (
                    <div className="bg-forest-50 border border-forest-100 rounded-lg px-3 py-2">
                      <p className="text-xs text-forest-700"><span className="font-semibold">Feedback:</span> {sub.feedback}</p>
                    </div>
                  )}
                </div>
              )
            })}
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

function ChecklistItem({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-white text-xs shrink-0 ${done ? 'bg-forest-600' : 'bg-beige-300'}`}>
        {done ? '✓' : ''}
      </span>
      <span className={done ? 'text-forest-700 font-medium' : 'text-chocolate-400'}>{label}</span>
    </div>
  )
}
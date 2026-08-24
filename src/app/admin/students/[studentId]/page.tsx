'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import type { Profile, Enrollment, Batch, Course, Performance, QuizSubmission, AssignmentSubmission } from '@/types'

interface EnrollmentFull extends Enrollment {
  batch: Batch & { course: Course }
  performance: Performance[]
}
interface QuizSubFull extends QuizSubmission {
  quiz: { title: string; total_marks: number | null; lecture: { title: string; batch_id: string } }
}
interface AssignSubFull extends AssignmentSubmission {
  assignment: { title: string; total_marks: number | null; lecture: { title: string; batch_id: string } }
}

function scoreLabel(score: number, total: number | null | undefined): string {
  return total ? `${score}/${total}` : `${score}`
}

function scoreRatio(score: number, total: number | null | undefined): number {
  return total ? score / total : 1
}

export default function StudentDetailPage() {
  const { studentId } = useParams<{ studentId: string }>()
  const supabase = createClient()

  const [student, setStudent] = useState<Profile | null>(null)
  const [enrollments, setEnrollments] = useState<EnrollmentFull[]>([])
  const [quizSubs, setQuizSubs] = useState<QuizSubFull[]>([])
  const [assignSubs, setAssignSubs] = useState<AssignSubFull[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAll() {
      const [profileRes, enrollRes, quizRes, assignRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', studentId).single(),
        supabase.from('enrollments')
          .select('*, batch:batches(*, course:courses(*)), performance(*)')
          .eq('student_id', studentId)
          .order('enrolled_at', { ascending: false }),
        supabase.from('quiz_submissions')
          .select('*, quiz:quizzes(title, total_marks, lecture:lectures(title, batch_id))')
          .eq('student_id', studentId)
          .order('submitted_at', { ascending: false }),
        supabase.from('assignment_submissions')
          .select('*, assignment:assignments(title, total_marks, lecture:lectures(title, batch_id))')
          .eq('student_id', studentId)
          .order('submitted_at', { ascending: false }),
      ])
      setStudent(profileRes.data)
      setEnrollments((enrollRes.data ?? []) as EnrollmentFull[])
      setQuizSubs((quizRes.data ?? []) as QuizSubFull[])
      setAssignSubs((assignRes.data ?? []) as AssignSubFull[])
      setLoading(false)
    }
    fetchAll()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId])

  if (loading) return <div className="py-16 text-center text-chocolate-500 text-sm">Loading student...</div>
  if (!student) return <div className="py-16 text-center text-red-500 text-sm">Student not found.</div>

  const initials = student.full_name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="space-y-8 max-w-5xl">
      <Link href="/admin/students" className="text-sm text-forest-600 hover:underline">← All Students</Link>

      {/* Student header */}
      <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm flex items-center gap-5">
        <div className="w-16 h-16 bg-forest-600 rounded-2xl flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-xl">{initials}</span>
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-chocolate-700">{student.full_name}</h2>
          <p className="text-sm text-chocolate-500">{student.email}</p>
          {student.phone && <p className="text-sm text-chocolate-400">{student.phone}</p>}
        </div>
        <div className="text-right text-sm text-chocolate-400">
          <p>Joined {new Date(student.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
          <p className="mt-1">{enrollments.length} enrollment{enrollments.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Enrollments & performance */}
      <div>
        <h3 className="text-lg font-bold text-chocolate-700 mb-4">Enrollments & Progress</h3>
        {enrollments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-beige-300 py-10 text-center text-chocolate-500 text-sm">
            Not enrolled in any course yet.
          </div>
        ) : (
          <div className="space-y-4">
            {enrollments.map(enrollment => {
              const perf = Array.isArray(enrollment.performance)
                ? enrollment.performance[0]
                : enrollment.performance
              const percent = perf?.overall_percent ?? 0
              const certUnlocked = perf?.certificate_unlocked ?? false
              return (
                <div key={enrollment.id} className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm">
                  <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
                    <div>
                      <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full mb-1 ${
                        enrollment.batch.course.level === 'beginner'
                          ? 'bg-forest-100 text-forest-700'
                          : 'bg-chocolate-400 text-white'
                      }`}>
                        {enrollment.batch.course.level}
                      </span>
                      <h4 className="font-bold text-chocolate-700">{enrollment.batch.course.title}</h4>
                      <p className="text-sm text-chocolate-500">{enrollment.batch.name}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {certUnlocked && (
                        <span className="bg-yellow-100 text-yellow-700 text-xs font-semibold px-3 py-1 rounded-full">
                           Certified
                        </span>
                      )}
                      <Link
                        href={`/admin/students/${studentId}/progress?enrollment=${enrollment.id}`}
                        className="bg-forest-600 hover:bg-forest-700 text-white text-xs font-medium px-4 py-2 rounded-lg transition">
                        Full Progress
                      </Link>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-chocolate-500 mb-1">
                      <span>Overall Score</span>
                      <span className="font-bold">{percent}%</span>
                    </div>
                    <div className="w-full bg-beige-200 rounded-full h-2.5">
                      <div className="h-2.5 rounded-full transition-all"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: percent >= 80 ? '#5a8c2b' : percent >= 50 ? '#f59e0b' : '#ef4444'
                        }} />
                    </div>
                    <p className="text-xs text-chocolate-400 mt-1">
                      Enrolled {new Date(enrollment.enrolled_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Quiz results */}
      {quizSubs.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-chocolate-700 mb-4">Quiz Results</h3>
          <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-beige-100">
                  <th className="px-6 py-3 text-left font-semibold text-chocolate-600">Quiz</th>
                  <th className="px-6 py-3 text-left font-semibold text-chocolate-600">Lecture</th>
                  <th className="px-6 py-3 text-left font-semibold text-chocolate-600">Score</th>
                  <th className="px-6 py-3 text-left font-semibold text-chocolate-600">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {quizSubs.map(sub => {
                  const total = sub.quiz?.total_marks ?? null
                  const ratio = scoreRatio(sub.score, total)
                  return (
                    <tr key={sub.id} className="hover:bg-beige-50">
                      <td className="px-6 py-4 font-medium text-chocolate-700">{sub.quiz?.title}</td>
                      <td className="px-6 py-4 text-chocolate-500">{sub.quiz?.lecture?.title}</td>
                      <td className="px-6 py-4">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                          ratio >= 0.8 ? 'bg-forest-100 text-forest-700'
                          : ratio >= 0.5 ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                        }`}>
                          {scoreLabel(sub.score, total)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-chocolate-400 text-xs">
                        {new Date(sub.submitted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assignment submissions */}
      {assignSubs.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-chocolate-700 mb-4">Assignment Submissions</h3>
          <div className="space-y-3">
            {assignSubs.map(sub => {
              const total = sub.assignment?.total_marks ?? null
              const grade = sub.grade ?? 0
              const ratio = scoreRatio(grade, total)
              return (
                <div key={sub.id} className="bg-white rounded-xl border border-beige-300 p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-chocolate-700">{sub.assignment?.title}</p>
                      <p className="text-xs text-chocolate-400 mt-0.5">{sub.assignment?.lecture?.title}</p>
                      {sub.content && (
                        <p className="text-sm text-chocolate-600 mt-2 line-clamp-2">{sub.content}</p>
                      )}
                      {sub.feedback && (
                        <p className="text-xs text-forest-600 mt-1">Feedback: {sub.feedback}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      {sub.grade !== null && sub.grade !== undefined ? (
                        <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                          ratio >= 0.8 ? 'bg-forest-100 text-forest-700'
                          : ratio >= 0.5 ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                        }`}>
                          {scoreLabel(grade, total)}
                        </span>
                      ) : (
                        <span className="text-xs text-chocolate-400 bg-beige-200 px-3 py-1 rounded-full">Not graded</span>
                      )}
                      <p className="text-xs text-chocolate-400 mt-1">
                        {new Date(sub.submitted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </p>
                      <Link
                        href={`/admin/assignments/${sub.assignment_id}`}
                        className="text-xs text-forest-600 hover:underline mt-1 block">
                        Grade →
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
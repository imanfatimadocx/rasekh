'use client'
import { useEffect, useState } from 'react'
import { safeHttpUrl } from '@/lib/utils'
import { useParams, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface LectureProgress {
  id: string
  title: string
  order_index: number
  recording_url: string | null
  pdf_url: string | null
  quiz: { id: string; title: string; total_marks: number | null } | null
  assignment: { id: string; title: string; total_marks: number | null } | null
  quizSubmission: { score: number; submitted_at: string } | null
  assignmentSubmission: { grade: number | null; feedback: string | null; submitted_at: string; content: string | null } | null
}

function scoreLabel(score: number, total: number | null | undefined): string {
  return total ? `${score}/${total}` : `${score}`
}

function scoreRatio(score: number, total: number | null | undefined): number {
  return total ? score / total : 1
}

export default function StudentProgressPage() {
  const { studentId } = useParams<{ studentId: string }>()
  const searchParams = useSearchParams()
  const enrollmentId = searchParams.get('enrollment')
  const supabase = createClient()

  const [studentName, setStudentName] = useState('')
  const [courseName, setCourseName] = useState('')
  const [batchName, setBatchName] = useState('')
  const [percent, setPercent] = useState(0)
  const [certUnlocked, setCertUnlocked] = useState(false)
  const [lectures, setLectures] = useState<LectureProgress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAll() {
      if (!enrollmentId) { setLoading(false); return }

      const { data: enrollment } = await supabase
        .from('enrollments')
        .select('*, batch:batches(*, course:courses(*)), performance(*)')
        .eq('id', enrollmentId)
        .single()

      if (!enrollment) { setLoading(false); return }

      const { data: profile } = await supabase
        .from('profiles').select('full_name').eq('id', studentId).single()

      setStudentName(profile?.full_name ?? '')
      setCourseName(enrollment.batch.course.title)
      setBatchName(enrollment.batch.name)

      const perf = Array.isArray(enrollment.performance)
        ? enrollment.performance[0]
        : enrollment.performance
      setPercent(perf?.overall_percent ?? 0)
      setCertUnlocked(perf?.certificate_unlocked ?? false)

      // Get all lectures with quiz/assignment including total_marks
      const { data: lectureData } = await supabase
        .from('lectures')
        .select('*, quizzes(id, title, total_marks), assignments(id, title, total_marks)')
        .eq('batch_id', enrollment.batch_id)
        .order('order_index')

      const lectureProgress: LectureProgress[] = await Promise.all(
        (lectureData ?? []).map(async (l: {
          id: string; title: string; order_index: number
          recording_url: string | null; pdf_url: string | null
          quizzes: { id: string; title: string; total_marks: number | null }[]
          assignments: { id: string; title: string; total_marks: number | null }[]
        }) => {
          const quiz = l.quizzes?.[0] ?? null
          const assignment = l.assignments?.[0] ?? null
          let quizSubmission = null
          let assignmentSubmission = null

          if (quiz) {
            const { data } = await supabase
              .from('quiz_submissions')
              .select('score, submitted_at')
              .eq('quiz_id', quiz.id)
              .eq('student_id', studentId)
              .maybeSingle()
            quizSubmission = data
          }

          if (assignment) {
            const { data } = await supabase
              .from('assignment_submissions')
              .select('grade, feedback, submitted_at, content')
              .eq('assignment_id', assignment.id)
              .eq('student_id', studentId)
              .maybeSingle()
            assignmentSubmission = data
          }

          return {
            id: l.id,
            title: l.title,
            order_index: l.order_index,
            recording_url: l.recording_url,
            pdf_url: l.pdf_url,
            quiz,
            assignment,
            quizSubmission,
            assignmentSubmission,
          }
        })
      )

      setLectures(lectureProgress)
      setLoading(false)
    }
    fetchAll()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrollmentId, studentId])

  if (loading) return <div className="py-16 text-center text-chocolate-500 text-sm">Loading progress...</div>
  if (!enrollmentId) return <div className="py-16 text-center text-red-500 text-sm">No enrollment specified.</div>

  const radius = 40
  const circumference = 2 * Math.PI * radius
  const strokeDash = circumference - (percent / 100) * circumference

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <Link href={`/admin/students/${studentId}`} className="text-sm text-forest-600 hover:underline">← Back to Student</Link>
        <h2 className="text-2xl font-bold text-chocolate-700 mt-2">{studentName}</h2>
        <p className="text-sm text-chocolate-500">{courseName} · {batchName}</p>
      </div>

      {/* Score summary */}
      <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm flex items-center gap-8 flex-wrap">
        <svg width="100" height="100" viewBox="0 0 100 100" className="shrink-0">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#e8ebdf" strokeWidth="10" />
          <circle cx="50" cy="50" r={radius} fill="none"
            stroke={percent >= 80 ? '#5a8c2b' : percent >= 50 ? '#f59e0b' : '#ef4444'}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDash}
            strokeLinecap="round"
            transform="rotate(-90 50 50)" />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
            style={{ fontSize: '16px', fontWeight: 700, fill: '#33332a' }}>
            {percent}%
          </text>
        </svg>
        <div>
          <p className="text-2xl font-bold text-chocolate-700">{percent}% Overall</p>
          <p className="text-sm text-chocolate-500 mt-1">
            {certUnlocked ? 'Certificate unlocked!' : `${100 - percent}% remaining for certificate`}
          </p>
          <div className="flex gap-3 mt-3 text-sm">
            <span className="bg-forest-100 text-forest-700 px-3 py-1 rounded-full text-xs font-medium">
              {lectures.filter(l => l.quizSubmission).length}/{lectures.filter(l => l.quiz).length} Quizzes
            </span>
            <span className="bg-beige-300 text-chocolate-700 px-3 py-1 rounded-full text-xs font-medium">
              {lectures.filter(l => l.assignmentSubmission).length}/{lectures.filter(l => l.assignment).length} Assignments
            </span>
          </div>
        </div>
      </div>

      {/* Per-lecture breakdown */}
      <div>
        <h3 className="text-lg font-bold text-chocolate-700 mb-4">Lecture-by-Lecture Breakdown</h3>
        <div className="space-y-4">
          {lectures.map(lecture => (
            <div key={lecture.id} className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-beige-100 border-b border-beige-200 flex items-center justify-between">
                <p className="font-semibold text-chocolate-700">
                  {lecture.order_index}. {lecture.title}
                </p>
                <div className="flex gap-2">
                  {lecture.recording_url && (
                    <a href={safeHttpUrl(lecture.recording_url) ?? undefined} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-forest-600 hover:underline"> Recording</a>
                  )}
                  {lecture.pdf_url && (
                    <a href={safeHttpUrl(lecture.pdf_url) ?? undefined} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-forest-600 hover:underline"> PDF</a>
                  )}
                </div>
              </div>

              <div className="divide-y divide-beige-100">
                {/* Quiz row */}
                {lecture.quiz && (
                  <div className="px-6 py-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-chocolate-700"> {lecture.quiz.title}</p>
                      <p className="text-xs text-chocolate-400 mt-0.5">Quiz
                        {lecture.quiz.total_marks ? ` · ${lecture.quiz.total_marks} marks` : ''}
                      </p>
                    </div>
                    {lecture.quizSubmission ? (
                      <div className="text-right">
                        <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                          scoreRatio(lecture.quizSubmission.score, lecture.quiz.total_marks) >= 0.8
                            ? 'bg-forest-100 text-forest-700'
                            : scoreRatio(lecture.quizSubmission.score, lecture.quiz.total_marks) >= 0.5
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-red-100 text-red-700'
                        }`}>
                          {scoreLabel(lecture.quizSubmission.score, lecture.quiz.total_marks)}
                        </span>
                        <p className="text-xs text-chocolate-400 mt-1">
                          {new Date(lecture.quizSubmission.submitted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs text-chocolate-400 bg-beige-200 px-3 py-1 rounded-full">Not submitted</span>
                    )}
                  </div>
                )}

                {/* Assignment row */}
                {lecture.assignment && (
                  <div className="px-6 py-4 flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-chocolate-700"> {lecture.assignment.title}</p>
                      <p className="text-xs text-chocolate-400 mt-0.5">Assignment
                        {lecture.assignment.total_marks ? ` · ${lecture.assignment.total_marks} marks` : ''}
                      </p>
                      {lecture.assignmentSubmission?.content && (
                        <p className="text-xs text-chocolate-500 mt-2 line-clamp-2 bg-beige-100 rounded px-2 py-1">
                          {lecture.assignmentSubmission.content}
                        </p>
                      )}
                      {lecture.assignmentSubmission?.feedback && (
                        <p className="text-xs text-forest-600 mt-1">
                          Feedback: {lecture.assignmentSubmission.feedback}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      {lecture.assignmentSubmission ? (
                        <>
                          {lecture.assignmentSubmission.grade !== null && lecture.assignmentSubmission.grade !== undefined ? (
                            <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                              scoreRatio(lecture.assignmentSubmission.grade, lecture.assignment.total_marks) >= 0.8
                                ? 'bg-forest-100 text-forest-700'
                                : scoreRatio(lecture.assignmentSubmission.grade, lecture.assignment.total_marks) >= 0.5
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-red-100 text-red-700'
                            }`}>
                              {scoreLabel(lecture.assignmentSubmission.grade, lecture.assignment.total_marks)}
                            </span>
                          ) : (
                            <span className="text-xs bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full">Submitted, not graded</span>
                          )}
                          <div className="mt-1">
                            <Link href={`/admin/assignments/${lecture.assignment.id}`}
                              className="text-xs text-forest-600 hover:underline">
                              {lecture.assignmentSubmission.grade !== null ? 'Update grade' : 'Grade now'} →
                            </Link>
                          </div>
                        </>
                      ) : (
                        <span className="text-xs text-chocolate-400 bg-beige-200 px-3 py-1 rounded-full">Not submitted</span>
                      )}
                    </div>
                  </div>
                )}

                {!lecture.quiz && !lecture.assignment && (
                  <div className="px-6 py-3 text-xs text-chocolate-400">No quiz or assignment for this lecture.</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
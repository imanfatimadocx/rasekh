'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { safeHttpUrl } from '@/lib/utils'
import type { Lecture, Quiz, QuizSubmission, Assignment, AssignmentSubmission } from '@/types'

function getEmbedUrl(url: string): string | null {
  try {
    const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)
    if (yt) return `https://www.youtube.com/embed/${yt[1]}`
    const gd = url.match(/drive\.google\.com\/file\/d\/([^/]+)/)
    if (gd) return `https://drive.google.com/file/d/${gd[1]}/preview`
    return null
  } catch { return null }
}

// Show "score/total" if total is set, just "score" if not
function scoreLabel(score: number, total: number | null | undefined): string {
  return total ? `${score}/${total}` : `${score}`
}

// Use total for thresholds if set, otherwise use score as 100% (always "good")
function scoreRatio(score: number, total: number | null | undefined): number {
  return total ? score / total : 1
}

export default function LecturePage() {
  const { lectureId } = useParams<{ lectureId: string }>()
  const supabase = createClient()

  const [userId, setUserId] = useState<string | null>(null)
  const [batchId, setBatchId] = useState<string | null>(null)
  const [lecture, setLecture] = useState<Lecture | null>(null)
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [quizSub, setQuizSub] = useState<QuizSubmission | null>(null)
  const [assignment, setAssignment] = useState<Assignment | null>(null)
  const [assignSub, setAssignSub] = useState<AssignmentSubmission | null>(null)
  const [loading, setLoading] = useState(true)

  // Quiz state
  const [answers, setAnswers] = useState<number[]>([])
  const [quizSubmitting, setQuizSubmitting] = useState(false)
  const [quizResult, setQuizResult] = useState<number | null>(null)

  // Assignment state
  const [assignContent, setAssignContent] = useState('')
  const [assignSubmitting, setAssignSubmitting] = useState(false)
  const [assignDone, setAssignDone] = useState(false)

  useEffect(() => {
    async function fetchAll() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)

      const [lRes, qRes, aRes, eRes] = await Promise.all([
        supabase.from('lectures').select('*').eq('id', lectureId).single(),
        supabase.from('quizzes').select('*').eq('lecture_id', lectureId).maybeSingle(),
        supabase.from('assignments').select('*').eq('lecture_id', lectureId).maybeSingle(),
        supabase.from('enrollments').select('id, batch_id').eq('student_id', user.id).limit(1).single(),
      ])

      setLecture(lRes.data)
      setBatchId(eRes.data?.batch_id ?? null)

      if (qRes.data) {
        setQuiz(qRes.data)
        setAnswers(new Array(qRes.data.questions.length).fill(-1))
        const { data: sub } = await supabase.from('quiz_submissions')
          .select('*').eq('quiz_id', qRes.data.id).eq('student_id', user.id).maybeSingle()
        setQuizSub(sub)
      }

      if (aRes.data) {
        setAssignment(aRes.data)
        const { data: sub } = await supabase.from('assignment_submissions')
          .select('*').eq('assignment_id', aRes.data.id).eq('student_id', user.id).maybeSingle()
        setAssignSub(sub)
        if (sub?.content) setAssignContent(sub.content)
      }

      setLoading(false)
    }
    fetchAll()
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lectureId])

  // Progress and certificate status are computed on the server.
  async function refreshPerformance(forBatchId: string) {
    try {
      await fetch('/api/recalculate-performance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId: forBatchId }),
      })
    } catch (err) {
      console.error('performance refresh failed', err)
    }
  }

  async function submitQuiz() {
    if (!quiz || !userId || !batchId) return
    if (answers.includes(-1)) { alert('Please answer all questions before submitting.'); return }
    setQuizSubmitting(true)

    // const totalMarks = quiz.total_marks ?? quiz.questions.length
    const correct = answers.filter((a, i) => a === quiz.questions[i].answer).length
    const score = quiz.total_marks
      ? Math.round((correct / quiz.questions.length) * quiz.total_marks)
      : correct

    const { error } = await supabase.from('quiz_submissions').upsert({
      quiz_id: quiz.id,
      student_id: userId,
      answers,
      score,
    }, { onConflict: 'quiz_id,student_id' })

    if (error) {
      console.error('quiz submit error:', error)
      alert('Something went wrong. Please try again.')
      setQuizSubmitting(false)
      return
    }

if (batchId) await refreshPerformance(batchId)

    setQuizResult(score)
    setQuizSubmitting(false)

    const { data } = await supabase.from('quiz_submissions')
      .select('*').eq('quiz_id', quiz.id).eq('student_id', userId).single()
    setQuizSub(data)
  }

  async function submitAssignment() {
    if (!assignment || !userId) return
    if (!assignContent.trim()) { alert('Please write your submission before submitting.'); return }
    setAssignSubmitting(true)

    const { error } = await supabase.from('assignment_submissions').upsert({
      assignment_id: assignment.id,
      student_id: userId,
      content: assignContent,
    }, { onConflict: 'assignment_id,student_id' })

    if (error) {
      console.error('assignment submit error:', error)
      alert('Something went wrong. Please try again.')
      setAssignSubmitting(false)
      return
    }

    const { data } = await supabase.from('assignment_submissions')
      .select('*').eq('assignment_id', assignment.id).eq('student_id', userId).single()
    setAssignSub(data)
    if (batchId) await refreshPerformance(batchId)
    setAssignDone(true)
    setAssignSubmitting(false)
  }

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="w-10 h-10 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
    </div>
  )
  if (!lecture) return <div className="py-16 text-center text-red-500 text-sm">Lecture not found.</div>

  const embedUrl = lecture.recording_url ? getEmbedUrl(lecture.recording_url) : null

  return (
    <div className="space-y-8 max-w-4xl">
      <Link href="/dashboard" className="text-sm text-forest-600 hover:underline">← Back to Course</Link>

      <div>
        <h2 className="text-2xl font-bold text-chocolate-700">{lecture.title}</h2>
      </div>

      {/* Recording */}
      {lecture.recording_url && (
        <div className="bg-white rounded-2xl border border-beige-300 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-beige-200">
            <h3 className="font-semibold text-chocolate-700">Lecture Recording</h3>
          </div>
          {embedUrl ? (
            <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
              <iframe
                src={embedUrl}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : safeHttpUrl(lecture.recording_url) ? (
            <div className="p-6">
              <a href={safeHttpUrl(lecture.recording_url)!} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-forest-600 hover:bg-forest-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition">
                Open recording
              </a>
            </div>
          ) : null}
        </div>
      )}

      {/* PDF */}
      {safeHttpUrl(lecture.pdf_url) && (
        <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm">
          <h3 className="font-semibold text-chocolate-700 mb-3">Notes & Resources</h3>
          <a href={safeHttpUrl(lecture.pdf_url)!} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-forest-600 hover:bg-forest-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition">
            Open PDF / Notes
          </a>
        </div>
      )}

      {/* Quiz */}
      {quiz && (
        <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-beige-200 flex items-center justify-between">
            <h3 className="font-semibold text-chocolate-700">{quiz.title}</h3>
            {quizSub && (
              <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                scoreRatio(quizSub.score, quiz.total_marks) >= 0.8
                  ? 'bg-forest-100 text-forest-700'
                  : scoreRatio(quizSub.score, quiz.total_marks) >= 0.5
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700'
              }`}>
                Score: {scoreLabel(quizSub.score, quiz.total_marks)}
              </span>
            )}
          </div>

          <div className="px-6 py-6 space-y-6">
            {quizSub ? (
              <div className="text-center py-4">
                <p className="font-bold text-chocolate-700 text-lg">
                  You scored {scoreLabel(quizSub.score, quiz.total_marks)}
                </p>
                <p className="text-sm text-chocolate-500 mt-1">
                  {scoreRatio(quizSub.score, quiz.total_marks) >= 0.8
                    ? 'Excellent work!'
                    : scoreRatio(quizSub.score, quiz.total_marks) >= 0.5
                      ? 'Good effort - keep practising!'
                      : 'Keep studying - you can do this!'}
                </p>
              </div>
            ) : quizResult !== null ? (
              <div className="text-center py-4">
                <p className="font-bold text-chocolate-700 text-lg">
                  You scored {scoreLabel(quizResult, quiz.total_marks)}
                </p>
                <p className="text-sm text-chocolate-500 mt-1">Submission saved successfully.</p>
              </div>
            ) : (
              <>
                {quiz.total_marks && (
                  <p className="text-xs text-chocolate-400">Total marks: {quiz.total_marks}</p>
                )}
                {quiz.questions.map((q, qi) => (
                  <div key={qi} className="space-y-3">
                    <p className="font-medium text-chocolate-700 text-sm">Q{qi + 1}. {q.q}</p>
                    <div className="space-y-2">
                      {q.options.map((opt, oi) => (
                        <label key={oi}
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition ${
                            answers[qi] === oi ? 'border-forest-500 bg-forest-50' : 'border-beige-300 hover:bg-beige-100'
                          }`}>
                          <input type="radio" name={`q-${qi}`} checked={answers[qi] === oi}
                            onChange={() => {
                              const updated = [...answers]
                              updated[qi] = oi
                              setAnswers(updated)
                            }}
                            className="accent-forest-600" />
                          <span className="text-sm text-chocolate-700">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                <button onClick={submitQuiz} disabled={quizSubmitting}
                  className="w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium py-3 rounded-xl transition">
                  {quizSubmitting ? 'Submitting...' : 'Submit Quiz'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Assignment */}
      {assignment && (
        <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-beige-200 flex items-center justify-between">
            <h3 className="font-semibold text-chocolate-700">{assignment.title}</h3>
            {assignSub?.grade != null && (
              <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                scoreRatio(assignSub.grade, assignment.total_marks) >= 0.8
                  ? 'bg-forest-100 text-forest-700'
                  : scoreRatio(assignSub.grade, assignment.total_marks) >= 0.5
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700'
              }`}>
                Grade: {scoreLabel(assignSub.grade, assignment.total_marks)}
              </span>
            )}
          </div>

          <div className="px-6 py-6 space-y-5">
            {assignment.instructions && (
              <div className="bg-beige-100 rounded-lg p-4">
                <p className="text-sm font-semibold text-chocolate-600 mb-1">Instructions</p>
                <p className="text-sm text-chocolate-700 whitespace-pre-wrap">{assignment.instructions}</p>
              </div>
            )}
            {assignment.due_date && (
              <p className="text-xs text-red-500 font-medium">
                Due: {new Date(assignment.due_date).toLocaleDateString('en-GB', {
                  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                })}
              </p>
            )}
            {assignment.total_marks && (
              <p className="text-xs text-chocolate-400">Total marks: {assignment.total_marks}</p>
            )}

            {assignSub ? (
              <div className="space-y-3">
                <div className="bg-beige-100 rounded-lg p-4">
                  <p className="text-xs font-semibold text-chocolate-600 mb-1">Your Submission</p>
                  <p className="text-sm text-chocolate-700 whitespace-pre-wrap">{assignSub.content}</p>
                </div>
                {assignSub.feedback && (
                  <div className="bg-forest-50 border border-forest-200 rounded-lg p-4">
                    <p className="text-xs font-semibold text-forest-700 mb-1">Instructor Feedback</p>
                    <p className="text-sm text-forest-800">{assignSub.feedback}</p>
                  </div>
                )}
                {assignSub.grade == null && (
                  <p className="text-xs text-chocolate-400">Submitted - awaiting grading.</p>
                )}
              </div>
            ) : assignDone ? (
              <div className="text-center py-4">
                <p className="font-bold text-forest-600">✓ Assignment submitted!</p>
                <p className="text-sm text-chocolate-500 mt-1">Your instructor will review and grade it soon.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-1">Your Answer</label>
                  <textarea rows={6} value={assignContent}
                    onChange={e => setAssignContent(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100 resize-none"
                    placeholder="Write your assignment answer here, or paste a GitHub/project link..." />
                </div>
                <button onClick={submitAssignment} disabled={assignSubmitting}
                  className="w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium py-3 rounded-xl transition">
                  {assignSubmitting ? 'Submitting...' : 'Submit Assignment'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
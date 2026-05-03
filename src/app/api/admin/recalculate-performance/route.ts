import { createClient as createServerClient } from '@/lib/supabase/server'
import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const adminSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { studentId, assignmentId, quizId, batchId: directBatchId } = await request.json()

  // Find enrollment
  let batchId = directBatchId
  if (!batchId && assignmentId) {
    const { data: assignment } = await adminSupabase
      .from('assignments').select('lecture_id').eq('id', assignmentId).single()
    if (assignment) {
      const { data: lecture } = await adminSupabase
        .from('lectures').select('batch_id').eq('id', assignment.lecture_id).single()
      if (lecture) batchId = lecture.batch_id
    }
  }
  if (!batchId && quizId) {
    const { data: quiz } = await adminSupabase
      .from('quizzes').select('lecture_id').eq('id', quizId).single()
    if (quiz) {
      const { data: lecture } = await adminSupabase
        .from('lectures').select('batch_id').eq('id', quiz.lecture_id).single()
      if (lecture) batchId = lecture.batch_id
    }
  }
  if (!batchId) return NextResponse.json({ error: 'Could not determine batch' }, { status: 400 })

  const { data: enrollment } = await adminSupabase
    .from('enrollments').select('id')
    .eq('student_id', studentId).eq('batch_id', batchId).single()
  if (!enrollment) return NextResponse.json({ error: 'Enrollment not found' }, { status: 404 })

  // Get all lectures in batch
  const { data: lectures } = await adminSupabase
    .from('lectures').select('id').eq('batch_id', batchId)
  if (!lectures?.length) return NextResponse.json({ success: true, percent: 0 })
  const lectureIds = lectures.map(l => l.id)

  // All quizzes
  const { data: quizzes } = await adminSupabase
    .from('quizzes').select('id').in('lecture_id', lectureIds)
  const quizScores: number[] = []
  if (quizzes?.length) {
    const { data: qSubs } = await adminSupabase
      .from('quiz_submissions').select('score')
      .eq('student_id', studentId).in('quiz_id', quizzes.map(q => q.id))
    qSubs?.forEach(s => quizScores.push(s.score ?? 0))
    const missing = quizzes.length - quizScores.length
    for (let i = 0; i < missing; i++) quizScores.push(0)
  }

  // All assignments
  const { data: assignments } = await adminSupabase
    .from('assignments').select('id').in('lecture_id', lectureIds)
  const assignScores: number[] = []
  if (assignments?.length) {
    const { data: aSubs } = await adminSupabase
      .from('assignment_submissions').select('grade')
      .eq('student_id', studentId)
      .in('assignment_id', assignments.map(a => a.id))
      .not('grade', 'is', null)
    aSubs?.forEach(s => assignScores.push(s.grade ?? 0))
    const missing = assignments.length - assignScores.length
    for (let i = 0; i < missing; i++) assignScores.push(0)
  }

  const all = [...quizScores, ...assignScores]
  const percent = all.length === 0 ? 0 : Math.round(all.reduce((a, b) => a + b, 0) / all.length)
  const certUnlocked = percent >= 100

  await adminSupabase.from('performance').upsert({
    enrollment_id: enrollment.id,
    overall_percent: percent,
    certificate_unlocked: certUnlocked,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'enrollment_id' })

  return NextResponse.json({ success: true, percent })
}
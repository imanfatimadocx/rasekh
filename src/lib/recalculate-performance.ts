import { SupabaseClient } from '@supabase/supabase-js'

export async function recalculatePerformance(
  supabase: SupabaseClient,
  studentId: string,
  batchId: string
) {
  // 1. Get enrollment
  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('id')
    .eq('student_id', studentId)
    .eq('batch_id', batchId)
    .single()

  if (!enrollment) return

  // 2. Get all lecture IDs in batch
  const { data: lectures } = await supabase
    .from('lectures')
    .select('id')
    .eq('batch_id', batchId)

  if (!lectures || lectures.length === 0) return
  const lectureIds = lectures.map(l => l.id)
  const totalLectures = lectureIds.length

  // 3. Get all quizzes + assignments in batch
  const [{ data: quizzes }, { data: assignments }] = await Promise.all([
    supabase.from('quizzes').select('id').in('lecture_id', lectureIds),
    supabase.from('assignments').select('id').in('lecture_id', lectureIds),
  ])

  const quizIds = (quizzes ?? []).map(q => q.id)
  const assignIds = (assignments ?? []).map(a => a.id)
  const totalQuizzes = quizIds.length
  const totalAssignments = assignIds.length

  // 4. Get student submissions
  const [{ data: quizSubs }, { data: assignSubs }] = await Promise.all([
    quizIds.length > 0
      ? supabase.from('quiz_submissions').select('quiz_id').eq('student_id', studentId).in('quiz_id', quizIds)
      : Promise.resolve({ data: [] }),
    assignIds.length > 0
      ? supabase.from('assignment_submissions').select('assignment_id', ).eq('student_id', studentId).in('assignment_id', assignIds).not('grade', 'is', null)
      : Promise.resolve({ data: [] }),
  ])

  const submittedQuizzes = (quizSubs ?? []).length
  const gradedAssignments = (assignSubs ?? []).length

  // 5. Certificate unlock conditions:
  //    - batch has at least 8 lectures
  //    - all quizzes submitted
  //    - all assignments graded
  const hasEnoughLectures = totalLectures >= 8
  const allQuizzesSubmitted = totalQuizzes > 0 && submittedQuizzes >= totalQuizzes
  const allAssignmentsGraded = totalAssignments > 0 && gradedAssignments >= totalAssignments
  const certificateUnlocked = hasEnoughLectures && allQuizzesSubmitted && allAssignmentsGraded

  // 6. Overall percent = submission progress out of total items
  //    Shows how far along the student is
  const totalItems = totalQuizzes + totalAssignments
  const completedItems = submittedQuizzes + gradedAssignments
  const overallPercent = totalItems > 0
    ? Math.round((completedItems / totalItems) * 100)
    : 0

  console.log('recalculate:', {
    totalLectures, totalQuizzes, totalAssignments,
    submittedQuizzes, gradedAssignments,
    overallPercent, certificateUnlocked,
    enrollmentId: enrollment.id,
  })

  // 7. Update performance
  const { error } = await supabase
    .from('performance')
    .update({
      overall_percent: overallPercent,
      certificate_unlocked: certificateUnlocked,
      updated_at: new Date().toISOString(),
    })
    .eq('enrollment_id', enrollment.id)

  if (error) console.error('performance update error:', error)
}
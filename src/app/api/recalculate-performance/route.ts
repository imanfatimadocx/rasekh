import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { studentId, batchId } = await req.json()

    if (!studentId || !batchId) {
      return NextResponse.json({ error: 'studentId and batchId are required' }, { status: 400 })
    }

    // 1. Get enrollment
    const { data: enrollment, error: enrollError } = await supabase
      .from('enrollments')
      .select('id')
      .eq('student_id', studentId)
      .eq('batch_id', batchId)
      .single()

    if (enrollError || !enrollment) {
      return NextResponse.json({ error: 'Enrollment not found' }, { status: 404 })
    }

    // 2. Get all lectures in the batch
    const { data: lectures } = await supabase
      .from('lectures')
      .select('id')
      .eq('batch_id', batchId)

    if (!lectures || lectures.length === 0) {
      return NextResponse.json({ updated: true, percent: 0 })
    }

    const lectureIds = lectures.map(l => l.id)

    // 3. Get all quizzes in this batch with total_marks
    const { data: quizzes } = await supabase
      .from('quizzes')
      .select('id, total_marks')
      .in('lecture_id', lectureIds)

    // 4. Get all assignments in this batch with total_marks
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id, total_marks')
      .in('lecture_id', lectureIds)

    // 5. Get student's quiz submissions
    const quizIds = (quizzes ?? []).map(q => q.id)
    const { data: quizSubs } = quizIds.length > 0
      ? await supabase
          .from('quiz_submissions')
          .select('quiz_id, score')
          .eq('student_id', studentId)
          .in('quiz_id', quizIds)
      : { data: [] }

    // 6. Get student's graded assignment submissions
    const assignIds = (assignments ?? []).map(a => a.id)
    const { data: assignSubs } = assignIds.length > 0
      ? await supabase
          .from('assignment_submissions')
          .select('assignment_id, grade')
          .eq('student_id', studentId)
          .in('assignment_id', assignIds)
          .not('grade', 'is', null)
      : { data: [] }

    // 7. Calculate total scored and total possible
    let totalScored = 0
    let totalPossible = 0

    for (const quiz of quizzes ?? []) {
      if (!quiz.total_marks) continue // skip if instructor hasn't set marks yet
      const sub = (quizSubs ?? []).find(s => s.quiz_id === quiz.id)
      totalPossible += quiz.total_marks
      if (sub) totalScored += sub.score
    }

    for (const assignment of assignments ?? []) {
      if (!assignment.total_marks) continue // skip if instructor hasn't set marks yet
      const sub = (assignSubs ?? []).find(s => s.assignment_id === assignment.id)
      if (!sub) continue // only count graded assignments
      totalPossible += assignment.total_marks
      totalScored += sub.grade ?? 0
    }

    // 8. Calculate overall percent
    const overallPercent = totalPossible > 0
      ? Math.round((totalScored / totalPossible) * 100)
      : 0

    // Certificate unlocked when student scores ≥ 50% overall
    const certificateUnlocked = overallPercent >= 50

    // 9. Upsert performance record
    const { error: perfError } = await supabase
      .from('performance')
      .update({
        overall_percent: overallPercent,
        certificate_unlocked: certificateUnlocked,
        updated_at: new Date().toISOString(),
      })
      .eq('enrollment_id', enrollment.id)

    if (perfError) {
      console.error('Performance update error:', perfError)
      return NextResponse.json({ error: 'Failed to update performance' }, { status: 500 })
    }

    console.log('DEBUG recalculate-performance:', {
      enrollmentId: enrollment.id,
      lectureIds,
      quizCount: (quizzes ?? []).length,
      assignCount: (assignments ?? []).length,
      quizSubCount: (quizSubs ?? []).length,
      assignSubCount: (assignSubs ?? []).length,
      totalScored,
      totalPossible,
      overallPercent,
      certificateUnlocked,
      perfError,
    })

    return NextResponse.json({
      updated: true,
      percent: overallPercent,
      certificate_unlocked: certificateUnlocked,
      totalScored,
      totalPossible,
      debug: {
        enrollmentId: enrollment.id,
        quizCount: (quizzes ?? []).length,
        assignCount: (assignments ?? []).length,
        quizSubCount: (quizSubs ?? []).length,
        assignSubCount: (assignSubs ?? []).length,
      }
    })
  } catch (err) {
    console.error('recalculate-performance error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
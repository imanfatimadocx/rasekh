// Recalculates a student's progress / certificate status on the server.
//
//  - A student can only recalculate THEMSELVES:   { batchId }
//  - An admin can recalculate any student:         { studentId, batchId | assignmentId | quizId }
//
// Previously this route had no authentication and the admin grading page sent
// a payload it did not understand, so grading never refreshed the result.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getAdminContext } from '@/lib/admin-auth'
import { recalculatePerformance } from '@/lib/recalculate-performance'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function uuidOrNull(v: unknown): string | null {
  return typeof v === 'string' && UUID.test(v) ? v : null
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const admin = createAdminClient()
  const isAdmin = (await getAdminContext()) !== null

  // Students are always limited to their own record.
  const studentId = isAdmin ? uuidOrNull(body.studentId) : user.id
  if (!studentId) {
    return NextResponse.json({ error: 'studentId is required' }, { status: 400 })
  }

  let batchId = uuidOrNull(body.batchId)

  if (!batchId && isAdmin) {
    const assignmentId = uuidOrNull(body.assignmentId)
    const quizId = uuidOrNull(body.quizId)
    let lectureId: string | null = null

    if (assignmentId) {
      const { data } = await admin
        .from('assignments').select('lecture_id').eq('id', assignmentId).maybeSingle()
      lectureId = data?.lecture_id ?? null
    } else if (quizId) {
      const { data } = await admin
        .from('quizzes').select('lecture_id').eq('id', quizId).maybeSingle()
      lectureId = data?.lecture_id ?? null
    }
    if (lectureId) {
      const { data } = await admin
        .from('lectures').select('batch_id').eq('id', lectureId).maybeSingle()
      batchId = data?.batch_id ?? null
    }
  }

  if (!batchId) {
    return NextResponse.json({ error: 'Could not determine batch' }, { status: 400 })
  }

  const result = await recalculatePerformance(admin, studentId, batchId)
  if (!result) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 404 })
  }

  return NextResponse.json({
    updated: true,
    percent: result.percent,
    certificate_unlocked: result.certificateUnlocked,
  })
}

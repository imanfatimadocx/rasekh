import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, course, text, batch } = body

    const isWorkshop = course === 'Workshop'

    // Validation
    if (!name || name.trim().length < 2) {
      return NextResponse.json({ error: 'Invalid name' }, { status: 400 })
    }

    if (!course) {
      return NextResponse.json({ error: 'Course is required' }, { status: 400 })
    }

    if (!text || text.trim().length < 10) {
      return NextResponse.json({ error: 'Review too short' }, { status: 400 })
    }

    // If not workshop, batch is recommended (optional rule)
    if (!isWorkshop && !batch) {
      return NextResponse.json({ error: 'Please select your batch' }, { status: 400 })
    }

    const { error } = await supabase.from('reviews').insert({
      name: name.trim(),
      course,
      text: text.trim(),
      batch: isWorkshop ? null : batch,
      approved: false,
      created_at: new Date().toISOString(),
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }
}
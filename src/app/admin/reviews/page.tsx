'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Review {
  id: string
  name: string
  course: string
  text: string
  approved: boolean
  created_at: string
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [filter, setFilter] = useState<'pending' | 'approved' | 'all'>('pending')
  const [loading, setLoading] = useState(true)

  async function fetchReviews() {
    setLoading(true)
    const supabase = createClient()
    let query = supabase.from('reviews').select('*').order('created_at', { ascending: false })
    if (filter === 'pending') query = query.eq('approved', false)
    if (filter === 'approved') query = query.eq('approved', true)
    const { data } = await query
    setReviews(data ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchReviews() }, [filter])

  async function approve(id: string) {
    const supabase = createClient()
    await supabase.from('reviews').update({ approved: true }).eq('id', id)
    setReviews(prev => prev.map(r => r.id === id ? { ...r, approved: true } : r))
  }

  async function remove(id: string) {
    const supabase = createClient()
    await supabase.from('reviews').delete().eq('id', id)
    setReviews(prev => prev.filter(r => r.id !== id))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-chocolate-700 mb-1">Student Reviews</h2>
        <p className="text-sm text-chocolate-500">Approve reviews before they appear on the landing page.</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['pending', 'approved', 'all'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition capitalize ${filter === f ? 'bg-forest-600 text-white' : 'bg-white text-chocolate-600 border border-beige-300 hover:bg-beige-100'}`}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-chocolate-500 text-sm">Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige-300 px-6 py-16 text-center text-chocolate-500 text-sm">
          No {filter === 'all' ? '' : filter} reviews found.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map(review => (
            <div key={review.id} className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 bg-forest-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-forest-600 font-bold text-sm">
                        {review.name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-semibold text-chocolate-700 text-sm">{review.name}</p>
                      <p className="text-xs text-chocolate-500">{review.course} · {new Date(review.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </div>
                    {review.approved && (
                      <span className="bg-forest-100 text-forest-700 text-xs font-semibold px-2 py-0.5 rounded-full">Approved</span>
                    )}
                  </div>
                  <p className="text-sm text-chocolate-700 leading-relaxed">{review.text}</p>
                </div>
                <div className="flex flex-col gap-2 flex-shrink-0">
                  {!review.approved && (
                    <button onClick={() => approve(review.id)}
                      className="bg-forest-600 hover:bg-forest-700 text-white text-xs font-medium px-4 py-2 rounded-lg transition">
                      Approve
                    </button>
                  )}
                  <button onClick={() => remove(review.id)}
                    className="bg-red-50 hover:bg-red-100 text-red-600 text-xs font-medium px-4 py-2 rounded-lg transition border border-red-200">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
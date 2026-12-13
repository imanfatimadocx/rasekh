import type { Metadata } from 'next'
import NewsletterListClient from './_newsletter-list-client'
import { createPublicClient } from '@/lib/supabase/public'
import { OG, ogImage } from '@/lib/seo'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Newsletter: A Letter For You',
  description:
    'A Letter For You is the monthly Rasekh newsletter: notes on technology, digital safety and community for women and girls in Pakistan.',
  alternates: { canonical: '/newsletter' },
  openGraph: {
    title: 'A Letter For You | Rasekh Newsletter',
    description:
      'Monthly notes on technology, digital safety and community for women and girls in Pakistan.',
    url: '/newsletter',
    type: 'website',
    images: ogImage(OG.newsletter, 'A Letter For You: the Rasekh newsletter'),
  },
  twitter: { card: 'summary_large_image', images: [OG.newsletter] },
}

export default async function NewsletterPage() {
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('newsletters')
    .select('id, title, slug, cover_image_url, published_at')
    .eq('status', 'published')
    .order('published_at', { ascending: false })

  return (
    <NewsletterListClient
      newsletters={(data ?? []) as React.ComponentProps<typeof NewsletterListClient>['newsletters']}
    />
  )
}

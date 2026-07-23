import type { Metadata } from 'next'
import HomePageClient from './_home-client'

export const metadata: Metadata = {
  title: 'Rasekh',
  description: 'Learn Web Development, Cybersecurity, or Programming from scratch. Women-only batches, affordable fees, live classes. Based in Pakistan.',
  keywords: ['women in tech Pakistan', 'cybersecurity course Pakistan', 'web development course Pakistan', 'girls coding Pakistan', 'Rasekh'],
  openGraph: {
    title: 'Rasekh — Crack the Code, Break the Bias',
    description: 'Women-only tech education. Web Dev, Cyber Security & Programming courses for Pakistani girls — from zero to confident practitioner.',
    url: 'https://rasekh.pk',
    siteName: 'Rasekh',
    images: [{ url: '/images/og-image.jpg', width: 1200, height: 630, alt: 'Rasekh — Women-only tech education' }],
    locale: 'en_PK',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rasekh - Women-Only Tech Education in Pakistan',
    description: 'Web Dev, Cyber Security & Programming from scratch. Live classes, affordable fees.',
  },
  alternates: { canonical: 'https://rasekh.pk' },
}

export default function HomePage() {
  return <HomePageClient />
}
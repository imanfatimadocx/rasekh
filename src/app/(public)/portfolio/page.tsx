import type { Metadata } from 'next'
import PortfolioClient from './_portfolio-client'
import { OG, ogImage } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Portfolio',
  description:
    'Websites and web apps built by Rasekh for businesses and communities in Pakistan, with reviews from real clients. See our work and get in touch.',
  alternates: { canonical: '/portfolio' },
  openGraph: {
    title: 'Portfolio | Rasekh',
    description:
      'Websites and web apps built by Rasekh for businesses and communities in Pakistan.',
    url: '/portfolio',
    type: 'website',
    images: ogImage(OG.portfolio, 'Rasekh portfolio: custom web development in Pakistan'),
  },
  twitter: { card: 'summary_large_image', images: [OG.portfolio] },
}

export default function PortfolioPage() {
  return <PortfolioClient />
}

import type { Metadata } from 'next'
import HomePageClient from './_home-client'
import JsonLd from '@/components/JsonLd'
import { OG, ogImage, absoluteUrl, SITE_DESCRIPTION } from '@/lib/seo'

export const metadata: Metadata = {
  title: { absolute: 'Rasekh | Tech Education for Muslimahs Worldwide' },
  description:
    'Learn Web Development, Cybersecurity, or Programming from scratch. Women-only batches, affordable fees, live classes. Made for Muslimahs around the world.',
  keywords: [
    'Muslimah tech education',
    'women in tech',
    'cybersecurity course for women',
    'web development course for women',
    'Muslim women coding',
    'Rasekh',
  ],
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Rasekh | Crack the Code. Break the Bias.',
    description:
      'Women-only tech education. Web Dev, Cyber Security and Programming courses for Muslimahs worldwide, from zero to confident practitioner.',
    url: '/',
    type: 'website',
    images: ogImage(OG.home, 'Rasekh: tech education for Muslimahs worldwide'),
  },
  twitter: { card: 'summary_large_image', images: [OG.home] },
}

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'EducationalOrganization',
              '@id': absoluteUrl('/#organization'),
              name: 'Rasekh',
              url: absoluteUrl('/'),
              logo: absoluteUrl('/images/Logo.png'),
              image: absoluteUrl(OG.home),
              description: SITE_DESCRIPTION,
              slogan: 'Crack the Code. Break the Bias.',
              audience: { '@type': 'Audience', audienceType: 'Muslim women and girls' },
              areaServed: 'Worldwide',
              knowsAbout: ['Web Development', 'Cyber Security', 'Programming'],
            },
            {
              '@type': 'WebSite',
              '@id': absoluteUrl('/#website'),
              url: absoluteUrl('/'),
              name: 'Rasekh',
              inLanguage: 'en',
              publisher: { '@id': absoluteUrl('/#organization') },
            },
          ],
        }}
      />
      <HomePageClient />
    </>
  )
}

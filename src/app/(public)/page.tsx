import type { Metadata } from 'next'
import HomePageClient from './_home-client'
import JsonLd from '@/components/JsonLd'
import { OG, ogImage, absoluteUrl, SITE_DESCRIPTION } from '@/lib/seo'

export const metadata: Metadata = {
  title: { absolute: 'Rasekh | Women-Only Tech Education in Pakistan' },
  description:
    'Learn Web Development, Cybersecurity, or Programming from scratch. Women-only batches, affordable fees, live classes. Based in Pakistan.',
  keywords: [
    'women in tech Pakistan',
    'cybersecurity course Pakistan',
    'web development course Pakistan',
    'girls coding Pakistan',
    'Rasekh',
  ],
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Rasekh | Crack the Code. Break the Bias.',
    description:
      'Women-only tech education. Web Dev, Cyber Security and Programming courses for Pakistani girls, from zero to confident practitioner.',
    url: '/',
    type: 'website',
    images: ogImage(OG.home, 'Rasekh: women-only tech education in Pakistan'),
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
              areaServed: 'PK',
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

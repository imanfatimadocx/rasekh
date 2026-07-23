import type { Metadata } from 'next'
import ServicesClient from './_services-client'

export const metadata: Metadata = {
  title: 'Courses & Services',
  description: 'Browse all Rasekh courses: Web Development, Cybersecurity, Programming & AI for beginners, plus Advanced Web Technologies and Cyber Range. Web dev services for businesses.',
  openGraph: {
    title: 'Courses & Services — Rasekh',
    description: 'Beginner and advanced tech courses for Pakistani women. No experience required. Web Dev, Cyber Security, Programming & AI.',
    url: 'https://rasekh.pk/services',
    siteName: 'Rasekh',
    images: [{ url: '/images/og-image.jpg', width: 1200, height: 630, alt: 'Rasekh courses and services' }],
    locale: 'en_PK',
    type: 'website',
  },
  alternates: { canonical: 'https://rasekh.pk/services' },
}

export default function ServicesPage() {
  return <ServicesClient />
}
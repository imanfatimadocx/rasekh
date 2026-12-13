import type { Metadata } from 'next'
import ServicesClient from './_services-client'
import { OG, ogImage } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Courses & Services',
  description: 'Browse all Rasekh courses: Web Development, Cybersecurity, Programming & AI for beginners, plus Advanced Web Technologies and Cyber Range. Web dev services for businesses.',
  openGraph: {
    title: 'Courses & Services - Rasekh',
    description: 'Beginner and advanced tech courses for Muslimahs around the world. No experience required. Web Dev, Cyber Security, Programming & AI.',
    url: '/services',
    type: 'website',
    images: ogImage(OG.services, 'Rasekh courses and services'),
  },
  twitter: { card: 'summary_large_image', images: [OG.services] },
  alternates: { canonical: '/services' },
}

export default function ServicesPage() {
  return <ServicesClient />
}
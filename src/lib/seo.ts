import { siteUrl } from '@/lib/utils'

export const SITE_NAME = 'Rasekh'
export const SITE_TAGLINE = 'Crack the Code. Break the Bias.'
export const SITE_DESCRIPTION =
  'Women-only tech education for Muslimahs around the world: Web Development, Cyber Security and Programming courses, live classes and affordable fees. From zero to confident practitioner.'

/** 1200x630 share banners (WhatsApp, Instagram, Facebook, X, LinkedIn). */
export const OG = {
  home: '/images/og/home.jpg',
  services: '/images/og/services.jpg',
  portfolio: '/images/og/portfolio.jpg',
  newsletter: '/images/og/newsletter.jpg',
} as const

export function absoluteUrl(path = '/') {
  return `${siteUrl()}${path.startsWith('/') ? path : `/${path}`}`
}

export function ogImage(path: string, alt: string) {
  return [{ url: path, width: 1200, height: 630, alt }]
}

/** Plain-text excerpt from TipTap JSON, for meta descriptions. */
export function excerptFromTiptap(doc: unknown, max = 160): string {
  const parts: string[] = []
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return
    const node = n as { text?: string; content?: unknown[] }
    if (typeof node.text === 'string') parts.push(node.text)
    node.content?.forEach(walk)
  }
  walk(doc)
  const text = parts.join(' ').replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  return text.slice(0, max - 1).replace(/\s+\S*$/, '') + '...'
}

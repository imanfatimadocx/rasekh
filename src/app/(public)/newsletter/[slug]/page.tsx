import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { generateHTML } from '@tiptap/html'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import FontFamily from '@tiptap/extension-font-family'
import Link_ from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import IssueClient from './_issue-client'
import JsonLd from '@/components/JsonLd'
import { createPublicClient } from '@/lib/supabase/public'
import { OG, ogImage, absoluteUrl, excerptFromTiptap } from '@/lib/seo'
import { safeHttpsUrl } from '@/lib/utils'

export const revalidate = 300

interface Issue {
  title: string
  slug: string
  cover_image_url: string | null
  content: object
  published_at: string
  updated_at?: string | null
}

const getIssue = cache(async (slug: string): Promise<Issue | null> => {
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('newsletters')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()
  return (data as Issue | null) ?? null
})

function renderContent(json: object): string {
  try {
    return generateHTML(json as Parameters<typeof generateHTML>[0], [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      FontFamily,
      Link_,
      Image,
    ])
  } catch {
    return '<p>Unable to render content.</p>'
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const issue = await getIssue(slug)
  if (!issue) return { title: 'Issue not found', robots: { index: false } }

  const description =
    excerptFromTiptap(issue.content) ||
    'An issue of A Letter For You, the Rasekh newsletter.'
  const cover = safeHttpsUrl(issue.cover_image_url)
  const image = cover
    ? [{ url: cover, alt: issue.title }]
    : ogImage(OG.newsletter, 'A Letter For You: the Rasekh newsletter')

  return {
    title: issue.title,
    description,
    alternates: { canonical: `/newsletter/${issue.slug}` },
    openGraph: {
      title: `${issue.title} | A Letter For You`,
      description,
      url: `/newsletter/${issue.slug}`,
      type: 'article',
      publishedTime: issue.published_at,
      images: image,
    },
    twitter: {
      card: 'summary_large_image',
      images: [cover ?? OG.newsletter],
    },
  }
}

export default async function NewsletterIssuePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const issue = await getIssue(slug)
  if (!issue) notFound()

  const cover = safeHttpsUrl(issue.cover_image_url)

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: issue.title,
          description: excerptFromTiptap(issue.content),
          datePublished: issue.published_at,
          dateModified: issue.updated_at || issue.published_at,
          image: cover ?? absoluteUrl(OG.newsletter),
          mainEntityOfPage: absoluteUrl(`/newsletter/${issue.slug}`),
          author: { '@type': 'Organization', name: 'Rasekh', url: absoluteUrl('/') },
          publisher: {
            '@type': 'Organization',
            name: 'Rasekh',
            logo: { '@type': 'ImageObject', url: absoluteUrl('/images/Logo.png') },
          },
        }}
      />
      <IssueClient
        newsletter={{
          title: issue.title,
          cover_image_url: cover,
          published_at: issue.published_at,
        }}
        htmlContent={renderContent(issue.content)}
      />
    </>
  )
}

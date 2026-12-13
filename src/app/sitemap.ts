import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/public'
import { absoluteUrl } from '@/lib/seo'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), changeFrequency: 'weekly', priority: 1 },
    { url: absoluteUrl('/services'), changeFrequency: 'monthly', priority: 0.9 },
    { url: absoluteUrl('/portfolio'), changeFrequency: 'monthly', priority: 0.7 },
    { url: absoluteUrl('/newsletter'), changeFrequency: 'weekly', priority: 0.6 },
  ]

  try {
    const { data } = await createPublicClient()
      .from('newsletters')
      .select('slug, published_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
    for (const n of data ?? []) {
      pages.push({
        url: absoluteUrl(`/newsletter/${n.slug}`),
        lastModified: n.published_at,
        changeFrequency: 'yearly',
        priority: 0.5,
      })
    }
  } catch {
    // Static pages are still listed if the database is unreachable.
  }
  return pages
}

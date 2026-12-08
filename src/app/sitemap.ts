import type { MetadataRoute } from 'next';
import { getDynamicSitemapEntries } from '@/lib/crawl-files';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getDynamicSitemapEntries();
  return entries.map((e) => ({
    url: e.url,
    lastModified: e.lastModified ? new Date(e.lastModified) : undefined,
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }));
}

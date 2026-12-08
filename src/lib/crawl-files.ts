import { getAllRoutes, getPageBySlug, type RouteSummary } from '@/lib/pages';
import { getSiteSettings } from '@/lib/settings';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://galaxymoverscalgary.ca').replace(/\/+$/, '');

export function buildDefaultRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /ajax/',
    'Disallow: /config/',
    'Disallow: /includes/',
    'Disallow: /storage/',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
}

export async function getDynamicRobotsTxt(): Promise<string> {
  const settings = await getSiteSettings();
  if (settings.robots_txt && settings.robots_txt.trim()) {
    return settings.robots_txt;
  }
  return buildDefaultRobotsTxt();
}

export interface SitemapEntry {
  url: string;
  lastModified?: string;
  changeFrequency: 'daily' | 'weekly' | 'monthly';
  priority: number;
}

export async function getDynamicSitemapEntries(): Promise<SitemapEntry[]> {
  const routes = await getAllRoutes(false);
  const indexable: SitemapEntry[] = [];

  for (const r of routes) {
    if (r.route.includes('?') || r.route.startsWith('/admin')) continue;

    // Respect per-page noindex directives from SEO settings
    const page = await getPageBySlug(r.slug, false);
    const robots = page?.seo?.robots?.toLowerCase() || 'index, follow';
    if (robots.includes('noindex')) continue;

    let priority = 0.8;
    let changeFrequency: SitemapEntry['changeFrequency'] = 'weekly';

    if (r.route === '/') {
      priority = 1.0;
      changeFrequency = 'daily';
    } else if (r.route === '/blog/' || r.category === 'core') {
      priority = 0.9;
      changeFrequency = r.route === '/blog/' ? 'daily' : 'weekly';
    } else if (r.category === 'residential' || r.category === 'business' || r.category === 'long-distance') {
      priority = 0.9;
      changeFrequency = 'weekly';
    } else if (r.category === 'location' || r.category === 'corridor') {
      priority = 0.8;
      changeFrequency = 'monthly';
    } else if (r.category === 'blog-post') {
      priority = 0.7;
      changeFrequency = 'monthly';
    }

    indexable.push({
      url: `${SITE_URL}${r.route}`,
      lastModified: r.lastmod || undefined,
      changeFrequency,
      priority,
    });
  }

  return indexable;
}

function formatMdLink(r: RouteSummary): string {
  const title = (r.title || r.route).replace(/\s+/g, ' ').trim();
  const desc = (r.description || '').replace(/\s+/g, ' ').trim();
  return desc
    ? `- [${title}](${SITE_URL}${r.route}): ${desc}`
    : `- [${title}](${SITE_URL}${r.route})`;
}

export async function buildDefaultLlmsTxt(): Promise<string> {
  const routes = await getAllRoutes(false);
  const published = routes.filter((r) => !r.route.includes('?') && !r.route.startsWith('/admin'));

  const groups: Record<string, RouteSummary[]> = {
    core: [],
    residential: [],
    business: [],
    longDistance: [],
    corridor: [],
    location: [],
    blog: [],
    other: [],
  };

  for (const r of published) {
    const page = await getPageBySlug(r.slug, false);
    const robots = page?.seo?.robots?.toLowerCase() || 'index, follow';
    if (robots.includes('noindex')) continue;
    const enriched: RouteSummary = {
      ...r,
      description: page?.seo?.description || r.description || '',
    };

    if (r.category === 'core' || r.route === '/blog/') groups.core.push(enriched);
    else if (r.category === 'residential') groups.residential.push(enriched);
    else if (r.category === 'business') groups.business.push(enriched);
    else if (r.category === 'long-distance') groups.longDistance.push(enriched);
    else if (r.category === 'corridor') groups.corridor.push(enriched);
    else if (r.category === 'location') groups.location.push(enriched);
    else if (r.category === 'blog-post') groups.blog.push(enriched);
    else if (r.category !== 'blog-index') groups.other.push(enriched);
  }

  const lines: string[] = [
    '# Galaxy Movers Calgary',
    '',
    '> Galaxy Movers Calgary is a locally owned, licensed, and insured moving company serving Calgary, Alberta, and cross-Canada relocations 24/7.',
    '',
    '- Website: https://galaxymoverscalgary.ca/',
    '- Phone: +1-403-618-9052 / +1-587-429-9052',
    '- Email: Info@galaxymoverscalgary.ca',
    '- Address: 396 Cornerstone Passage NE, Calgary, AB T3N 1G1, Canada',
    '- Hours: Open 24 Hours (Monday–Sunday)',
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ];

  const appendSection = (heading: string, items: RouteSummary[]) => {
    if (items.length === 0) return;
    lines.push(`## ${heading}`, '');
    for (const item of items) {
      lines.push(formatMdLink(item));
    }
    lines.push('');
  };

  appendSection('Core Pages', groups.core);
  appendSection('Residential Moving Services', groups.residential);
  appendSection('Business & Commercial Moving', groups.business);
  appendSection('Long-Distance Moving Services', groups.longDistance);
  appendSection('Interprovincial Moving Corridors', groups.corridor);
  appendSection('Alberta Service Locations', groups.location);
  appendSection('Blog & Moving Guides', groups.blog);
  appendSection('Additional Pages', groups.other);

  return lines.join('\n').trim() + '\n';
}

export async function getDynamicLlmsTxt(): Promise<string> {
  const settings = await getSiteSettings();
  if (settings.llms_txt && settings.llms_txt.trim()) {
    return settings.llms_txt;
  }
  return buildDefaultLlmsTxt();
}

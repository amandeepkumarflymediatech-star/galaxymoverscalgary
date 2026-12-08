import fs from 'node:fs/promises';
import path from 'node:path';
import type { Metadata } from 'next';
import * as cheerio from 'cheerio';
import type { RowDataPacket } from 'mysql2';
import { ensureMysqlSchema, getPool, isMysqlConfigured } from '@/lib/db';
import { buildBlogCardHtml } from '@/lib/blog-template';

export interface BlogMeta {
  title?: string;
  excerpt?: string;
  featuredImage?: string;
  blogCategory?: string;
  readTime?: string;
  publishedDate?: string;
  bodyHtml?: string;
  faqItems?: Array<{ question: string; answer: string }>;
  faqHeading?: string;
  showFaqSection?: boolean;
}

export interface PageSeo {
  lang: string | null;
  title: string;
  description: string;
  keywords: string | null;
  robots: string | null;
  canonical: string | null;
  openGraph: Record<string, string | string[]>;
  twitter: Record<string, string>;
  otherMeta: Array<{
    name: string | null;
    property: string | null;
    httpEquiv: string | null;
    content: string | null;
  }>;
  icons: Array<{
    rel: string;
    href: string;
    type: string | null;
    sizes: string | null;
    localPath: string | null;
  }>;
  jsonLd: Array<Record<string, unknown>>;
  blogMeta?: BlogMeta;
}

export interface CompiledPage {
  route: string;
  slug: string;
  url: string;
  lastmod: string | null;
  category?: string;
  isPublished?: boolean;
  viewCount?: number;
  seo: PageSeo;
  pageCss: string[];
  pageJs: string[];
  inlineStyles: string[];
  hasTurnstile: boolean;
  contentHtml: string;
}

export interface RouteSummary {
  route: string;
  slug: string;
  lastmod: string | null;
  title: string;
  category?: string;
  description?: string;
  isPublished?: boolean;
  viewCount?: number;
  hasPageCss: boolean;
  hasPageJs: boolean;
}

interface PageRow extends RowDataPacket {
  route: string;
  slug: string;
  url: string;
  lastmod: string | null;
  category: string;
  is_published: number;
  view_count: number;
  seo_json: string;
  page_css_json: string;
  page_js_json: string;
  inline_styles_json: string;
  has_turnstile: number;
  content_html: string;
}

interface RouteRow extends RowDataPacket {
  route: string;
  slug: string;
  lastmod: string | null;
  category: string;
  title: string;
  description: string | null;
  is_published: number;
  view_count: number;
  page_css_json: string;
  page_js_json: string;
}

const PAGES_DIR = path.join(process.cwd(), 'src', 'data', 'pages');
const ROUTES_FILE = path.join(process.cwd(), 'src', 'data', 'routes.json');

function mapRowToPage(row: PageRow): CompiledPage {
  return {
    route: row.route,
    slug: row.slug,
    url: row.url,
    lastmod: row.lastmod,
    category: row.category,
    isPublished: Boolean(row.is_published),
    viewCount: Number(row.view_count || 0),
    seo: JSON.parse(row.seo_json) as PageSeo,
    pageCss: JSON.parse(row.page_css_json) as string[],
    pageJs: JSON.parse(row.page_js_json) as string[],
    inlineStyles: JSON.parse(row.inline_styles_json) as string[],
    hasTurnstile: Boolean(row.has_turnstile),
    contentHtml: row.content_html,
  };
}

export async function getAllRoutes(includeUnpublished = false): Promise<RouteSummary[]> {
  if (isMysqlConfigured()) {
    try {
      await ensureMysqlSchema();
      const pool = getPool();
      const whereClause = includeUnpublished ? '' : 'WHERE is_published = 1';
      const [rows] = await pool.query<RouteRow[]>(
        `SELECT route, slug, lastmod, category, title, description, is_published, view_count, page_css_json, page_js_json
         FROM pages ${whereClause} ORDER BY route ASC`
      );
      if (rows.length > 0) {
        return rows.map((r) => ({
          route: r.route,
          slug: r.slug,
          lastmod: r.lastmod,
          category: r.category,
          title: r.title,
          description: r.description || '',
          isPublished: Boolean(r.is_published),
          viewCount: Number(r.view_count || 0),
          hasPageCss: (JSON.parse(r.page_css_json) as string[]).length > 0,
          hasPageJs: (JSON.parse(r.page_js_json) as string[]).length > 0,
        }));
      }
    } catch (err) {
      console.warn('[MySQL] Falling back to local routes.json:', (err as Error).message);
    }
  }

  const raw = await fs.readFile(ROUTES_FILE, 'utf8');
  const parsed = JSON.parse(raw) as RouteSummary[];
  return includeUnpublished ? parsed : parsed.filter((r) => r.isPublished !== false);
}

export async function getAllStaticSlugs(): Promise<string[]> {
  const routes = await getAllRoutes(false);
  return routes
    .filter((r) => r.route !== '/' && !r.route.startsWith('/blog/'))
    .map((r) => r.route.replace(/^\/+|\/+$/g, ''));
}

export async function getPageBySlug(
  slug: string,
  includeUnpublished = false
): Promise<CompiledPage | null> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '_');

  if (isMysqlConfigured()) {
    try {
      await ensureMysqlSchema();
      const pool = getPool();
      const publishCheck = includeUnpublished ? '' : 'AND is_published = 1';
      const [rows] = await pool.execute<PageRow[]>(
        `SELECT route, slug, url, lastmod, category, is_published, view_count, seo_json, page_css_json, page_js_json, inline_styles_json, has_turnstile, content_html
         FROM pages WHERE slug = ? ${publishCheck} LIMIT 1`,
        [safeSlug]
      );
      if (rows.length > 0) {
        return mapRowToPage(rows[0]);
      }
    } catch (err) {
      console.warn(`[MySQL] Falling back to local JSON for "${safeSlug}":`, (err as Error).message);
    }
  }

  const filePath = path.join(PAGES_DIR, `${safeSlug}.json`);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as CompiledPage;
    if (!includeUnpublished && parsed.isPublished === false) return null;
    return { ...parsed, viewCount: parsed.viewCount ?? 0 };
  } catch {
    return null;
  }
}

export async function incrementPageViewCount(slug: string): Promise<number> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '_');
  let updatedCount: number | null = null;

  if (isMysqlConfigured()) {
    try {
      await ensureMysqlSchema();
      const pool = getPool();
      await pool.execute(
        'UPDATE pages SET view_count = view_count + 1 WHERE slug = ?',
        [safeSlug]
      );
      const [rows] = await pool.execute<Array<{ view_count: number } & RowDataPacket>>(
        'SELECT view_count FROM pages WHERE slug = ? LIMIT 1',
        [safeSlug]
      );
      if (rows.length > 0) {
        updatedCount = Number(rows[0].view_count || 0);
      }
    } catch (err) {
      console.warn(`[MySQL] View increment fallback for "${safeSlug}":`, (err as Error).message);
    }
  }

  // Keep local JSON in sync when writable
  try {
    const pagePath = path.join(PAGES_DIR, `${safeSlug}.json`);
    const raw = await fs.readFile(pagePath, 'utf8');
    const parsed = JSON.parse(raw) as CompiledPage;
    const nextCount = updatedCount ?? (Number(parsed.viewCount || 0) + 1);
    parsed.viewCount = nextCount;
    await fs.writeFile(pagePath, JSON.stringify(parsed, null, 2), 'utf8');

    const routesRaw = await fs.readFile(ROUTES_FILE, 'utf8');
    const routes = JSON.parse(routesRaw) as RouteSummary[];
    const idx = routes.findIndex((r) => r.slug === safeSlug);
    if (idx >= 0) {
      routes[idx].viewCount = nextCount;
      await fs.writeFile(ROUTES_FILE, JSON.stringify(routes, null, 2), 'utf8');
    }
    return nextCount;
  } catch {
    return updatedCount ?? 0;
  }
}

async function getDynamicBlogPosts(): Promise<CompiledPage[]> {
  if (isMysqlConfigured()) {
    try {
      await ensureMysqlSchema();
      const pool = getPool();
      const [rows] = await pool.query<PageRow[]>(
        `SELECT route, slug, url, lastmod, category, is_published, view_count, seo_json, page_css_json, page_js_json, inline_styles_json, has_turnstile, content_html
         FROM pages WHERE category = 'blog-post' AND is_published = 1 ORDER BY created_at DESC`
      );
      return rows.map(mapRowToPage);
    } catch {
      // fallback below
    }
  }

  try {
    const files = (await fs.readdir(PAGES_DIR)).filter((f) => f.endsWith('.json'));
    const posts: CompiledPage[] = [];
    for (const file of files) {
      const raw = await fs.readFile(path.join(PAGES_DIR, file), 'utf8');
      const parsed = JSON.parse(raw) as CompiledPage;
      if (parsed.category === 'blog-post' && parsed.isPublished !== false && parsed.seo?.blogMeta) {
        posts.push({ ...parsed, viewCount: parsed.viewCount ?? 0 });
      }
    }
    return posts;
  } catch {
    return [];
  }
}

export async function getBlogPage(searchParams: {
  page?: string;
  category?: string;
}): Promise<CompiledPage | null> {
  let basePage: CompiledPage | null = null;
  if (searchParams.category === 'Movers') {
    basePage = await getPageBySlug('blog__category_Movers');
  } else if (searchParams.page === '1' || searchParams.page === '2' || searchParams.page === '3') {
    basePage = await getPageBySlug(`blog__page_${searchParams.page}`);
  } else {
    basePage = await getPageBySlug('blog');
  }

  if (!basePage) return null;

  const allRoutes = await getAllRoutes(false);
  const viewsByRoute = new Map<string, number>();
  for (const r of allRoutes) {
    viewsByRoute.set(r.route, r.viewCount ?? 0);
  }

  const $ = cheerio.load(basePage.contentHtml, null, false);

  // Inject dynamic view counts into existing cards on /blog/
  $('.blog-featured, .blog-card').each((_, card) => {
    const href = $(card).find('a[href]').first().attr('href') || '';
    if (!href) return;
    const norm = href.endsWith('/') ? href : `${href}/`;
    const views = viewsByRoute.get(norm) ?? 0;
    const metaEl = $(card).find('.blog-card__meta').first();
    if (metaEl.length && metaEl.find('.blog-view-count').length === 0) {
      metaEl.append(
        `<span class="blog-view-count">${views} ${views === 1 ? 'view' : 'views'}</span>`
      );
    }
  });

  // On page 1 / default / category views, prepend any newly published blog posts
  const isFirstPage = !searchParams.page || searchParams.page === '1';
  if (isFirstPage) {
    const dynamicPosts = await getDynamicBlogPosts();
    const extraPosts = dynamicPosts.filter((post) => {
      if (!post.seo?.blogMeta) return false;
      if (basePage!.contentHtml.includes(`href="${post.route}"`)) return false;
      if (searchParams.category) {
        const cat = (post.seo.blogMeta.blogCategory || 'Movers').toLowerCase();
        return cat === searchParams.category.toLowerCase();
      }
      return true;
    });

    if (extraPosts.length > 0) {
      const grid = $('.blog-grid').first();
      if (grid.length) {
        const cardsHtml = extraPosts
          .map((post) => {
            const meta = post.seo.blogMeta!;
            return buildBlogCardHtml({
              route: post.route,
              title: meta.title || post.seo.title,
              excerpt: meta.excerpt || post.seo.description,
              featuredImage: meta.featuredImage,
              category: meta.blogCategory || 'Movers',
              readTime: meta.readTime || '3 min read',
              publishedDate: meta.publishedDate || post.lastmod || '',
              viewCount: post.viewCount ?? 0,
            });
          })
          .join('\n');
        grid.prepend(cardsHtml);
      }
    }
  }

  return {
    ...basePage,
    contentHtml: $.html(),
  };
}

export async function upsertPageRecord(input: {
  route: string;
  slug: string;
  url?: string;
  lastmod?: string | null;
  category?: string;
  isPublished?: boolean;
  seo: PageSeo;
  pageCss?: string[];
  pageJs?: string[];
  inlineStyles?: string[];
  hasTurnstile?: boolean;
  contentHtml: string;
}): Promise<{ storage: 'mysql' | 'local'; page: CompiledPage }> {
  const normalizedRoute = input.route.startsWith('/') ? input.route : `/${input.route}`;
  const finalRoute = normalizedRoute.endsWith('/') ? normalizedRoute : `${normalizedRoute}/`;
  const cleanSlug =
    input.slug || (finalRoute === '/' ? 'index' : finalRoute.replace(/^\/+|\/+$/g, ''));

  const page: CompiledPage = {
    route: finalRoute,
    slug: cleanSlug,
    url: input.url || `https://galaxymoverscalgary.ca${finalRoute}`,
    lastmod: input.lastmod || new Date().toISOString().slice(0, 10),
    category: input.category || 'general',
    isPublished: input.isPublished !== false,
    seo: input.seo,
    pageCss: input.pageCss || [],
    pageJs: input.pageJs || [],
    inlineStyles: input.inlineStyles || [],
    hasTurnstile: Boolean(input.hasTurnstile),
    contentHtml: input.contentHtml,
  };

  try {
    await fs.writeFile(
      path.join(PAGES_DIR, `${cleanSlug}.json`),
      JSON.stringify(page, null, 2),
      'utf8'
    );
    const routesRaw = await fs.readFile(ROUTES_FILE, 'utf8');
    const routes = JSON.parse(routesRaw) as RouteSummary[];
    const existingIdx = routes.findIndex((r) => r.slug === page.slug);
    const summary: RouteSummary = {
      route: page.route,
      slug: page.slug,
      lastmod: page.lastmod,
      title: page.seo.title,
      category: page.category,
      description: page.seo.description,
      isPublished: page.isPublished,
      viewCount: existingIdx >= 0 ? routes[existingIdx].viewCount ?? 0 : 0,
      hasPageCss: page.pageCss.length > 0,
      hasPageJs: page.pageJs.length > 0,
    };
    if (existingIdx >= 0) {
      routes[existingIdx] = summary;
    } else {
      routes.push(summary);
    }
    await fs.writeFile(ROUTES_FILE, JSON.stringify(routes, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem
  }

  if (isMysqlConfigured()) {
    await ensureMysqlSchema();
    const pool = getPool();
    await pool.execute(
      `INSERT INTO pages (
        route, slug, url, lastmod, category, title, description, canonical, robots,
        seo_json, page_css_json, page_js_json, inline_styles_json, has_turnstile, content_html, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        route = VALUES(route),
        url = VALUES(url),
        lastmod = VALUES(lastmod),
        category = VALUES(category),
        title = VALUES(title),
        description = VALUES(description),
        canonical = VALUES(canonical),
        robots = VALUES(robots),
        seo_json = VALUES(seo_json),
        page_css_json = VALUES(page_css_json),
        page_js_json = VALUES(page_js_json),
        inline_styles_json = VALUES(inline_styles_json),
        has_turnstile = VALUES(has_turnstile),
        content_html = VALUES(content_html),
        is_published = VALUES(is_published)`,
      [
        page.route,
        page.slug,
        page.url,
        page.lastmod,
        page.category || 'general',
        page.seo.title || 'Galaxy Movers Calgary',
        page.seo.description || null,
        page.seo.canonical || null,
        page.seo.robots || null,
        JSON.stringify(page.seo),
        JSON.stringify(page.pageCss),
        JSON.stringify(page.pageJs),
        JSON.stringify(page.inlineStyles),
        page.hasTurnstile ? 1 : 0,
        page.contentHtml,
        page.isPublished ? 1 : 0,
      ]
    );
    return { storage: 'mysql', page };
  }

  return { storage: 'local', page };
}

export async function deletePageRecord(slug: string): Promise<{ storage: 'mysql' | 'local' }> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '_');

  try {
    await fs.unlink(path.join(PAGES_DIR, `${safeSlug}.json`));
    const routesRaw = await fs.readFile(ROUTES_FILE, 'utf8');
    const routes = JSON.parse(routesRaw) as RouteSummary[];
    const filtered = routes.filter((r) => r.slug !== safeSlug);
    await fs.writeFile(ROUTES_FILE, JSON.stringify(filtered, null, 2), 'utf8');
  } catch {
    // ignore
  }

  if (isMysqlConfigured()) {
    await ensureMysqlSchema();
    const pool = getPool();
    await pool.execute('DELETE FROM pages WHERE slug = ?', [safeSlug]);
    return { storage: 'mysql' };
  }

  return { storage: 'local' };
}

export function buildNextMetadata(page: CompiledPage): Metadata {
  const { seo } = page;
  const ogImage = typeof seo.openGraph?.image === 'string' ? seo.openGraph.image : undefined;
  const twImage = seo.twitter?.image;

  const robotsValue = seo.robots?.toLowerCase() ?? 'index, follow';
  const index = !robotsValue.includes('noindex');
  const follow = !robotsValue.includes('nofollow');

  return {
    title: seo.title || 'Galaxy Movers Calgary',
    description: seo.description || undefined,
    keywords: seo.keywords || undefined,
    robots: {
      index,
      follow,
    },
    alternates: seo.canonical
      ? {
          canonical: seo.canonical,
        }
      : undefined,
    openGraph: {
      type: 'website',
      url: (seo.openGraph?.url as string) || seo.canonical || page.url,
      siteName: (seo.openGraph?.site_name as string) || 'Galaxy Movers Calgary',
      title: (seo.openGraph?.title as string) || seo.title,
      description: (seo.openGraph?.description as string) || seo.description,
      locale: (seo.openGraph?.locale as string) || 'en_CA',
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: (seo.twitter?.card as 'summary_large_image' | 'summary') || 'summary_large_image',
      title: seo.twitter?.title || seo.title,
      description: seo.twitter?.description || seo.description,
      images: twImage ? [twImage] : undefined,
    },
    icons: seo.icons?.length
      ? {
          icon: seo.icons.map((i) => ({
            url: i.localPath || i.href,
            type: i.type || undefined,
          })),
        }
      : undefined,
  };
}

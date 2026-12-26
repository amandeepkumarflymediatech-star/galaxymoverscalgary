import fs from 'node:fs/promises';
import path from 'node:path';
import type { Metadata } from 'next';
import * as cheerio from 'cheerio';
import type { RowDataPacket } from 'mysql2';
import { ensureMysqlSchema, getPool, isMysqlConfigured } from '@/lib/db';
import { resolveBlogDates } from '@/lib/blog-dates';
import { buildBlogCardHtml, buildBlogFeaturedHtml } from '@/lib/blog-template';

export interface BlogMeta {
  title?: string;
  excerpt?: string;
  featuredImage?: string;
  blogCategory?: string;
  readTime?: string;
  publishedDate?: string;
  updatedDate?: string;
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
  publishedDate?: string | null;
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
const CRAWL_CACHE_TTL_MS = 60_000;

export interface CrawlPageRecord {
  route: string;
  slug: string;
  lastmod: string | null;
  category: string;
  title: string;
  description: string;
  robots: string;
  isPublished: boolean;
}

declare global {
  var __crawlPagesCache: { value: CrawlPageRecord[]; expiresAt: number } | undefined;
  var __blogSeededCache: { value: Map<string, BlogListItem>; expiresAt: number } | undefined;
}

export function invalidatePageCaches() {
  globalThis.__crawlPagesCache = undefined;
  globalThis.__blogSeededCache = undefined;
}

export async function getAllPagesForCrawl(): Promise<CrawlPageRecord[]> {
  const cached = globalThis.__crawlPagesCache;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  if (isMysqlConfigured()) {
    try {
      await ensureMysqlSchema();
      const pool = getPool();
      const [rows] = await pool.query<
        Array<
          {
            route: string;
            slug: string;
            lastmod: string | null;
            category: string;
            title: string;
            description: string | null;
            robots: string | null;
            is_published: number;
          } & RowDataPacket
        >
      >(
        `SELECT route, slug, lastmod, category, title, description, robots, is_published
         FROM pages WHERE is_published = 1 ORDER BY route ASC`
      );
      if (rows.length > 0) {
        const result: CrawlPageRecord[] = rows.map((r) => ({
          route: r.route,
          slug: r.slug,
          lastmod: r.lastmod,
          category: r.category,
          title: r.title,
          description: r.description || '',
          robots: r.robots || 'index, follow',
          isPublished: Boolean(r.is_published),
        }));
        globalThis.__crawlPagesCache = {
          value: result,
          expiresAt: Date.now() + CRAWL_CACHE_TTL_MS,
        };
        return result;
      }
    } catch (err) {
      console.warn('[MySQL] Crawl query fallback:', (err as Error).message);
    }
  }

  const routes = await getAllRoutes(false);
  const result: CrawlPageRecord[] = [];
  for (const r of routes) {
    const p = await getPageBySlug(r.slug, false);
    if (!p) continue;
    result.push({
      route: p.route,
      slug: p.slug,
      lastmod: p.lastmod,
      category: p.category || r.category || 'general',
      title: p.seo?.title || r.title,
      description: p.seo?.description || r.description || '',
      robots: p.seo?.robots || 'index, follow',
      isPublished: p.isPublished !== false,
    });
  }
  globalThis.__crawlPagesCache = {
    value: result,
    expiresAt: Date.now() + CRAWL_CACHE_TTL_MS,
  };
  return result;
}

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
      if (parsed.category === 'blog-post' && parsed.isPublished !== false) {
        posts.push({ ...parsed, viewCount: parsed.viewCount ?? 0 });
      }
    }
    posts.sort((a, b) => {
      const dateA = a.seo?.blogMeta?.publishedDate || a.lastmod || '';
      const dateB = b.seo?.blogMeta?.publishedDate || b.lastmod || '';
      return dateB.localeCompare(dateA);
    });
    return posts;
  } catch {
    return [];
  }
}

interface BlogListItem {
  route: string;
  title: string;
  excerpt: string;
  featuredImage?: string;
  category: string;
  readTime: string;
  publishedDate: string;
  updatedDate: string;
  viewCount: number;
}

function escapeHtmlAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeBlogRoute(href: string): string {
  if (!href) return '';
  const clean = href.split(/[?#]/)[0];
  const withLead = clean.startsWith('/') ? clean : `/${clean}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

function buildBlogListingHref(pageNum: number, category?: string): string {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (pageNum > 1) params.set('page', String(pageNum));
  const qs = params.toString();
  return qs ? `/blog/?${qs}` : '/blog/';
}

function extractSeededBlogItems(html: string): BlogListItem[] {
  const $ = cheerio.load(html, null, false);
  const items: BlogListItem[] = [];

  $('.blog-featured, .blog-card').each((_, el) => {
    const node = $(el);
    const isFeatured = node.hasClass('blog-featured');
    const rawHref =
      node.find('h3 a[href]').first().attr('href') ||
      node.find('a[href]').first().attr('href') ||
      '';
    const route = normalizeBlogRoute(rawHref);
    if (!route) return;

    const title = node.find('h3').first().text().trim();
    const excerpt = node.find('p').first().text().trim();
    const featuredImage = node.find('img').first().attr('src') || '';
    const metaSpans = node
      .find('.blog-card__meta span')
      .map((__, span) => $(span).text().trim())
      .get();

    let category = 'Movers';
    let readTime = '3 min read';
    let publishedDate = '';

    if (isFeatured) {
      category = metaSpans[1] || metaSpans[0] || 'Movers';
      const footerRaw = node.find('.blog-featured__footer > span').first().text().trim();
      if (footerRaw) {
        const parts = footerRaw.split('·').map((s) => s.trim());
        readTime = parts[0] || readTime;
        publishedDate = parts[1] || '';
      }
    } else {
      category = metaSpans[0] || 'Moving tips';
      const readRaw = metaSpans[1] || '';
      if (readRaw) {
        const parts = readRaw.split('·').map((s) => s.trim());
        readTime = parts[0] || readTime;
        publishedDate = parts[1] || '';
      }
    }

    items.push({
      route,
      title,
      excerpt,
      featuredImage,
      category,
      readTime,
      publishedDate,
      updatedDate: '',
      viewCount: 0,
    });
  });

  return items;
}

function getPaginationTokens(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const tokens: Array<number | 'ellipsis'> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) tokens.push('ellipsis');
  for (let p = windowStart; p <= windowEnd; p += 1) {
    tokens.push(p);
  }
  if (windowEnd < totalPages - 1) tokens.push('ellipsis');
  tokens.push(totalPages);
  return tokens;
}

function buildBlogPaginationHtml(
  currentPage: number,
  totalPages: number,
  category?: string
): string {
  const parts: string[] = [];

  if (currentPage > 1) {
    const prevHref = escapeHtmlAttr(buildBlogListingHref(currentPage - 1, category));
    parts.push(`<a href="${prevHref}" aria-label="Previous page">← Previous</a>`);
  }

  for (const token of getPaginationTokens(currentPage, totalPages)) {
    if (token === 'ellipsis') {
      parts.push('<span class="blog-pagination__ellipsis" aria-hidden="true">…</span>');
    } else if (token === currentPage) {
      parts.push(`<span class="is-current" aria-current="page">${token}</span>`);
    } else {
      const pageHref = escapeHtmlAttr(buildBlogListingHref(token, category));
      parts.push(`<a href="${pageHref}">${token}</a>`);
    }
  }

  if (currentPage < totalPages) {
    const nextHref = escapeHtmlAttr(buildBlogListingHref(currentPage + 1, category));
    parts.push(`<a href="${nextHref}" aria-label="Next page">Next →</a>`);
  }

  return parts.join('\n');
}

export async function getBlogPage(searchParams: {
  page?: string;
  category?: string;
}): Promise<CompiledPage | null> {
  const basePage = (await getPageBySlug('blog')) || (await getPageBySlug('blog__page_1'));
  if (!basePage) return null;

  const cachedSeeded = globalThis.__blogSeededCache;
  let seededMap: Map<string, BlogListItem>;
  if (cachedSeeded && cachedSeeded.expiresAt > Date.now()) {
    seededMap = cachedSeeded.value;
  } else {
    const [snapshotP2, snapshotP3] = await Promise.all([
      getPageBySlug('blog__page_2'),
      getPageBySlug('blog__page_3'),
    ]);
    seededMap = new Map<string, BlogListItem>();
    for (const html of [basePage.contentHtml, snapshotP2?.contentHtml || '', snapshotP3?.contentHtml || '']) {
      if (!html) continue;
      for (const item of extractSeededBlogItems(html)) {
        if (!seededMap.has(item.route)) {
          seededMap.set(item.route, item);
        }
      }
    }
    globalThis.__blogSeededCache = {
      value: seededMap,
      expiresAt: Date.now() + CRAWL_CACHE_TTL_MS,
    };
  }

  const [allRoutes, dynamicPosts] = await Promise.all([
    getAllRoutes(false),
    getDynamicBlogPosts(),
  ]);

  const publishedSet = new Set(allRoutes.map((r) => r.route));
  const viewsByRoute = new Map<string, number>();
  const lastmodByRoute = new Map<string, string>();
  for (const r of allRoutes) {
    viewsByRoute.set(r.route, r.viewCount ?? 0);
    lastmodByRoute.set(r.route, r.lastmod || '');
  }

  const dynamicByRoute = new Map<string, CompiledPage>();
  for (const post of dynamicPosts) {
    dynamicByRoute.set(post.route, post);
  }

  const newPosts: BlogListItem[] = [];
  for (const post of dynamicPosts) {
    if (seededMap.has(post.route)) continue;
    const meta = post.seo?.blogMeta;
    const rawOgImage = post.seo?.openGraph?.['og:image'];
    const fallbackOgImage = Array.isArray(rawOgImage) ? rawOgImage[0] : rawOgImage;
    const dates = resolveBlogDates({
      publishedDate: meta?.publishedDate,
      updatedDate: meta?.updatedDate,
      lastmod: post.lastmod || lastmodByRoute.get(post.route),
      jsonLd: post.seo?.jsonLd,
    });
    newPosts.push({
      route: post.route,
      title: meta?.title || post.seo?.title || post.slug,
      excerpt: meta?.excerpt || post.seo?.description || '',
      featuredImage: meta?.featuredImage || fallbackOgImage || '',
      category: meta?.blogCategory || 'Movers',
      readTime: meta?.readTime || '3 min read',
      publishedDate: dates.publishedLabel || dates.publishedIso,
      updatedDate: dates.updatedLabel || dates.updatedIso,
      viewCount: viewsByRoute.get(post.route) ?? post.viewCount ?? 0,
    });
  }

  const seededItems: BlogListItem[] = [];
  for (const item of seededMap.values()) {
    if (publishedSet.size > 0 && !publishedSet.has(item.route)) {
      continue;
    }
    const edited = dynamicByRoute.get(item.route);
    const meta = edited?.seo?.blogMeta;
    const dates = resolveBlogDates({
      publishedDate: meta?.publishedDate || item.publishedDate,
      updatedDate: meta?.updatedDate,
      lastmod: edited?.lastmod || lastmodByRoute.get(item.route),
      jsonLd: edited?.seo?.jsonLd,
    });
    seededItems.push({
      route: item.route,
      title: meta?.title || item.title,
      excerpt: meta?.excerpt || item.excerpt,
      featuredImage: meta?.featuredImage || item.featuredImage,
      category: meta?.blogCategory || item.category,
      readTime: meta?.readTime || item.readTime,
      publishedDate: dates.publishedLabel || dates.publishedIso,
      updatedDate: dates.updatedLabel || dates.updatedIso,
      viewCount: viewsByRoute.get(item.route) ?? edited?.viewCount ?? 0,
    });
  }

  const allPosts = [...newPosts, ...seededItems];

  // Collect distinct categories cleanly
  const categoryMap = new Map<string, string>();
  for (const post of allPosts) {
    const cleanCat = (post.category || '').trim();
    if (!cleanCat) continue;
    const lower = cleanCat.toLowerCase();
    if (!categoryMap.has(lower)) {
      categoryMap.set(lower, cleanCat);
    }
  }

  const requestedCategoryRaw = (searchParams.category || '').trim();
  const requestedCategoryLower = requestedCategoryRaw.toLowerCase();
  const activeCategory =
    requestedCategoryRaw && requestedCategoryLower !== 'all'
      ? categoryMap.get(requestedCategoryLower) || requestedCategoryRaw
      : '';

  const filteredPosts = activeCategory
    ? allPosts.filter((p) => p.category.toLowerCase() === activeCategory.toLowerCase())
    : allPosts;

  const PAGE_SIZE = 9;
  const totalPosts = filteredPosts.length;
  const totalPages = Math.max(1, Math.ceil(totalPosts / PAGE_SIZE));
  const parsedPage = Number.parseInt(searchParams.page || '1', 10);
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.min(parsedPage, totalPages) : 1;

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filteredPosts.slice(startIndex, startIndex + PAGE_SIZE);

  const $ = cheerio.load(basePage.contentHtml, null, false);

  // Update hero practical guides count
  const statsStrong = $('.blog-hero__stats strong').first();
  if (statsStrong.length) {
    statsStrong.text(String(totalPosts));
  }

  // Rebuild category navigation dynamically
  const categoryNav = $('.blog-category-nav').first();
  if (categoryNav.length) {
    const navLinks: string[] = [
      `<a class="${activeCategory ? '' : 'is-active'}" href="/blog/">All</a>`,
    ];
    for (const catName of categoryMap.values()) {
      const isCurrentCat = activeCategory.toLowerCase() === catName.toLowerCase();
      const catHref = escapeHtmlAttr(buildBlogListingHref(1, catName));
      navLinks.push(
        `<a class="${isCurrentCat ? 'is-active' : ''}" href="${catHref}">${escapeHtmlAttr(catName)}</a>`
      );
    }
    categoryNav.html(navLinks.join('\n'));
  }

  const listingContainer = $('.blog-listing .home-container').first();
  const toolbarEl = $('.blog-listing__toolbar').first();
  $('.blog-featured, .blog-empty').remove();

  const existingGrid = $('.blog-grid').first();
  const existingPagination = $('.blog-pagination').first();

  if (pageItems.length === 0) {
    existingGrid.remove();
    existingPagination.remove();
    const emptyMarkup = `<div class="blog-empty">
      <h2>No articles found</h2>
      <p>There are no published guides in this category right now.</p>
      <a href="/blog/">View all articles</a>
    </div>`;
    if (toolbarEl.length) {
      toolbarEl.after(emptyMarkup);
    } else {
      listingContainer.append(emptyMarkup);
    }
  } else {
    let cardsForGrid = pageItems;
    if (currentPage === 1) {
      const featuredHtml = buildBlogFeaturedHtml(pageItems[0]);
      if (toolbarEl.length) {
        toolbarEl.after(featuredHtml);
      } else {
        listingContainer.prepend(featuredHtml);
      }
      cardsForGrid = pageItems.slice(1);
    }

    if (cardsForGrid.length > 0) {
      const cardsMarkup = cardsForGrid.map((item) => buildBlogCardHtml(item)).join('\n');
      if (existingGrid.length) {
        existingGrid.html(cardsMarkup);
      } else {
        const gridMarkup = `<div class="blog-grid">${cardsMarkup}</div>`;
        const anchor = $('.blog-featured').first();
        if (anchor.length) {
          anchor.after(gridMarkup);
        } else if (toolbarEl.length) {
          toolbarEl.after(gridMarkup);
        } else {
          listingContainer.append(gridMarkup);
        }
      }
    } else {
      existingGrid.remove();
    }

    if (totalPages > 1) {
      const paginationHtml = buildBlogPaginationHtml(
        currentPage,
        totalPages,
        activeCategory || undefined
      );
      if (existingPagination.length) {
        existingPagination.html(paginationHtml);
      } else {
        listingContainer.append(
          `<nav class="blog-pagination" aria-label="Blog pagination">${paginationHtml}</nav>`
        );
      }
    } else {
      existingPagination.remove();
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
    invalidatePageCaches();
    return { storage: 'mysql', page };
  }

  invalidatePageCaches();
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
    invalidatePageCaches();
    return { storage: 'mysql' };
  }

  invalidatePageCaches();
  return { storage: 'local' };
}

export function enrichBlogPostPage(page: CompiledPage): CompiledPage {
  const looksLikeBlogPost =
    page.category === 'blog-post' || page.contentHtml.includes('blog-post__header');
  if (!looksLikeBlogPost) return page;

  const { publishedIso, publishedLabel, updatedIso, updatedLabel } = resolveBlogDates({
    publishedDate: page.seo?.blogMeta?.publishedDate,
    updatedDate: page.seo?.blogMeta?.updatedDate,
    lastmod: page.lastmod,
    jsonLd: page.seo?.jsonLd,
  });

  if (!publishedLabel && !updatedLabel) return page;

  const $ = cheerio.load(page.contentHtml, null, false);
  const metaEl = $('.blog-post__header .blog-card__meta').first();
  if (!metaEl.length) return page;

  metaEl.find('.blog-post__date').remove();

  // Strip inline "· Date" suffix from read-time span if we are rendering dedicated date pills
  const readSpan = metaEl.find('span').eq(1);
  if (readSpan.length && readSpan.text().includes('·')) {
    readSpan.text(readSpan.text().split('·')[0].trim());
  }

  const dateNodes: string[] = [];
  if (publishedLabel) {
    dateNodes.push(
      `<time class="blog-post__date"${publishedIso ? ` datetime="${escapeHtmlAttr(publishedIso)}"` : ''}>Posted: ${escapeHtmlAttr(publishedLabel)}</time>`
    );
  }
  if (updatedLabel) {
    dateNodes.push(
      `<time class="blog-post__date is-updated"${updatedIso ? ` datetime="${escapeHtmlAttr(updatedIso)}"` : ''}>Updated: ${escapeHtmlAttr(updatedLabel)}</time>`
    );
  }

  const viewBadge = metaEl.find('.blog-view-count').first();
  if (viewBadge.length) {
    viewBadge.before(dateNodes.join('\n'));
  } else {
    metaEl.append(dateNodes.join('\n'));
  }

  return {
    ...page,
    contentHtml: $.html(),
  };
}

export function extractHeroImageUrl(contentHtml: string): string | null {
  if (!contentHtml) return null;
  const match = contentHtml.match(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/i);
  if (!match || !match[1] || match[1].startsWith('data:')) return null;
  return match[1];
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

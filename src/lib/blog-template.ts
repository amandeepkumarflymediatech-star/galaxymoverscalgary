import * as cheerio from 'cheerio';
import { buildFaqSectionHtml, type FaqItem } from '@/lib/faq';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface BlogPostInput {
  title: string;
  slug: string;
  category?: string;
  readTime?: string;
  featuredImage?: string;
  excerpt: string;
  bodyHtml: string;
  publishedDate?: string;
  faqItems?: FaqItem[];
  faqHeading?: string;
  showFaqSection?: boolean;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function extractBlogMetaFromHtml(
  contentHtml: string,
  fallbackTitle = '',
  fallbackDesc = ''
) {
  const $ = cheerio.load(contentHtml || '', null, false);
  const h1 = $('h1').first().text().trim() || fallbackTitle;
  const metaSpans = $('.blog-card__meta span')
    .map((_, el) => $(el).text().trim())
    .get();
  const blogCategory = metaSpans[0] || 'Movers';
  const readTimeRaw = metaSpans[1] || '3 min read';
  const [readTimePart, datePart] = readTimeRaw.split('·').map((s) => s.trim());

  const featuredImage =
    $('.blog-post__featured-image').first().attr('src') ||
    $('.blog-post__main img').first().attr('src') ||
    '';
  const excerpt = $('.blog-post__excerpt').first().text().trim() || fallbackDesc;
  const richContent = $('.blog-rich-content').first();
  const bodyHtml = richContent.length ? richContent.html()?.trim() || '' : contentHtml;

  return {
    title: h1,
    blogCategory,
    readTime: readTimePart || '3 min read',
    publishedDate: datePart || '',
    featuredImage,
    excerpt,
    bodyHtml,
  };
}

export function buildBlogPostHtml(input: BlogPostInput): string {
  const safeTitle = escapeHtml(input.title);
  const safeCategory = escapeHtml(input.category || 'Moving tips');
  const safeReadTime = escapeHtml(input.readTime || '3 min read');
  const safeExcerpt = escapeHtml(input.excerpt || '');
  const safeDate = input.publishedDate ? escapeHtml(input.publishedDate) : '';
  const imageBlock = input.featuredImage
    ? `<img class="blog-post__featured-image" src="${escapeHtml(input.featuredImage)}" alt="${safeTitle}">`
    : '';
  const faqBlock =
    input.showFaqSection !== false && input.faqItems?.length
      ? buildFaqSectionHtml(input.faqItems, input.faqHeading)
      : '';

  return `<main class="blog-page blog-post-page">
    <article class="blog-post">
        <header class="blog-post__header">
            <div class="home-container">
                <a class="blog-post__back" href="/blog/">← Back to blog</a>
                <p class="blog-post__label">Practical moving guide</p>
                <div class="blog-card__meta">
                    <span>${safeCategory}</span>
                    <span>${safeReadTime}${safeDate ? ` · ${safeDate}` : ''}</span>
                </div>
                <h1>${safeTitle}</h1>
                ${safeExcerpt ? `<p class="blog-post__excerpt">${safeExcerpt}</p>` : ''}
            </div>
        </header>
        <div class="blog-post__layout home-container">
            <div class="blog-post__main">
                ${imageBlock}
                <div class="blog-rich-content">
                    ${input.bodyHtml}
                </div>
                ${faqBlock}
            </div>
            <aside class="blog-post__aside">
                <div class="blog-post__aside-card">
                    <span class="eyebrow">Planning a move?</span>
                    <h2>Talk with a local moving team.</h2>
                    <p>Tell us what you are moving and we will help you plan the next step.</p>
                    <a href="/get-a-free-quote/" class="blog-post__aside-link">Request a free quote <span aria-hidden="true">↗</span></a>
                    <a href="tel:4036189052" class="blog-post__aside-phone">403-618-9052</a>
                </div>
            </aside>
        </div>
    </article>
</main>`;
}

export function buildBlogFeaturedHtml(input: {
  route: string;
  title: string;
  excerpt: string;
  featuredImage?: string;
  category?: string;
  readTime?: string;
  publishedDate?: string;
  viewCount?: number;
}): string {
  const safeRoute = escapeHtml(input.route);
  const safeTitle = escapeHtml(input.title);
  const safeExcerpt = escapeHtml(input.excerpt);
  const safeCategory = escapeHtml(input.category || 'Movers');
  const safeReadTime = escapeHtml(input.readTime || '3 min read');
  const safeDate = escapeHtml(input.publishedDate || '');
  const views = input.viewCount ?? 0;

  const imageMarkup = input.featuredImage
    ? `<img src="${escapeHtml(input.featuredImage)}" alt="${safeTitle}">`
    : `<img src="/images/hero/hero-moving-truck.png" alt="${safeTitle}">`;

  return `<article class="blog-featured">
    <a class="blog-featured__image" href="${safeRoute}">
        ${imageMarkup}
    </a>
    <div class="blog-featured__body">
        <div class="blog-card__meta">
            <span>Featured guide</span>
            <span>${safeCategory}</span>
            <span class="blog-view-count">${views} ${views === 1 ? 'view' : 'views'}</span>
        </div>
        <h3><a href="${safeRoute}">${safeTitle}</a></h3>
        <p>${safeExcerpt}</p>
        <div class="blog-featured__footer">
            <span>${safeReadTime}${safeDate ? ` · ${safeDate}` : ''}</span>
            <a class="blog-card__link" href="${safeRoute}">Open guide <span aria-hidden="true">↗</span></a>
        </div>
    </div>
</article>`;
}

export function buildBlogCardHtml(input: {
  route: string;
  title: string;
  excerpt: string;
  featuredImage?: string;
  category?: string;
  readTime?: string;
  publishedDate?: string;
  viewCount?: number;
}): string {
  const safeRoute = escapeHtml(input.route);
  const safeTitle = escapeHtml(input.title);
  const safeExcerpt = escapeHtml(input.excerpt);
  const safeCategory = escapeHtml(input.category || 'Movers');
  const safeReadTime = escapeHtml(input.readTime || '3 min read');
  const safeDate = escapeHtml(input.publishedDate || '');
  const views = input.viewCount ?? 0;

  const imageMarkup = input.featuredImage
    ? `<img src="${escapeHtml(input.featuredImage)}" alt="${safeTitle}" loading="lazy">`
    : `<img src="/images/hero/hero-moving-truck.png" alt="${safeTitle}" loading="lazy">`;

  return `<article class="blog-card">
    <a class="blog-card__image" href="${safeRoute}">
        ${imageMarkup}
    </a>
    <div class="blog-card__body">
        <div class="blog-card__meta">
            <span>${safeCategory}</span>
            <span>${safeReadTime}${safeDate ? ` · ${safeDate}` : ''}</span>
            <span class="blog-view-count">${views} ${views === 1 ? 'view' : 'views'}</span>
        </div>
        <h3><a href="${safeRoute}">${safeTitle}</a></h3>
        <p>${safeExcerpt}</p>
        <a class="blog-card__link" href="${safeRoute}">Read article <span aria-hidden="true">↗</span></a>
    </div>
</article>`;
}

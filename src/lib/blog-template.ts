import * as cheerio from 'cheerio';
import { formatBlogDate, toIsoDateString } from '@/lib/blog-dates';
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
  updatedDate?: string;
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

  const postedEl = $('.blog-post__date:not(.is-updated)').first();
  const updatedEl = $('.blog-post__date.is-updated').first();
  const extractedPosted =
    postedEl.attr('datetime') ||
    postedEl.text().replace(/^Posted:\s*/i, '').trim() ||
    datePart ||
    '';
  const extractedUpdated =
    updatedEl.attr('datetime') ||
    updatedEl.text().replace(/^Updated:\s*/i, '').trim() ||
    '';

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
    publishedDate: extractedPosted,
    updatedDate: extractedUpdated,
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
  const pubIso = toIsoDateString(input.publishedDate);
  const pubLabel = formatBlogDate(input.publishedDate);
  const updIso = toIsoDateString(input.updatedDate);
  const updLabel = formatBlogDate(input.updatedDate);

  const postedTimeHtml = pubLabel
    ? `<time class="blog-post__date"${pubIso ? ` datetime="${escapeHtml(pubIso)}"` : ''}>Posted: ${escapeHtml(pubLabel)}</time>`
    : '';
  const updatedTimeHtml = updLabel
    ? `<time class="blog-post__date is-updated"${updIso ? ` datetime="${escapeHtml(updIso)}"` : ''}>Updated: ${escapeHtml(updLabel)}</time>`
    : '';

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
                    <span>${safeReadTime}</span>
                    ${postedTimeHtml}
                    ${updatedTimeHtml}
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
  updatedDate?: string;
  viewCount?: number;
}): string {
  const safeRoute = escapeHtml(input.route);
  const safeTitle = escapeHtml(input.title);
  const safeExcerpt = escapeHtml(input.excerpt);
  const safeCategory = escapeHtml(input.category || 'Movers');
  const safeReadTime = escapeHtml(input.readTime || '3 min read');
  const pubIso = toIsoDateString(input.publishedDate);
  const pubLabel = formatBlogDate(input.publishedDate);
  const updIso = toIsoDateString(input.updatedDate);
  const updLabel = formatBlogDate(input.updatedDate);
  const views = input.viewCount ?? 0;

  const dateSegments: string[] = [`<span>${safeReadTime}</span>`];
  if (pubLabel) {
    dateSegments.push(
      `<span class="blog-date-pill">Posted <time${pubIso ? ` datetime="${escapeHtml(pubIso)}"` : ''}>${escapeHtml(pubLabel)}</time></span>`
    );
  }
  if (updLabel) {
    dateSegments.push(
      `<span class="blog-date-pill is-updated">Updated <time${updIso ? ` datetime="${escapeHtml(updIso)}"` : ''}>${escapeHtml(updLabel)}</time></span>`
    );
  }

  const imageMarkup = input.featuredImage
    ? `<img src="${escapeHtml(input.featuredImage)}" alt="${safeTitle}" width="1280" height="720" decoding="async" fetchpriority="high">`
    : `<img src="/images/hero/hero-moving-truck.webp" alt="${safeTitle}" width="1024" height="1024" decoding="async" fetchpriority="high">`;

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
            <div class="blog-featured__dates">
                ${dateSegments.join('\n                ')}
            </div>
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
  updatedDate?: string;
  viewCount?: number;
}): string {
  const safeRoute = escapeHtml(input.route);
  const safeTitle = escapeHtml(input.title);
  const safeExcerpt = escapeHtml(input.excerpt);
  const safeCategory = escapeHtml(input.category || 'Movers');
  const safeReadTime = escapeHtml(input.readTime || '3 min read');
  const pubIso = toIsoDateString(input.publishedDate);
  const pubLabel = formatBlogDate(input.publishedDate);
  const updIso = toIsoDateString(input.updatedDate);
  const updLabel = formatBlogDate(input.updatedDate);
  const views = input.viewCount ?? 0;

  const dateRows: string[] = [];
  if (pubLabel) {
    dateRows.push(
      `<span><strong>Posted:</strong> <time${pubIso ? ` datetime="${escapeHtml(pubIso)}"` : ''}>${escapeHtml(pubLabel)}</time></span>`
    );
  }
  if (updLabel) {
    dateRows.push(
      `<span><strong>Updated:</strong> <time${updIso ? ` datetime="${escapeHtml(updIso)}"` : ''}>${escapeHtml(updLabel)}</time></span>`
    );
  }
  const datesBlock =
    dateRows.length > 0 ? `<div class="blog-card__dates">${dateRows.join('')}</div>` : '';

  const imageMarkup = input.featuredImage
    ? `<img src="${escapeHtml(input.featuredImage)}" alt="${safeTitle}" width="1280" height="720" loading="lazy" decoding="async">`
    : `<img src="/images/hero/hero-moving-truck.webp" alt="${safeTitle}" width="1024" height="1024" loading="lazy" decoding="async">`;

  return `<article class="blog-card">
    <a class="blog-card__image" href="${safeRoute}">
        ${imageMarkup}
    </a>
    <div class="blog-card__body">
        <div class="blog-card__meta">
            <span>${safeCategory}</span>
            <span>${safeReadTime}</span>
            <span class="blog-view-count">${views} ${views === 1 ? 'view' : 'views'}</span>
        </div>
        <h3><a href="${safeRoute}">${safeTitle}</a></h3>
        <p>${safeExcerpt}</p>
        ${datesBlock}
        <a class="blog-card__link" href="${safeRoute}">Read article <span aria-hidden="true">↗</span></a>
    </div>
</article>`;
}

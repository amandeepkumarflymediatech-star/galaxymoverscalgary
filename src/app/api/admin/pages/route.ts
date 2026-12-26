import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { formatBlogDate, resolveBlogDates, toIsoDateString } from '@/lib/blog-dates';
import { buildBlogPostHtml, slugify } from '@/lib/blog-template';
import { extractFaqFromJsonLd } from '@/lib/faq';
import { getAllRoutes, getPageBySlug, upsertPageRecord, type PageSeo } from '@/lib/pages';

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || '';
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const includeFaqCount = searchParams.get('includeFaqCount') === '1';

  const routes = await getAllRoutes(true);
  const filtered = routes.filter((r) => {
    if (category && category !== 'all') {
      if (category === 'blog-post') {
        const isBlogPost =
          r.category === 'blog-post' ||
          (!r.category &&
            !r.route.startsWith('/blog/') &&
            !r.route.startsWith('/movers-in-') &&
            !r.route.endsWith('-movers/'));
        if (!isBlogPost && r.category !== 'blog-post') return false;
      } else if (r.category && r.category !== category) {
        return false;
      }
    }
    if (q) {
      return (
        r.route.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const needDetails = includeFaqCount || category === 'blog-post';
  if (!needDetails) {
    return NextResponse.json({ ok: true, pages: filtered });
  }

  const enriched = await Promise.all(
    filtered.map(async (item) => {
      const full = await getPageBySlug(item.slug, true);
      const dates = full
        ? resolveBlogDates({
            publishedDate: full.seo?.blogMeta?.publishedDate,
            updatedDate: full.seo?.blogMeta?.updatedDate,
            lastmod: full.lastmod,
            jsonLd: full.seo?.jsonLd,
          })
        : null;
      const faqCount =
        includeFaqCount && full ? extractFaqFromJsonLd(full.seo?.jsonLd).length : 0;
      const hasHtmlFaq =
        includeFaqCount && full
          ? /faq-item|faq-question|faq-list/i.test(full.contentHtml || '')
          : false;
      return {
        ...item,
        publishedDate: dates?.publishedIso || item.lastmod || null,
        ...(includeFaqCount ? { faqCount, hasHtmlFaq } : {}),
      };
    })
  );

  return NextResponse.json({ ok: true, pages: enriched });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      mode?: 'blog' | 'page';
      category?: string;
      title: string;
      slug?: string;
      blogCategory?: string;
      readTime?: string;
      featuredImage?: string;
      excerpt?: string;
      bodyHtml?: string;
      contentHtml?: string;
      pageCss?: string[];
      pageJs?: string[];
      isPublished?: boolean;
      seo?: Partial<PageSeo>;
    };

    const rawTitle = (body.title || '').trim();
    if (!rawTitle) {
      return NextResponse.json({ ok: false, error: 'Title is required.' }, { status: 400 });
    }

    const cleanSlug = slugify(body.slug || rawTitle);
    if (!cleanSlug) {
      return NextResponse.json({ ok: false, error: 'Valid URL slug is required.' }, { status: 400 });
    }

    const existing = await getPageBySlug(cleanSlug, true);
    if (existing) {
      return NextResponse.json(
        { ok: false, error: `A page with slug "/${cleanSlug}/" already exists.` },
        { status: 409 }
      );
    }

    const route = `/${cleanSlug}/`;
    const canonical = body.seo?.canonical || `https://galaxymoverscalgary.ca${route}`;
    const today = new Date().toISOString().slice(0, 10);
    const requestedPublishedIso = toIsoDateString(body.seo?.blogMeta?.publishedDate) || today;
    const publishedLabel = formatBlogDate(requestedPublishedIso);
    const updatedLabel = formatBlogDate(today);

    const isBlog = body.mode !== 'page';
    const contentHtml = isBlog
      ? buildBlogPostHtml({
          title: rawTitle,
          slug: cleanSlug,
          category: body.blogCategory || 'Movers',
          readTime: body.readTime || '3 min read',
          featuredImage: body.featuredImage || '',
          excerpt: body.excerpt || '',
          bodyHtml: body.bodyHtml || '',
          publishedDate: publishedLabel,
          updatedDate: updatedLabel,
          faqItems: body.seo?.blogMeta?.faqItems,
          faqHeading: body.seo?.blogMeta?.faqHeading,
          showFaqSection: body.seo?.blogMeta?.showFaqSection,
        })
      : body.contentHtml || '';

    const metaTitle = body.seo?.title?.trim() || `${rawTitle} | Galaxy Movers Calgary`;
    const metaDesc = body.seo?.description?.trim() || body.excerpt?.trim() || rawTitle;
    const ogImage =
      (typeof body.seo?.openGraph?.image === 'string' && body.seo.openGraph.image) ||
      (body.featuredImage
        ? body.featuredImage.startsWith('http')
          ? body.featuredImage
          : `https://galaxymoverscalgary.ca${body.featuredImage}`
        : 'https://galaxymoverscalgary.ca/images/hero/hero-professional-mover.webp');

    const baseSchemaBlock: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': isBlog ? 'BlogPosting' : 'WebPage',
      headline: metaTitle,
      description: metaDesc,
      url: canonical,
      image: ogImage,
      datePublished: requestedPublishedIso,
      dateModified: today,
      publisher: {
        '@type': 'Organization',
        name: 'Galaxy Movers Calgary',
        url: 'https://galaxymoverscalgary.ca/',
      },
    };

    const incomingJsonLd = Array.isArray(body.seo?.jsonLd) ? body.seo.jsonLd : [];
    const hasPrimarySchema = incomingJsonLd.some(
      (b) => b && typeof b === 'object' && b['@type'] !== 'FAQPage'
    );
    const defaultJsonLd: Array<Record<string, unknown>> =
      incomingJsonLd.length === 0
        ? [baseSchemaBlock]
        : hasPrimarySchema
          ? incomingJsonLd
          : [baseSchemaBlock, ...incomingJsonLd];

    const seo: PageSeo = {
      lang: 'en-CA',
      title: metaTitle,
      description: metaDesc,
      keywords: body.seo?.keywords ?? null,
      robots: body.seo?.robots || 'index, follow',
      canonical,
      openGraph: {
        type: isBlog ? 'article' : 'website',
        url: canonical,
        site_name: 'Galaxy Movers Calgary',
        title: (body.seo?.openGraph?.title as string) || metaTitle,
        description: (body.seo?.openGraph?.description as string) || metaDesc,
        image: ogImage,
        locale: 'en_CA',
      },
      twitter: {
        card: 'summary_large_image',
        title: body.seo?.twitter?.title || metaTitle,
        description: body.seo?.twitter?.description || metaDesc,
        image: body.seo?.twitter?.image || ogImage,
      },
      otherMeta: [],
      icons: [
        {
          rel: 'icon',
          href: '/images/logo/galaxy-movers-logo.png',
          type: 'image/png',
          sizes: null,
          localPath: '/images/logo/galaxy-movers-logo.png',
        },
      ],
      jsonLd: defaultJsonLd,
      ...(isBlog
        ? {
            blogMeta: {
              title: rawTitle,
              excerpt: body.excerpt || metaDesc,
              featuredImage: body.featuredImage || '',
              blogCategory: body.blogCategory || 'Movers',
              readTime: body.readTime || '3 min read',
              publishedDate: publishedLabel,
              updatedDate: updatedLabel,
              bodyHtml: body.bodyHtml || '',
              faqItems: body.seo?.blogMeta?.faqItems || [],
              faqHeading: body.seo?.blogMeta?.faqHeading || 'Frequently Asked Questions',
              showFaqSection: body.seo?.blogMeta?.showFaqSection !== false,
            },
          }
        : {}),
    };

    const result = await upsertPageRecord({
      route,
      slug: cleanSlug,
      lastmod: today,
      category: isBlog ? 'blog-post' : body.category || 'general',
      isPublished: body.isPublished !== false,
      seo,
      pageCss: body.pageCss || [],
      pageJs: body.pageJs || [],
      contentHtml,
    });

    revalidatePath(route);
    revalidatePath('/blog/');
    revalidatePath('/sitemap.xml');
    revalidatePath('/robots.txt');
    revalidatePath('/llms.txt');
    revalidatePath('/llms.text');

    return NextResponse.json({
      ok: true,
      storage: result.storage,
      page: result.page,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}

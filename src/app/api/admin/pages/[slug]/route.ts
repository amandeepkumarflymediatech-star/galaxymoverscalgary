import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import {
  formatBlogDate,
  resolveBlogDates,
  toIsoDateString,
  upsertBlogPostingDatesInJsonLd,
} from '@/lib/blog-dates';
import { buildBlogPostHtml, extractBlogMetaFromHtml } from '@/lib/blog-template';
import {
  deletePageRecord,
  getPageBySlug,
  upsertPageRecord,
  type PageSeo,
} from '@/lib/pages';

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { slug } = await params;
  const page = await getPageBySlug(slug, true);
  if (!page) {
    return NextResponse.json({ ok: false, error: 'Page not found.' }, { status: 404 });
  }

  if (page.category === 'blog-post') {
    const baseMeta =
      page.seo.blogMeta ||
      extractBlogMetaFromHtml(page.contentHtml, page.seo.title, page.seo.description);
    const resolved = resolveBlogDates({
      publishedDate: baseMeta.publishedDate,
      updatedDate: baseMeta.updatedDate,
      lastmod: page.lastmod,
      jsonLd: page.seo.jsonLd,
    });
    page.seo.blogMeta = {
      ...baseMeta,
      publishedDate: resolved.publishedIso || baseMeta.publishedDate || '',
      updatedDate: resolved.updatedIso || baseMeta.updatedDate || '',
    };
  }

  return NextResponse.json({ ok: true, page });
}

export async function PUT(request: Request, { params }: RouteParams) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { slug } = await params;
    const existing = await getPageBySlug(slug, true);
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Page not found.' }, { status: 404 });
    }

    const body = (await request.json()) as {
      seo?: Partial<PageSeo>;
      contentHtml?: string;
      isPublished?: boolean;
      category?: string;
      rebuildBlogHtml?: boolean;
    };

    const today = new Date().toISOString().slice(0, 10);
    const rawJsonLd = body.seo?.jsonLd ?? existing.seo.jsonLd;
    const rawBlogMeta = body.seo?.blogMeta
      ? { ...(existing.seo.blogMeta || {}), ...body.seo.blogMeta }
      : existing.seo.blogMeta;

    const existingDates = resolveBlogDates({
      publishedDate: existing.seo.blogMeta?.publishedDate,
      updatedDate: existing.seo.blogMeta?.updatedDate,
      lastmod: existing.lastmod,
      jsonLd: existing.seo.jsonLd,
    });

    const publishedIso =
      toIsoDateString(body.seo?.blogMeta?.publishedDate) ||
      existingDates.publishedIso ||
      today;
    const publishedLabel = formatBlogDate(publishedIso);
    const updatedLabel = formatBlogDate(today);

    const syncedJsonLd =
      (body.category || existing.category) === 'blog-post'
        ? upsertBlogPostingDatesInJsonLd(rawJsonLd, publishedIso, today)
        : rawJsonLd;

    const finalBlogMeta = rawBlogMeta
      ? {
          ...rawBlogMeta,
          publishedDate: publishedLabel,
          updatedDate: updatedLabel,
        }
      : rawBlogMeta;

    const mergedSeo: PageSeo = {
      ...existing.seo,
      ...(body.seo || {}),
      openGraph: {
        ...(existing.seo.openGraph || {}),
        ...(body.seo?.openGraph || {}),
      },
      twitter: {
        ...(existing.seo.twitter || {}),
        ...(body.seo?.twitter || {}),
      },
      jsonLd: syncedJsonLd,
      blogMeta: finalBlogMeta,
    };

    let nextContentHtml =
      typeof body.contentHtml === 'string' ? body.contentHtml : existing.contentHtml;

    if (body.rebuildBlogHtml && mergedSeo.blogMeta) {
      nextContentHtml = buildBlogPostHtml({
        title: mergedSeo.blogMeta.title || mergedSeo.title,
        slug: existing.slug,
        category: mergedSeo.blogMeta.blogCategory || 'Movers',
        readTime: mergedSeo.blogMeta.readTime || '3 min read',
        featuredImage: mergedSeo.blogMeta.featuredImage || '',
        excerpt: mergedSeo.blogMeta.excerpt || '',
        bodyHtml: mergedSeo.blogMeta.bodyHtml || '',
        publishedDate: mergedSeo.blogMeta.publishedDate || publishedLabel,
        updatedDate: mergedSeo.blogMeta.updatedDate || updatedLabel,
        faqItems: mergedSeo.blogMeta.faqItems,
        faqHeading: mergedSeo.blogMeta.faqHeading,
        showFaqSection: mergedSeo.blogMeta.showFaqSection,
      });
    }

    const result = await upsertPageRecord({
      route: existing.route,
      slug: existing.slug,
      url: existing.url,
      lastmod: today,
      category: body.category || existing.category,
      isPublished: body.isPublished !== undefined ? body.isPublished : existing.isPublished,
      seo: mergedSeo,
      pageCss: existing.pageCss,
      pageJs: existing.pageJs,
      inlineStyles: existing.inlineStyles,
      hasTurnstile: existing.hasTurnstile,
      contentHtml: nextContentHtml,
    });

    revalidatePath(existing.route);
    revalidatePath('/blog/');
    revalidatePath('/sitemap.xml');
    revalidatePath('/robots.txt');
    revalidatePath('/llms.txt');
    revalidatePath('/llms.text');

    return NextResponse.json({ ok: true, storage: result.storage, page: result.page });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { slug } = await params;
    if (slug === 'index' || slug === 'blog') {
      return NextResponse.json(
        { ok: false, error: 'Core index and blog pages cannot be deleted.' },
        { status: 400 }
      );
    }

    const result = await deletePageRecord(slug);
    revalidatePath(`/${slug}/`);
    revalidatePath('/blog/');
    revalidatePath('/sitemap.xml');
    revalidatePath('/robots.txt');
    revalidatePath('/llms.txt');
    revalidatePath('/llms.text');

    return NextResponse.json({ ok: true, storage: result.storage });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}

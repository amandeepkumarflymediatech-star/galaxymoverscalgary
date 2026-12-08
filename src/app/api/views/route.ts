import { NextResponse } from 'next/server';
import { getPageBySlug, incrementPageViewCount } from '@/lib/pages';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = (searchParams.get('slug') || '').trim();
  if (!slug) {
    return NextResponse.json({ ok: false, error: 'Missing slug' }, { status: 400 });
  }
  const page = await getPageBySlug(slug, false);
  if (!page) {
    return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, slug: page.slug, viewCount: page.viewCount ?? 0 });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { slug?: string };
    const slug = (body.slug || '').trim();
    if (!slug) {
      return NextResponse.json({ ok: false, error: 'Missing slug' }, { status: 400 });
    }
    const viewCount = await incrementPageViewCount(slug);
    return NextResponse.json({ ok: true, slug, viewCount });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}

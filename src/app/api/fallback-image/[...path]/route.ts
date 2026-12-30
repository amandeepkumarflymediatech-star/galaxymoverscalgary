import path from 'node:path';
import { NextResponse } from 'next/server';
import { serveStaticImageWithWebpFallback } from '@/lib/image-serve';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const ALLOWED_TOP_DIRS = new Set(['images', 'assets', 'u can use imae']);

interface RouteParams {
  params: Promise<{ path: string[] }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { path: segments } = await params;
  if (!segments || segments.length < 2) {
    return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
  }

  let topDir = segments[0];
  try {
    topDir = decodeURIComponent(topDir);
  } catch {
    // keep raw
  }

  if (!ALLOWED_TOP_DIRS.has(topDir)) {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  return serveStaticImageWithWebpFallback(PUBLIC_ROOT, segments);
}

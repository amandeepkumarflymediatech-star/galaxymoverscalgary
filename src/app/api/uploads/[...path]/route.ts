import path from 'node:path';
import { NextResponse } from 'next/server';
import { serveStaticImageWithWebpFallback } from '@/lib/image-serve';

const UPLOADS_ROOT = path.resolve(process.cwd(), 'public', 'images', 'uploads');

interface RouteParams {
  params: Promise<{ path: string[] }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { path: segments } = await params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
  }
  return serveStaticImageWithWebpFallback(UPLOADS_ROOT, segments);
}

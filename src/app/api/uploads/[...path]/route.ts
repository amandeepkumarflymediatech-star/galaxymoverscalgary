import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';

const UPLOADS_ROOT = path.resolve(process.cwd(), 'public', 'images', 'uploads');

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
};

interface RouteParams {
  params: Promise<{ path: string[] }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { path: segments } = await params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
  }

  const resolvedPath = path.resolve(UPLOADS_ROOT, ...segments);
  if (!resolvedPath.startsWith(`${UPLOADS_ROOT}${path.sep}`)) {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const contentType = MIME_TYPES[ext];
  if (!contentType) {
    return NextResponse.json({ ok: false, error: 'Unsupported file type' }, { status: 404 });
  }

  try {
    const fileBuffer = await fs.readFile(resolvedPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(fileBuffer.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'File not found' }, { status: 404 });
  }
}

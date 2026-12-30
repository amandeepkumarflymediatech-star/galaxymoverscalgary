import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
};

function getCandidatePaths(resolvedPath: string): string[] {
  const candidates = [resolvedPath];
  const ext = path.extname(resolvedPath).toLowerCase();
  if (['.jpg', '.jpeg', '.png'].includes(ext)) {
    const withoutExt = resolvedPath.slice(0, -ext.length);
    candidates.push(`${withoutExt}.webp`);
    if (withoutExt.toLowerCase().endsWith('.jpg')) {
      candidates.push(`${withoutExt.slice(0, -4)}.webp`);
    }
  }
  return [...new Set(candidates)];
}

export async function serveStaticImageWithWebpFallback(
  rootDir: string,
  segments: string[]
): Promise<NextResponse> {
  const resolvedRoot = path.resolve(rootDir);
  const decodedSegments = segments.map((seg) => {
    try {
      return decodeURIComponent(seg);
    } catch {
      return seg;
    }
  });

  const resolvedPath = path.resolve(resolvedRoot, ...decodedSegments);
  if (!resolvedPath.startsWith(`${resolvedRoot}${path.sep}`)) {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  if (!MIME_TYPES[ext]) {
    return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
  }

  for (const candidate of getCandidatePaths(resolvedPath)) {
    if (!candidate.startsWith(`${resolvedRoot}${path.sep}`)) continue;
    try {
      const fileBuffer = await fs.readFile(candidate);
      const candidateExt = path.extname(candidate).toLowerCase();
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          'Content-Type': MIME_TYPES[candidateExt] || 'application/octet-stream',
          'Content-Length': String(fileBuffer.byteLength),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch {
      // Try next candidate
    }
  }

  return NextResponse.json({ ok: false, error: 'File not found' }, { status: 404 });
}

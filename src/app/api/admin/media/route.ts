import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';

const IMAGES_DIR = path.join(process.cwd(), 'public', 'images');
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);

interface MediaItem {
  name: string;
  url: string;
  folder: string;
  bytes: number;
  isUpload: boolean;
}

async function scanImages(dir: string, relBase = ''): Promise<MediaItem[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results: MediaItem[] = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      results.push(...(await scanImages(full, rel)));
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (!IMAGE_EXTS.has(ext)) continue;
      const stat = await fs.stat(full);
      results.push({
        name: entry.name,
        url: `/images/${rel}`,
        folder: relBase || 'root',
        bytes: stat.size,
        isUpload: rel.startsWith('uploads/'),
      });
    }
  }
  return results;
}

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const folder = searchParams.get('folder') || 'all';

    let items = await scanImages(IMAGES_DIR);
    if (folder !== 'all') {
      items = items.filter((item) =>
        folder === 'uploads' ? item.isUpload : item.folder.startsWith(folder)
      );
    }
    if (q) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) || item.url.toLowerCase().includes(q)
      );
    }

    items.sort((a, b) => Number(b.isUpload) - Number(a.isUpload) || a.url.localeCompare(b.url));
    return NextResponse.json({ ok: true, items, total: items.length });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const urlPath = searchParams.get('url') || '';
  if (!urlPath.startsWith('/images/uploads/')) {
    return NextResponse.json(
      { ok: false, error: 'Only uploaded images in /images/uploads/ can be deleted.' },
      { status: 400 }
    );
  }

  const rel = urlPath.replace(/^\/+/, '');
  const full = path.resolve(process.cwd(), 'public', rel);
  const uploadsRoot = path.resolve(process.cwd(), 'public', 'images', 'uploads');
  if (!full.startsWith(uploadsRoot)) {
    return NextResponse.json({ ok: false, error: 'Invalid path.' }, { status: 400 });
  }

  try {
    await fs.unlink(full);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'File not found.' }, { status: 404 });
  }
}

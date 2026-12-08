import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'No image file provided.' }, { status: 400 });
    }

    const ext = path.extname(file.name || '').toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { ok: false, error: 'Only .jpg, .jpeg, .png, .webp, and .gif images are supported.' },
        { status: 400 }
      );
    }

    const maxMb = Number(process.env.MAX_UPLOAD_MB || 10);
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length > maxMb * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: `Image must be smaller than ${maxMb} MB.` },
        { status: 400 }
      );
    }

    const rawFolder = formData.get('folder');
    const safeFolder = rawFolder === 'seo' ? 'seo' : 'blog';
    const filename = `${crypto.randomBytes(12).toString('hex')}${ext}`;
    const uploadDir = path.join(process.cwd(), 'public', 'images', 'uploads', safeFolder);
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), bytes);

    return NextResponse.json({
      ok: true,
      url: `/images/uploads/${safeFolder}/${filename}`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}

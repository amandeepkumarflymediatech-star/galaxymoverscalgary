import { NextResponse } from 'next/server';
import { getDynamicRobotsTxt } from '@/lib/crawl-files';

export const dynamic = 'force-dynamic';

export async function GET() {
  const content = await getDynamicRobotsTxt();
  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store, must-revalidate',
    },
  });
}

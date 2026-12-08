import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { buildDefaultLlmsTxt, buildDefaultRobotsTxt } from '@/lib/crawl-files';
import { getSiteSettings, saveSiteSettings } from '@/lib/settings';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const settings = await getSiteSettings();
  const [defaultRobots, defaultLlms] = await Promise.all([
    Promise.resolve(buildDefaultRobotsTxt()),
    buildDefaultLlmsTxt(),
  ]);

  return NextResponse.json({
    ok: true,
    settings,
    defaults: {
      robots_txt: defaultRobots,
      llms_txt: defaultLlms,
    },
  });
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      header_scripts?: string;
      footer_scripts?: string;
      robots_txt?: string;
      llms_txt?: string;
    };

    const result = await saveSiteSettings({
      header_scripts: typeof body.header_scripts === 'string' ? body.header_scripts : undefined,
      footer_scripts: typeof body.footer_scripts === 'string' ? body.footer_scripts : undefined,
      robots_txt: typeof body.robots_txt === 'string' ? body.robots_txt : undefined,
      llms_txt: typeof body.llms_txt === 'string' ? body.llms_txt : undefined,
    });

    revalidatePath('/', 'layout');
    revalidatePath('/robots.txt');
    revalidatePath('/sitemap.xml');
    revalidatePath('/llms.txt');
    revalidatePath('/llms.text');

    return NextResponse.json({ ok: true, storage: result.storage, settings: result.settings });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}

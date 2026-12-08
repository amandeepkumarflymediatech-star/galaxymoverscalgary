import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { getAdminSession } from '@/lib/admin-auth';
import { getPool, isMysqlConfigured } from '@/lib/db';
import { getAllRoutes } from '@/lib/pages';
import { getSiteSettings } from '@/lib/settings';

interface CountRow extends RowDataPacket {
  total: number;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const routes = await getAllRoutes(true);
  const settings = await getSiteSettings();

  const totalPages = routes.length;
  const publishedPages = routes.filter((r) => r.isPublished !== false).length;
  const blogRoutes = routes.filter(
    (r) =>
      r.category === 'blog-post' ||
      (!r.category &&
        r.route !== '/' &&
        !r.route.startsWith('/blog/') &&
        !r.route.startsWith('/movers-in-') &&
        !r.route.endsWith('-movers/'))
  );
  const blogPosts = blogRoutes.length;
  const totalBlogViews = blogRoutes.reduce((sum, r) => sum + (r.viewCount ?? 0), 0);

  let totalLeads = 0;
  let newLeads = 0;
  let mysqlConnected = false;

  if (isMysqlConfigured()) {
    try {
      const pool = getPool();
      const [allRows] = await pool.query<CountRow[]>(
        'SELECT COUNT(*) AS total FROM form_submissions'
      );
      const [newRows] = await pool.query<CountRow[]>(
        "SELECT COUNT(*) AS total FROM form_submissions WHERE status = 'new'"
      );
      totalLeads = allRows[0]?.total ?? 0;
      newLeads = newRows[0]?.total ?? 0;
      mysqlConnected = true;
    } catch {
      mysqlConnected = false;
    }
  }

  const recentPages = [...routes].sort((a, b) =>
    (b.lastmod || '').localeCompare(a.lastmod || '')
  );

  return NextResponse.json({
    ok: true,
    stats: {
      totalPages,
      publishedPages,
      blogPosts,
      totalBlogViews,
      totalLeads,
      newLeads,
      mysqlConfigured: isMysqlConfigured(),
      mysqlConnected,
      hasHeaderScripts: Boolean(settings.header_scripts.trim()),
      hasFooterScripts: Boolean(settings.footer_scripts.trim()),
    },
    recentPages,
  });
}

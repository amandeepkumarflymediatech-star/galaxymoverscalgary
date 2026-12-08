'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Pagination from '@/components/admin/Pagination';
import type { RouteSummary } from '@/lib/pages';

interface StatsResponse {
  stats: {
    totalPages: number;
    publishedPages: number;
    blogPosts: number;
    totalBlogViews: number;
    totalLeads: number;
    newLeads: number;
    mysqlConfigured: boolean;
    mysqlConnected: boolean;
    hasHeaderScripts: boolean;
    hasFooterScripts: boolean;
  };
  recentPages: RouteSummary[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  useEffect(() => {
    fetch('/api/admin/stats/')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setData(d as StatsResponse);
      });
  }, []);

  const stats = data?.stats;
  const allRecent = data?.recentPages || [];
  const pagedRecent = allRecent.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <div className="adm-stats-grid">
        <div className="adm-stat-card">
          <span className="adm-stat-card__label">Total Pages</span>
          <span className="adm-stat-card__value">{stats ? stats.totalPages : '—'}</span>
          <span className="adm-stat-card__sub">
            {stats ? `${stats.publishedPages} published` : 'Loading...'}
          </span>
        </div>

        <div className="adm-stat-card">
          <span className="adm-stat-card__label">Blog Posts</span>
          <span className="adm-stat-card__value">{stats ? stats.blogPosts : '—'}</span>
          <span className="adm-stat-card__sub">
            {stats ? `${stats.totalBlogViews} total views` : 'Dynamic SEO articles'}
          </span>
        </div>

        <div className="adm-stat-card">
          <span className="adm-stat-card__label">Form Leads</span>
          <span className="adm-stat-card__value">{stats ? stats.totalLeads : '—'}</span>
          <span className="adm-stat-card__sub">
            {stats
              ? stats.mysqlConnected
                ? `${stats.newLeads} new inquiries`
                : 'Connect MySQL to store leads'
              : 'Loading...'}
          </span>
        </div>

        <div className="adm-stat-card">
          <span className="adm-stat-card__label">Global Scripts</span>
          <span className="adm-stat-card__value">
            {stats
              ? `${Number(stats.hasHeaderScripts) + Number(stats.hasFooterScripts)} / 2`
              : '—'}
          </span>
          <span className="adm-stat-card__sub">
            {stats
              ? `Header: ${stats.hasHeaderScripts ? 'Active' : 'Empty'} · Footer: ${
                  stats.hasFooterScripts ? 'Active' : 'Empty'
                }`
              : 'Loading...'}
          </span>
        </div>
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card__header">
            <h2>Quick Actions</h2>
          </div>
          <div className="adm-actions" style={{ gap: 10 }}>
            <Link href="/admin/blogs/?new=1" className="adm-btn adm-btn--primary adm-btn--sm">
              + Write Blog Post
            </Link>
            <Link href="/admin/pages/?new=1" className="adm-btn adm-btn--navy adm-btn--sm">
              + Create Page
            </Link>
            <Link href="/admin/scripts/" className="adm-btn adm-btn--ghost adm-btn--sm">
              Global Scripts
            </Link>
            <Link href="/admin/crawl-files/" className="adm-btn adm-btn--ghost adm-btn--sm">
              Sitemap &amp; LLMs
            </Link>
            <Link href="/admin/media/" className="adm-btn adm-btn--ghost adm-btn--sm">
              Media Library
            </Link>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card__header">
            <h2>Database &amp; Crawl Status</h2>
          </div>
          <p style={{ margin: '0 0 10px', color: '#475569', fontSize: '0.88rem' }}>
            {stats?.mysqlConnected
              ? 'MySQL is connected and serving pages, SEO metadata, scripts, and leads.'
              : 'Local JSON fallback active. Configure .env.local and run "npm run db:seed" for MySQL.'}
          </p>
          <div className="adm-actions">
            <a href="/api/health/" target="_blank" rel="noreferrer" className="adm-btn adm-btn--ghost adm-btn--sm">
              /api/health/ ↗
            </a>
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="adm-btn adm-btn--ghost adm-btn--sm">
              /sitemap.xml ↗
            </a>
            <a href="/llms.txt" target="_blank" rel="noreferrer" className="adm-btn adm-btn--ghost adm-btn--sm">
              /llms.txt ↗
            </a>
          </div>
        </div>
      </div>

      <div className="adm-card" style={{ marginBottom: 0 }}>
        <div className="adm-card__header">
          <h2>Recently Updated Pages</h2>
          <Link href="/admin/pages/" className="adm-btn adm-btn--ghost adm-btn--sm">
            Manage All →
          </Link>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table adm-table--responsive">
            <thead>
              <tr>
                <th style={{ width: '28%' }}>Route</th>
                <th style={{ width: '34%' }}>Meta Title</th>
                <th style={{ width: '13%' }}>Category</th>
                <th style={{ width: '12%' }}>Updated</th>
                <th style={{ width: '13%' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagedRecent.map((p) => (
                <tr key={p.slug}>
                  <td data-label="Route">
                    <code className="adm-truncate" title={p.route}>
                      {p.route}
                    </code>
                  </td>
                  <td data-label="Title">
                    <span className="adm-truncate" title={p.title}>
                      {p.title}
                    </span>
                  </td>
                  <td data-label="Category">
                    <span className="adm-badge">{p.category || 'page'}</span>
                  </td>
                  <td data-label="Updated">{p.lastmod || '—'}</td>
                  <td data-label="Action">
                    <div className="adm-actions">
                      <Link
                        href={
                          p.category === 'blog-post'
                            ? `/admin/blogs/?edit=${encodeURIComponent(p.slug)}`
                            : `/admin/pages/?edit=${encodeURIComponent(p.slug)}`
                        }
                        className="adm-btn adm-btn--navy adm-btn--sm"
                      >
                        Edit
                      </Link>
                      <a
                        href={p.route}
                        target="_blank"
                        rel="noreferrer"
                        className="adm-btn adm-btn--ghost adm-btn--sm"
                      >
                        View
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalItems={allRecent.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          pageSizeOptions={[5, 8, 12, 20]}
        />
      </div>
    </>
  );
}

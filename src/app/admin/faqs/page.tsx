'use client';

import { useCallback, useEffect, useState } from 'react';
import FaqSectionEditor from '@/components/admin/FaqSectionEditor';
import Pagination from '@/components/admin/Pagination';
import {
  extractFaqFromJsonLd,
  injectOrReplaceDynamicFaqHtml,
  upsertFaqIntoJsonLd,
  type FaqItem,
} from '@/lib/faq';
import type { CompiledPage, RouteSummary } from '@/lib/pages';

interface FaqRouteRow extends RouteSummary {
  faqCount?: number;
  hasHtmlFaq?: boolean;
}

export default function AdminFaqsPage() {
  const [rows, setRows] = useState<FaqRouteRow[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'with-schema' | 'no-schema' | 'html-import'>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [editingPage, setEditingPage] = useState<CompiledPage | null>(null);
  const [faqItems, setFaqItems] = useState<FaqItem[]>([]);
  const [faqHeading, setFaqHeading] = useState('Frequently Asked Questions');
  const [showFaqOnPage, setShowFaqOnPage] = useState(false);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadRows = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/pages/?includeFaqCount=1');
      if (res.ok) {
        const data = (await res.json()) as { pages: FaqRouteRow[] };
        setRows(data.pages || []);
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to load pages for FAQ manager.' });
    }
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const openEditor = async (slug: string) => {
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(slug)}/`);
      if (!res.ok) {
        setNotice({ type: 'error', text: `Failed to load "${slug}".` });
        return;
      }
      const data = (await res.json()) as { page: CompiledPage };
      const p = data.page;
      const bm = p.seo.blogMeta;
      const extracted = bm?.faqItems?.length
        ? bm.faqItems
        : extractFaqFromJsonLd(p.seo.jsonLd);

      setEditingPage(p);
      setFaqItems(extracted);
      setFaqHeading(bm?.faqHeading || 'Frequently Asked Questions');
      setShowFaqOnPage(
        p.category === 'blog-post'
          ? bm?.showFaqSection !== false
          : (p.contentHtml || '').includes('dynamic-faq-section')
      );
    } catch {
      setNotice({ type: 'error', text: 'Network error loading page FAQs.' });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPage) return;
    setNotice(null);
    setSaving(true);

    try {
      const cleanFaqs = faqItems
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer);

      const syncedJsonLd = upsertFaqIntoJsonLd(editingPage.seo.jsonLd, cleanFaqs);
      const isBlog = editingPage.category === 'blog-post' && Boolean(editingPage.seo.blogMeta);

      const bodyPayload = isBlog
        ? {
            rebuildBlogHtml: true,
            seo: {
              ...editingPage.seo,
              jsonLd: syncedJsonLd,
              blogMeta: {
                ...editingPage.seo.blogMeta,
                faqItems: cleanFaqs,
                faqHeading: faqHeading.trim() || 'Frequently Asked Questions',
                showFaqSection: showFaqOnPage,
              },
            },
          }
        : {
            seo: {
              ...editingPage.seo,
              jsonLd: syncedJsonLd,
            },
            contentHtml: injectOrReplaceDynamicFaqHtml(
              editingPage.contentHtml,
              cleanFaqs,
              showFaqOnPage,
              faqHeading
            ),
          };

      const res = await fetch(
        `/api/admin/pages/${encodeURIComponent(editingPage.slug)}/`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        }
      );
      const data = (await res.json()) as { ok?: boolean; storage?: string; error?: string };
      if (res.ok && data.ok) {
        setNotice({
          type: 'success',
          text: `Saved ${cleanFaqs.length} FAQ(s) & FAQPage schema for ${editingPage.route} (${data.storage}).`,
        });
        await loadRows();
        setEditingPage(null);
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to save FAQs.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error saving FAQs.' });
    } finally {
      setSaving(false);
    }
  };

  const filtered = rows.filter((r) => {
    if (filter === 'with-schema' && (r.faqCount ?? 0) === 0) return false;
    if (filter === 'no-schema' && (r.faqCount ?? 0) > 0) return false;
    if (filter === 'html-import' && (!r.hasHtmlFaq || (r.faqCount ?? 0) > 0)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return r.route.toLowerCase().includes(q) || r.title.toLowerCase().includes(q);
    }
    return true;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      {notice && (
        <div
          className={`adm-alert ${
            notice.type === 'success' ? 'adm-alert--success' : 'adm-alert--error'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="adm-card" style={{ marginBottom: 0 }}>
        {!editingPage ? (
          <>
            <div className="adm-card__header">
              <h2>FAQ &amp; FAQPage Schema Manager ({filtered.length})</h2>
              <div className="adm-actions">
                <select
                  className="adm-select"
                  style={{ width: 200 }}
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value as typeof filter);
                    setPage(1);
                  }}
                >
                  <option value="all">All Pages &amp; Blogs</option>
                  <option value="with-schema">With FAQPage Schema</option>
                  <option value="no-schema">Missing FAQPage Schema</option>
                  <option value="html-import">Has HTML FAQs (Needs Schema)</option>
                </select>
                <input
                  className="adm-input"
                  style={{ width: 210 }}
                  placeholder="Search route or title..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            <div className="adm-table-wrap">
              <table className="adm-table adm-table--responsive">
                <thead>
                  <tr>
                    <th style={{ width: '30%' }}>Route</th>
                    <th style={{ width: '32%' }}>Page / Blog Title</th>
                    <th style={{ width: '13%' }}>Category</th>
                    <th style={{ width: '12%' }}>FAQ Schema</th>
                    <th style={{ width: '13%' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((r) => (
                    <tr key={r.slug}>
                      <td data-label="Route">
                        <code className="adm-truncate" title={r.route}>
                          {r.route}
                        </code>
                      </td>
                      <td data-label="Title">
                        <span className="adm-truncate" title={r.title}>
                          {r.title}
                        </span>
                      </td>
                      <td data-label="Category">
                        <span className="adm-badge">{r.category || 'page'}</span>
                      </td>
                      <td data-label="FAQ Schema">
                        {(r.faqCount ?? 0) > 0 ? (
                          <span className="adm-badge adm-badge--green">
                            {r.faqCount} FAQs
                          </span>
                        ) : r.hasHtmlFaq ? (
                          <span className="adm-badge adm-badge--blue">HTML Only</span>
                        ) : (
                          <span className="adm-badge">0 FAQs</span>
                        )}
                      </td>
                      <td data-label="Action">
                        <div className="adm-actions">
                          <button
                            className="adm-btn adm-btn--navy adm-btn--sm"
                            onClick={() => openEditor(r.slug)}
                          >
                            Manage FAQs
                          </button>
                          <a
                            href={r.route}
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
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              pageSizeOptions={[5, 8, 12, 20]}
            />
          </>
        ) : (
          <form onSubmit={handleSave}>
            <div className="adm-card__header">
              <h2>
                FAQs for <code>{editingPage.route}</code>
              </h2>
              <div className="adm-actions">
                <button className="adm-btn adm-btn--primary adm-btn--sm" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save FAQs & Schema'}
                </button>
                <a
                  href={editingPage.route}
                  target="_blank"
                  rel="noreferrer"
                  className="adm-btn adm-btn--ghost adm-btn--sm"
                >
                  Preview ↗
                </a>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost adm-btn--sm"
                  onClick={() => setEditingPage(null)}
                >
                  ← Back
                </button>
              </div>
            </div>

            <FaqSectionEditor
              items={faqItems}
              onChange={setFaqItems}
              heading={faqHeading}
              onHeadingChange={setFaqHeading}
              showOnPage={showFaqOnPage}
              onShowOnPageChange={setShowFaqOnPage}
              sourceHtmlForImport={editingPage.contentHtml}
            />
          </form>
        )}
      </div>
    </>
  );
}

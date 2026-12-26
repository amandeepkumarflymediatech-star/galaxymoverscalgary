'use client';

import dynamic from 'next/dynamic';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Pagination from '@/components/admin/Pagination';
import FaqSectionEditor from '@/components/admin/FaqSectionEditor';
import ImageUploadField from '@/components/admin/ImageUploadField';

const CKEditorField = dynamic(() => import('@/components/admin/CKEditorField'), {
  ssr: false,
  loading: () => <div className="adm-card">Loading CKEditor...</div>,
});
import {
  extractFaqFromJsonLd,
  injectOrReplaceDynamicFaqHtml,
  upsertFaqIntoJsonLd,
  type FaqItem,
} from '@/lib/faq';
import type { CompiledPage, PageSeo, RouteSummary } from '@/lib/pages';

function toSlug(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function makeBlankPage(): CompiledPage {
  const defaultSeo: PageSeo = {
    lang: 'en-CA',
    title: '',
    description: '',
    keywords: null,
    robots: 'index, follow',
    canonical: '',
    openGraph: {
      type: 'website',
      site_name: 'Galaxy Movers Calgary',
      title: '',
      description: '',
      image: 'https://galaxymoverscalgary.ca/images/hero/hero-professional-mover.webp',
      locale: 'en_CA',
    },
    twitter: {
      card: 'summary_large_image',
      title: '',
      description: '',
      image: 'https://galaxymoverscalgary.ca/images/hero/hero-professional-mover.webp',
    },
    otherMeta: [],
    icons: [],
    jsonLd: [],
  };

  return {
    route: '',
    slug: '',
    url: '',
    lastmod: new Date().toISOString().slice(0, 10),
    category: 'general',
    isPublished: true,
    seo: defaultSeo,
    pageCss: [],
    pageJs: [],
    inlineStyles: [],
    hasTurnstile: false,
    contentHtml:
      '<main class="home-section">\n  <div class="home-container">\n    <h1>Page Heading</h1>\n    <p>Page content goes here.</p>\n  </div>\n</main>',
  };
}

function PagesManagerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pages, setPages] = useState<RouteSummary[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [isCreating, setIsCreating] = useState(false);
  const [editTab, setEditTab] = useState<'seo' | 'social' | 'html' | 'faq' | 'schema'>('seo');
  const [contentMode, setContentMode] = useState<'ckeditor' | 'html'>('ckeditor');
  const [editingPage, setEditingPage] = useState<CompiledPage | null>(null);
  const [jsonLdText, setJsonLdText] = useState('[]');
  const [faqItems, setFaqItems] = useState<FaqItem[]>([]);
  const [faqHeading, setFaqHeading] = useState('Frequently Asked Questions');
  const [showFaqOnPage, setShowFaqOnPage] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadPages = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/pages/');
      if (res.ok) {
        const data = (await res.json()) as { pages: RouteSummary[] };
        setPages(data.pages || []);
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to load pages.' });
    }
  }, []);

  const openEdit = useCallback(async (slug: string) => {
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(slug)}/`);
      if (!res.ok) {
        setNotice({ type: 'error', text: `Failed to load page "${slug}".` });
        return;
      }
      const data = (await res.json()) as { page: CompiledPage };
      setEditingPage(data.page);
      setJsonLdText(JSON.stringify(data.page.seo.jsonLd || [], null, 2));
      setFaqItems(extractFaqFromJsonLd(data.page.seo.jsonLd));
      setFaqHeading('Frequently Asked Questions');
      setShowFaqOnPage((data.page.contentHtml || '').includes('dynamic-faq-section'));
      const isComplexLayout = /<section|<form|<svg/i.test(data.page.contentHtml || '');
      setContentMode(isComplexLayout ? 'html' : 'ckeditor');
      setIsCreating(false);
      setEditTab('seo');
      setMode('form');
    } catch {
      setNotice({ type: 'error', text: 'Network error loading page.' });
    }
  }, []);

  const openCreate = useCallback(() => {
    setNotice(null);
    setEditingPage(makeBlankPage());
    setJsonLdText('[]');
    setFaqItems([]);
    setFaqHeading('Frequently Asked Questions');
    setShowFaqOnPage(true);
    setContentMode('ckeditor');
    setIsCreating(true);
    setEditTab('seo');
    setMode('form');
  }, []);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreate();
    } else if (searchParams.get('edit')) {
      openEdit(searchParams.get('edit')!);
    }
  }, [searchParams, openCreate, openEdit]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPage) return;
    setNotice(null);

    if (!editingPage.seo.title.trim()) {
      setEditTab('seo');
      setNotice({ type: 'error', text: 'Meta Title is required.' });
      return;
    }

    const cleanSlug = isCreating ? toSlug(editingPage.slug || editingPage.seo.title) : editingPage.slug;
    if (!cleanSlug) {
      setEditTab('seo');
      setNotice({ type: 'error', text: 'URL Slug is required.' });
      return;
    }

    let parsedJsonLd: Array<Record<string, unknown>> = [];
    if (jsonLdText.trim()) {
      try {
        const val = JSON.parse(jsonLdText);
        parsedJsonLd = Array.isArray(val) ? val : [val];
      } catch {
        setEditTab('schema');
        setNotice({ type: 'error', text: 'JSON-LD must be valid JSON.' });
        return;
      }
    }
    const syncedJsonLd = upsertFaqIntoJsonLd(parsedJsonLd, faqItems);
    const updatedContentHtml = injectOrReplaceDynamicFaqHtml(
      editingPage.contentHtml,
      faqItems,
      showFaqOnPage,
      faqHeading
    );

    setSaving(true);
    try {
      const seoPayload: PageSeo = {
        ...editingPage.seo,
        canonical:
          editingPage.seo.canonical?.trim() ||
          `https://galaxymoverscalgary.ca/${cleanSlug}/`,
        jsonLd: syncedJsonLd,
      };

      const res = await fetch(
        isCreating
          ? '/api/admin/pages/'
          : `/api/admin/pages/${encodeURIComponent(editingPage.slug)}/`,
        {
          method: isCreating ? 'POST' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            isCreating
              ? {
                  mode: 'page',
                  category: editingPage.category || 'general',
                  title: editingPage.seo.title.trim(),
                  slug: cleanSlug,
                  contentHtml: updatedContentHtml,
                  isPublished: editingPage.isPublished !== false,
                  seo: seoPayload,
                }
              : {
                  category: editingPage.category,
                  seo: seoPayload,
                  contentHtml: updatedContentHtml,
                  isPublished: editingPage.isPublished,
                }
          ),
        }
      );

      const data = (await res.json()) as {
        ok?: boolean;
        storage?: string;
        error?: string;
        page?: CompiledPage;
      };
      if (res.ok && data.ok) {
        setNotice({
          type: 'success',
          text: `${isCreating ? 'Created' : 'Saved'} ${data.page?.route || editingPage.route} (${data.storage}).`,
        });
        await loadPages();
        if (isCreating) {
          setMode('list');
          setEditingPage(null);
          router.replace('/admin/pages/');
        }
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to save page.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to save page. Check server logs.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slug: string) => {
    if (!confirm(`Delete page "/${slug}/"?`)) return;
    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(slug)}/`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setNotice({ type: 'success', text: `Deleted "/${slug}/".` });
        await loadPages();
      } else {
        setNotice({ type: 'error', text: data.error || 'Cannot delete page.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error deleting page.' });
    }
  };

  const filtered = pages.filter((p) => {
    if (category !== 'all' && p.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return p.route.toLowerCase().includes(q) || p.title.toLowerCase().includes(q);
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
        {mode === 'list' && (
          <>
            <div className="adm-card__header">
              <h2>Dynamic Page SEO &amp; Content ({filtered.length})</h2>
              <div className="adm-actions">
                <select
                  className="adm-select"
                  style={{ width: 165 }}
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Categories</option>
                  <option value="core">Core Pages</option>
                  <option value="residential">Residential</option>
                  <option value="business">Business</option>
                  <option value="long-distance">Long Distance</option>
                  <option value="location">Local Cities</option>
                  <option value="corridor">Corridors</option>
                  <option value="blog-post">Blog Posts</option>
                  <option value="general">Custom Pages</option>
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
                <button className="adm-btn adm-btn--primary" onClick={openCreate}>
                  + Create SEO Page
                </button>
              </div>
            </div>

            <div className="adm-table-wrap">
              <table className="adm-table adm-table--responsive">
                <thead>
                  <tr>
                    <th style={{ width: '28%' }}>Route</th>
                    <th style={{ width: '34%' }}>Meta Title</th>
                    <th style={{ width: '12%' }}>Category</th>
                    <th style={{ width: '9%' }}>Status</th>
                    <th style={{ width: '17%' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((p) => (
                    <tr key={p.slug}>
                      <td data-label="Route">
                        <code className="adm-truncate" title={p.route}>
                          {p.route}
                        </code>
                      </td>
                      <td data-label="Meta Title">
                        <span className="adm-truncate" title={p.title}>
                          {p.title}
                        </span>
                      </td>
                      <td data-label="Category">
                        <span className="adm-badge">{p.category || 'page'}</span>
                      </td>
                      <td data-label="Status">
                        <span
                          className={`adm-badge ${
                            p.isPublished === false ? '' : 'adm-badge--green'
                          }`}
                        >
                          {p.isPublished === false ? 'Hidden' : 'Live'}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="adm-actions">
                          <button
                            className="adm-btn adm-btn--navy adm-btn--sm"
                            onClick={() => openEdit(p.slug)}
                          >
                            Edit
                          </button>
                          <a
                            href={p.route}
                            target="_blank"
                            rel="noreferrer"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                          >
                            View
                          </a>
                          {p.slug !== 'index' && p.slug !== 'blog' && (
                            <button
                              className="adm-btn adm-btn--danger adm-btn--sm"
                              onClick={() => handleDelete(p.slug)}
                            >
                              Delete
                            </button>
                          )}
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
        )}

        {mode === 'form' && editingPage && (
          <form onSubmit={handleSave} noValidate>
            <div className="adm-card__header">
              <h2>
                {isCreating ? (
                  'Create Dynamic SEO Page'
                ) : (
                  <>
                    Editing <code>{editingPage.route}</code>
                  </>
                )}
              </h2>
              <div className="adm-actions">
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={editingPage.isPublished !== false}
                    onChange={(e) =>
                      setEditingPage({ ...editingPage, isPublished: e.target.checked })
                    }
                  />
                  Published
                </label>
                <button className="adm-btn adm-btn--primary adm-btn--sm" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : isCreating ? 'Create Page' : 'Save Changes'}
                </button>
                {!isCreating && (
                  <a
                    href={editingPage.route}
                    target="_blank"
                    rel="noreferrer"
                    className="adm-btn adm-btn--ghost adm-btn--sm"
                  >
                    Preview ↗
                  </a>
                )}
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost adm-btn--sm"
                  onClick={() => {
                    setEditingPage(null);
                    setMode('list');
                    router.replace('/admin/pages/');
                  }}
                >
                  ← Back
                </button>
              </div>
            </div>

            <div className="adm-subtabs">
              <button
                type="button"
                className={`adm-subtab${editTab === 'seo' ? ' is-active' : ''}`}
                onClick={() => setEditTab('seo')}
              >
                1. SEO &amp; Meta
              </button>
              <button
                type="button"
                className={`adm-subtab${editTab === 'social' ? ' is-active' : ''}`}
                onClick={() => setEditTab('social')}
              >
                2. Open Graph &amp; Twitter
              </button>
              <button
                type="button"
                className={`adm-subtab${editTab === 'html' ? ' is-active' : ''}`}
                onClick={() => setEditTab('html')}
              >
                3. Content HTML
              </button>
              <button
                type="button"
                className={`adm-subtab${editTab === 'faq' ? ' is-active' : ''}`}
                onClick={() => setEditTab('faq')}
              >
                4. FAQ Section ({faqItems.length})
              </button>
              <button
                type="button"
                className={`adm-subtab${editTab === 'schema' ? ' is-active' : ''}`}
                onClick={() => setEditTab('schema')}
              >
                5. JSON-LD Schema
              </button>
            </div>

            {editTab === 'seo' && (
              <>
                <div className={isCreating ? 'adm-grid-2' : 'adm-grid-3'}>
                  <div className="adm-field">
                    <label>Meta Title * ({editingPage.seo.title.length} chars)</label>
                    <input
                      className="adm-input"
                      value={editingPage.seo.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setEditingPage({
                          ...editingPage,
                          slug: isCreating ? toSlug(title) : editingPage.slug,
                          seo: { ...editingPage.seo, title },
                        });
                      }}
                    />
                  </div>
                  {isCreating && (
                    <div className="adm-field">
                      <label>URL Slug *</label>
                      <input
                        className="adm-input"
                        value={editingPage.slug}
                        onChange={(e) =>
                          setEditingPage({
                            ...editingPage,
                            slug: toSlug(e.target.value),
                          })
                        }
                      />
                    </div>
                  )}
                  <div className="adm-field">
                    <label>Robots</label>
                    <select
                      className="adm-select"
                      value={editingPage.seo.robots || 'index, follow'}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          seo: { ...editingPage.seo, robots: e.target.value },
                        })
                      }
                    >
                      <option value="index, follow">index, follow</option>
                      <option value="noindex, follow">noindex, follow</option>
                      <option value="noindex, nofollow">noindex, nofollow</option>
                    </select>
                  </div>
                  <div className="adm-field">
                    <label>Category</label>
                    <select
                      className="adm-select"
                      value={editingPage.category || 'general'}
                      onChange={(e) =>
                        setEditingPage({ ...editingPage, category: e.target.value })
                      }
                    >
                      <option value="core">Core</option>
                      <option value="residential">Residential</option>
                      <option value="business">Business</option>
                      <option value="long-distance">Long Distance</option>
                      <option value="location">Local City</option>
                      <option value="corridor">Corridor</option>
                      <option value="blog-post">Blog Post</option>
                      <option value="general">Custom Page</option>
                    </select>
                  </div>
                </div>

                <div className="adm-field">
                  <label>Meta Description ({(editingPage.seo.description || '').length} chars)</label>
                  <textarea
                    className="adm-textarea"
                    rows={3}
                    value={editingPage.seo.description || ''}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        seo: { ...editingPage.seo, description: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label>Canonical URL</label>
                    <input
                      className="adm-input"
                      placeholder={`https://galaxymoverscalgary.ca/${editingPage.slug || 'slug'}/`}
                      value={editingPage.seo.canonical || ''}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          seo: { ...editingPage.seo, canonical: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label>Keywords</label>
                    <input
                      className="adm-input"
                      value={editingPage.seo.keywords || ''}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          seo: { ...editingPage.seo, keywords: e.target.value || null },
                        })
                      }
                    />
                  </div>
                </div>
              </>
            )}

            {editTab === 'social' && (
              <>
                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label>Open Graph Title</label>
                    <input
                      className="adm-input"
                      value={(editingPage.seo.openGraph?.title as string) || ''}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          seo: {
                            ...editingPage.seo,
                            openGraph: { ...editingPage.seo.openGraph, title: e.target.value },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label>Twitter Title</label>
                    <input
                      className="adm-input"
                      value={editingPage.seo.twitter?.title || ''}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          seo: {
                            ...editingPage.seo,
                            twitter: { ...editingPage.seo.twitter, title: e.target.value },
                          },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="adm-field">
                  <label>Open Graph Description</label>
                  <textarea
                    className="adm-textarea"
                    rows={2}
                    value={(editingPage.seo.openGraph?.description as string) || ''}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        seo: {
                          ...editingPage.seo,
                          openGraph: {
                            ...editingPage.seo.openGraph,
                            description: e.target.value,
                          },
                        },
                      })
                    }
                  />
                </div>

                <div className="adm-grid-2">
                  <ImageUploadField
                    label="Open Graph (OG) Image"
                    folder="seo"
                    value={(editingPage.seo.openGraph?.image as string) || ''}
                    onChange={(url) =>
                      setEditingPage({
                        ...editingPage,
                        seo: {
                          ...editingPage.seo,
                          openGraph: { ...editingPage.seo.openGraph, image: url },
                        },
                      })
                    }
                    onUploaded={(url) =>
                      setNotice({ type: 'success', text: `Uploaded OG image: ${url}` })
                    }
                    onError={(msg) => setNotice({ type: 'error', text: msg })}
                  />
                  <ImageUploadField
                    label="Twitter Card Image"
                    folder="seo"
                    value={editingPage.seo.twitter?.image || ''}
                    onChange={(url) =>
                      setEditingPage({
                        ...editingPage,
                        seo: {
                          ...editingPage.seo,
                          twitter: { ...editingPage.seo.twitter, image: url },
                        },
                      })
                    }
                    onUploaded={(url) =>
                      setNotice({ type: 'success', text: `Uploaded Twitter image: ${url}` })
                    }
                    onError={(msg) => setNotice({ type: 'error', text: msg })}
                  />
                </div>
              </>
            )}

            {editTab === 'html' && (
              <div className="adm-field" style={{ marginBottom: 0 }}>
                <div className="adm-card__header" style={{ marginBottom: 6 }}>
                  <label>Page Content</label>
                  <div className="adm-actions">
                    <button
                      type="button"
                      className={`adm-btn adm-btn--sm ${
                        contentMode === 'ckeditor' ? 'adm-btn--navy' : 'adm-btn--ghost'
                      }`}
                      onClick={() => setContentMode('ckeditor')}
                    >
                      CKEditor (Visual)
                    </button>
                    <button
                      type="button"
                      className={`adm-btn adm-btn--sm ${
                        contentMode === 'html' ? 'adm-btn--navy' : 'adm-btn--ghost'
                      }`}
                      onClick={() => setContentMode('html')}
                    >
                      Raw HTML
                    </button>
                    {contentMode === 'html' && (
                      <button
                        type="button"
                        className="adm-btn adm-btn--ghost adm-btn--sm"
                        onClick={() => setShowPreview((p) => !p)}
                      >
                        {showPreview ? 'Hide Preview' : 'Show Live Preview'}
                      </button>
                    )}
                  </div>
                </div>

                {contentMode === 'ckeditor' ? (
                  <>
                    {!isCreating && /<section|<form|<svg/i.test(editingPage.contentHtml || '') && (
                      <small style={{ color: '#b45309' }}>
                        Note: This page uses custom layout sections/forms. Switching to Raw HTML preserves
                        all custom classes and SVG icons.
                      </small>
                    )}
                    <CKEditorField
                      value={editingPage.contentHtml}
                      onChange={(html) =>
                        setEditingPage({ ...editingPage, contentHtml: html })
                      }
                    />
                  </>
                ) : (
                  <>
                    <textarea
                      className="adm-textarea adm-textarea--code"
                      rows={12}
                      value={editingPage.contentHtml}
                      onChange={(e) =>
                        setEditingPage({ ...editingPage, contentHtml: e.target.value })
                      }
                    />
                    {showPreview && (
                      <div
                        style={{
                          border: '1px solid #cbd5e1',
                          borderRadius: 10,
                          padding: 14,
                          marginTop: 10,
                          background: '#ffffff',
                        }}
                        dangerouslySetInnerHTML={{ __html: editingPage.contentHtml }}
                      />
                    )}
                  </>
                )}
              </div>
            )}

            {editTab === 'faq' && (
              <FaqSectionEditor
                items={faqItems}
                onChange={(nextItems) => {
                  setFaqItems(nextItems);
                  let base: Array<Record<string, unknown>> = [];
                  try {
                    const parsed = JSON.parse(jsonLdText || '[]');
                    base = Array.isArray(parsed) ? parsed : [parsed];
                  } catch {
                    base = [];
                  }
                  const synced = upsertFaqIntoJsonLd(base, nextItems);
                  setJsonLdText(JSON.stringify(synced, null, 2));
                }}
                heading={faqHeading}
                onHeadingChange={setFaqHeading}
                showOnPage={showFaqOnPage}
                onShowOnPageChange={setShowFaqOnPage}
                sourceHtmlForImport={editingPage.contentHtml}
              />
            )}

            {editTab === 'schema' && (
              <div className="adm-field" style={{ marginBottom: 0 }}>
                <label>JSON-LD Structured Data</label>
                <textarea
                  className="adm-textarea adm-textarea--code"
                  rows={12}
                  value={jsonLdText}
                  onChange={(e) => setJsonLdText(e.target.value)}
                />
              </div>
            )}
          </form>
        )}
      </div>
    </>
  );
}

export default function AdminPagesRoute() {
  return (
    <Suspense fallback={<div className="adm-card">Loading pages...</div>}>
      <PagesManagerInner />
    </Suspense>
  );
}

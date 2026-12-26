'use client';

import dynamic from 'next/dynamic';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Pagination from '@/components/admin/Pagination';
import FaqSectionEditor from '@/components/admin/FaqSectionEditor';
import ImageUploadField from '@/components/admin/ImageUploadField';
import { formatBlogDate, toIsoDateString } from '@/lib/blog-dates';
import { extractFaqFromJsonLd, upsertFaqIntoJsonLd, type FaqItem } from '@/lib/faq';
import type { CompiledPage, RouteSummary } from '@/lib/pages';

const CKEditorField = dynamic(() => import('@/components/admin/CKEditorField'), {
  ssr: false,
  loading: () => <div className="adm-card">Loading CKEditor...</div>,
});

interface BlogFormState {
  editingSlug: string | null;
  title: string;
  slug: string;
  blogCategory: string;
  readTime: string;
  publishedDate: string;
  updatedDate: string;
  featuredImage: string;
  excerpt: string;
  bodyHtml: string;
  isPublished: boolean;
  metaTitle: string;
  metaDescription: string;
  canonical: string;
  robots: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  jsonLdText: string;
  faqItems: FaqItem[];
  faqHeading: string;
  showFaqSection: boolean;
}

const EMPTY_BLOG: BlogFormState = {
  editingSlug: null,
  title: '',
  slug: '',
  blogCategory: 'Movers',
  readTime: '3 min read',
  publishedDate: '',
  updatedDate: '',
  featuredImage: '',
  excerpt: '',
  bodyHtml: '<p>Write your moving guide content here...</p>',
  isPublished: true,
  metaTitle: '',
  metaDescription: '',
  canonical: '',
  robots: 'index, follow',
  keywords: '',
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  twitterTitle: '',
  twitterDescription: '',
  twitterImage: '',
  jsonLdText: '',
  faqItems: [],
  faqHeading: 'Frequently Asked Questions',
  showFaqSection: true,
};

function toSlug(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function BlogsManagerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [blogs, setBlogs] = useState<RouteSummary[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [editorTab, setEditorTab] = useState<'content' | 'seo' | 'faq' | 'schema'>('content');
  const [bodyMode, setBodyMode] = useState<'ckeditor' | 'html'>('ckeditor');
  const [form, setForm] = useState<BlogFormState>(EMPTY_BLOG);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadBlogs = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/pages/?category=blog-post');
      if (res.ok) {
        const data = (await res.json()) as { pages: RouteSummary[] };
        setBlogs(data.pages || []);
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to load blog posts.' });
    }
  }, []);

  const openEdit = useCallback(async (slug: string) => {
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(slug)}/`);
      if (!res.ok) {
        setNotice({ type: 'error', text: `Failed to load blog "${slug}".` });
        return;
      }
      const data = (await res.json()) as { page: CompiledPage };
      const p = data.page;
      const bm = p.seo.blogMeta || {};
      const extractedFaqs = bm.faqItems?.length
        ? bm.faqItems
        : extractFaqFromJsonLd(p.seo.jsonLd);
      setForm({
        editingSlug: p.slug,
        title: bm.title || p.seo.title,
        slug: p.slug,
        blogCategory: bm.blogCategory || 'Movers',
        readTime: bm.readTime || '3 min read',
        publishedDate: toIsoDateString(bm.publishedDate || p.lastmod || ''),
        updatedDate: toIsoDateString(bm.updatedDate || p.lastmod || ''),
        featuredImage: bm.featuredImage || '',
        excerpt: bm.excerpt || p.seo.description || '',
        bodyHtml: bm.bodyHtml || p.contentHtml || '',
        isPublished: p.isPublished !== false,
        metaTitle: p.seo.title || '',
        metaDescription: p.seo.description || '',
        canonical: p.seo.canonical || '',
        robots: p.seo.robots || 'index, follow',
        keywords: p.seo.keywords || '',
        ogTitle: (p.seo.openGraph?.title as string) || '',
        ogDescription: (p.seo.openGraph?.description as string) || '',
        ogImage: (p.seo.openGraph?.image as string) || '',
        twitterTitle: p.seo.twitter?.title || '',
        twitterDescription: p.seo.twitter?.description || '',
        twitterImage: p.seo.twitter?.image || '',
        jsonLdText: JSON.stringify(p.seo.jsonLd || [], null, 2),
        faqItems: extractedFaqs,
        faqHeading: bm.faqHeading || 'Frequently Asked Questions',
        showFaqSection: bm.showFaqSection !== false,
      });
      setEditorTab('content');
      setBodyMode('ckeditor');
      setMode('form');
    } catch {
      setNotice({ type: 'error', text: 'Network error loading blog post.' });
    }
  }, []);

  useEffect(() => {
    loadBlogs();
  }, [loadBlogs]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      const todayIso = new Date().toISOString().slice(0, 10);
      setForm({ ...EMPTY_BLOG, publishedDate: todayIso, updatedDate: todayIso });
      setEditorTab('content');
      setBodyMode('ckeditor');
      setMode('form');
    } else if (searchParams.get('edit')) {
      openEdit(searchParams.get('edit')!);
    }
  }, [searchParams, openEdit]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload/', { method: 'POST', body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (res.ok && data.url) {
        setForm((prev) => ({
          ...prev,
          featuredImage: data.url!,
          ogImage: prev.ogImage || `https://galaxymoverscalgary.ca${data.url}`,
          twitterImage: prev.twitterImage || `https://galaxymoverscalgary.ca${data.url}`,
        }));
        setNotice({ type: 'success', text: `Uploaded featured image: ${data.url}` });
      } else {
        setNotice({ type: 'error', text: data.error || 'Image upload failed.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error uploading image.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (!form.title.trim()) {
      setEditorTab('content');
      setNotice({ type: 'error', text: 'Blog post title is required.' });
      return;
    }

    const targetSlug = toSlug(form.slug || form.title);
    if (!targetSlug) {
      setEditorTab('content');
      setNotice({ type: 'error', text: 'A valid URL slug is required.' });
      return;
    }

    let parsedJsonLd: Array<Record<string, unknown>> = [];
    if (form.jsonLdText.trim()) {
      try {
        const val = JSON.parse(form.jsonLdText);
        parsedJsonLd = Array.isArray(val) ? val : [val];
      } catch {
        setEditorTab('schema');
        setNotice({ type: 'error', text: 'JSON-LD must be valid JSON.' });
        return;
      }
    }
    const syncedJsonLd = upsertFaqIntoJsonLd(parsedJsonLd, form.faqItems);

    setSaving(true);
    try {
      const imgUrl = form.featuredImage
        ? form.featuredImage.startsWith('http')
          ? form.featuredImage
          : `https://galaxymoverscalgary.ca${form.featuredImage}`
        : 'https://galaxymoverscalgary.ca/images/hero/hero-professional-mover.webp';

      const seoPayload = {
        title: form.metaTitle.trim() || `${form.title.trim()} | Galaxy Movers Calgary`,
        description: form.metaDescription.trim() || form.excerpt.trim() || form.title.trim(),
        canonical: form.canonical.trim() || `https://galaxymoverscalgary.ca/${targetSlug}/`,
        robots: form.robots || 'index, follow',
        keywords: form.keywords.trim() || null,
        openGraph: {
          title: form.ogTitle.trim() || form.metaTitle.trim() || form.title.trim(),
          description:
            form.ogDescription.trim() || form.metaDescription.trim() || form.excerpt.trim(),
          image: form.ogImage.trim() || imgUrl,
        },
        twitter: {
          card: 'summary_large_image',
          title: form.twitterTitle.trim() || form.metaTitle.trim() || form.title.trim(),
          description:
            form.twitterDescription.trim() || form.metaDescription.trim() || form.excerpt.trim(),
          image: form.twitterImage.trim() || form.ogImage.trim() || imgUrl,
        },
        jsonLd: syncedJsonLd.length > 0 ? syncedJsonLd : undefined,
        blogMeta: {
          title: form.title.trim(),
          excerpt: form.excerpt.trim(),
          featuredImage: form.featuredImage.trim(),
          blogCategory: form.blogCategory.trim() || 'Movers',
          readTime: form.readTime.trim() || '3 min read',
          bodyHtml: form.bodyHtml,
          faqItems: form.faqItems.filter((f) => f.question.trim() && f.answer.trim()),
          faqHeading: form.faqHeading.trim() || 'Frequently Asked Questions',
          showFaqSection: form.showFaqSection,
          publishedDate: form.publishedDate || new Date().toISOString().slice(0, 10),
        },
      };

      const isUpdate = Boolean(form.editingSlug);
      const res = await fetch(
        isUpdate
          ? `/api/admin/pages/${encodeURIComponent(form.editingSlug!)}/`
          : '/api/admin/pages/',
        {
          method: isUpdate ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            isUpdate
              ? { seo: seoPayload, isPublished: form.isPublished, rebuildBlogHtml: true }
              : {
                  mode: 'blog',
                  title: form.title.trim(),
                  slug: targetSlug,
                  blogCategory: form.blogCategory.trim() || 'Movers',
                  readTime: form.readTime.trim() || '3 min read',
                  featuredImage: form.featuredImage.trim(),
                  excerpt: form.excerpt.trim(),
                  bodyHtml: form.bodyHtml,
                  isPublished: form.isPublished,
                  seo: seoPayload,
                }
          ),
        }
      );

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        storage?: string;
        page?: CompiledPage;
      };
      if (res.ok && data.ok) {
        setNotice({
          type: 'success',
          text: `Saved blog post (${data.storage}) at ${data.page?.route}`,
        });
        await loadBlogs();
        setMode('list');
        router.replace('/admin/blogs/');
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to save blog post.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Failed to save blog post. Check server logs.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slug: string) => {
    if (!confirm(`Delete blog "/${slug}/"?`)) return;
    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(slug)}/`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setNotice({ type: 'success', text: `Deleted "/${slug}/".` });
        await loadBlogs();
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to delete blog.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error deleting blog.' });
    }
  };

  const filtered = blogs.filter((b) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return b.title.toLowerCase().includes(q) || b.route.toLowerCase().includes(q);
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
        {mode === 'list' ? (
          <>
            <div className="adm-card__header">
              <h2>Blogs &amp; Articles ({filtered.length})</h2>
              <div className="adm-actions">
                <input
                  className="adm-input"
                  style={{ width: 220 }}
                  placeholder="Search blog posts..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                <button
                  className="adm-btn adm-btn--primary"
                  onClick={() => {
                    const todayIso = new Date().toISOString().slice(0, 10);
                    setForm({ ...EMPTY_BLOG, publishedDate: todayIso, updatedDate: todayIso });
                    setEditorTab('content');
                    setBodyMode('ckeditor');
                    setMode('form');
                  }}
                >
                  + Add New Blog
                </button>
              </div>
            </div>

            <div className="adm-table-wrap">
              <table className="adm-table adm-table--responsive">
                <thead>
                  <tr>
                    <th style={{ width: '28%' }}>Title</th>
                    <th style={{ width: '23%' }}>Route</th>
                    <th style={{ width: '8%' }}>Views</th>
                    <th style={{ width: '8%' }}>Status</th>
                    <th style={{ width: '10%' }}>Posted</th>
                    <th style={{ width: '10%' }}>Updated</th>
                    <th style={{ width: '13%' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((post) => (
                    <tr key={post.slug}>
                      <td data-label="Title">
                        <strong className="adm-truncate" title={post.title}>
                          {post.title}
                        </strong>
                      </td>
                      <td data-label="Route">
                        <code className="adm-truncate" title={post.route}>
                          {post.route}
                        </code>
                      </td>
                      <td data-label="Views">
                        <span className="adm-badge adm-badge--blue">
                          {post.viewCount ?? 0}
                        </span>
                      </td>
                      <td data-label="Status">
                        <span
                          className={`adm-badge ${
                            post.isPublished === false ? '' : 'adm-badge--green'
                          }`}
                        >
                          {post.isPublished === false ? 'Draft' : 'Live'}
                        </span>
                      </td>
                      <td data-label="Posted">
                        {post.publishedDate ? formatBlogDate(post.publishedDate) : '—'}
                      </td>
                      <td data-label="Updated">
                        {post.lastmod ? formatBlogDate(post.lastmod) : '—'}
                      </td>
                      <td data-label="Actions">
                        <div className="adm-actions">
                          <button
                            className="adm-btn adm-btn--navy adm-btn--sm"
                            onClick={() => openEdit(post.slug)}
                          >
                            Edit
                          </button>
                          <a
                            href={post.route}
                            target="_blank"
                            rel="noreferrer"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                          >
                            View
                          </a>
                          <button
                            className="adm-btn adm-btn--danger adm-btn--sm"
                            onClick={() => handleDelete(post.slug)}
                          >
                            Delete
                          </button>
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
          <form onSubmit={handleSave} noValidate>
            <div className="adm-card__header">
              <h2>
                {form.editingSlug ? `Edit Blog: /${form.editingSlug}/` : 'Create New Blog Post'}
              </h2>
              <div className="adm-actions">
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isPublished: e.target.checked }))
                    }
                  />
                  Published
                </label>
                <button className="adm-btn adm-btn--primary adm-btn--sm" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : form.editingSlug ? 'Update Blog' : 'Publish Blog'}
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost adm-btn--sm"
                  onClick={() => {
                    setMode('list');
                    router.replace('/admin/blogs/');
                  }}
                >
                  ← Back
                </button>
              </div>
            </div>

            <div className="adm-subtabs">
              <button
                type="button"
                className={`adm-subtab${editorTab === 'content' ? ' is-active' : ''}`}
                onClick={() => setEditorTab('content')}
              >
                1. Post Details &amp; CKEditor
              </button>
              <button
                type="button"
                className={`adm-subtab${editorTab === 'seo' ? ' is-active' : ''}`}
                onClick={() => setEditorTab('seo')}
              >
                2. SEO &amp; Social Tags
              </button>
              <button
                type="button"
                className={`adm-subtab${editorTab === 'faq' ? ' is-active' : ''}`}
                onClick={() => setEditorTab('faq')}
              >
                3. FAQ Section ({form.faqItems.length})
              </button>
              <button
                type="button"
                className={`adm-subtab${editorTab === 'schema' ? ' is-active' : ''}`}
                onClick={() => setEditorTab('schema')}
              >
                4. JSON-LD Schema
              </button>
            </div>

            {editorTab === 'content' && (
              <>
                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label>Blog Post Title *</label>
                    <input
                      className="adm-input"
                      value={form.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          title,
                          slug: prev.editingSlug ? prev.slug : toSlug(title),
                        }));
                      }}
                    />
                  </div>
                  <div className="adm-field">
                    <label>URL Slug *</label>
                    <input
                      className="adm-input"
                      disabled={Boolean(form.editingSlug)}
                      value={form.slug}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, slug: toSlug(e.target.value) }))
                      }
                    />
                  </div>
                </div>

                <div className="adm-grid-3">
                  <div className="adm-field">
                    <label>Blog Category</label>
                    <input
                      className="adm-input"
                      value={form.blogCategory}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, blogCategory: e.target.value }))
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label>Read Time</label>
                    <input
                      className="adm-input"
                      value={form.readTime}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, readTime: e.target.value }))
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label>
                      Posted Date{form.updatedDate ? ` · Updated ${formatBlogDate(form.updatedDate)}` : ''}
                    </label>
                    <input
                      type="date"
                      className="adm-input"
                      value={form.publishedDate}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, publishedDate: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="adm-field">
                  <label>Excerpt / Short Summary</label>
                  <input
                    className="adm-input"
                    value={form.excerpt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, excerpt: e.target.value }))
                    }
                  />
                </div>

                {/* Featured Image URL + Local Upload Option */}
                <div className="adm-field">
                  <label>Featured Image (Paste URL or Upload from Device)</label>
                  <div className="adm-featured-img-box">
                    <div className="adm-featured-img-preview">
                      {form.featuredImage ? (
                        <img src={form.featuredImage} alt="Featured preview" />
                      ) : (
                        <span>No image</span>
                      )}
                    </div>
                    <div className="adm-featured-img-controls">
                      <input
                        className="adm-input"
                        placeholder="/images/uploads/blog/... or https://..."
                        value={form.featuredImage}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, featuredImage: e.target.value }))
                        }
                      />
                      <div className="adm-actions">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={uploading}
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUpload(f);
                            e.currentTarget.value = '';
                          }}
                        />
                        <button
                          type="button"
                          className="adm-btn adm-btn--navy adm-btn--sm"
                          disabled={uploading}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {uploading ? 'Uploading...' : '📁 Upload Local Image'}
                        </button>
                        {form.featuredImage && (
                          <button
                            type="button"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                            onClick={() => setForm((prev) => ({ ...prev, featuredImage: '' }))}
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* CKEditor + Raw HTML Switch */}
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <div className="adm-card__header" style={{ marginBottom: 6 }}>
                    <label>Article Body</label>
                    <div className="adm-actions">
                      <button
                        type="button"
                        className={`adm-btn adm-btn--sm ${
                          bodyMode === 'ckeditor' ? 'adm-btn--navy' : 'adm-btn--ghost'
                        }`}
                        onClick={() => setBodyMode('ckeditor')}
                      >
                        CKEditor (Visual)
                      </button>
                      <button
                        type="button"
                        className={`adm-btn adm-btn--sm ${
                          bodyMode === 'html' ? 'adm-btn--navy' : 'adm-btn--ghost'
                        }`}
                        onClick={() => setBodyMode('html')}
                      >
                        Raw HTML
                      </button>
                    </div>
                  </div>

                  {bodyMode === 'ckeditor' ? (
                    <CKEditorField
                      value={form.bodyHtml}
                      onChange={(html) => setForm((prev) => ({ ...prev, bodyHtml: html }))}
                    />
                  ) : (
                    <textarea
                      className="adm-textarea admin-textarea--code"
                      rows={10}
                      value={form.bodyHtml}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, bodyHtml: e.target.value }))
                      }
                    />
                  )}
                </div>
              </>
            )}

            {editorTab === 'seo' && (
              <>
                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label>Meta Title ({form.metaTitle.length} chars)</label>
                    <input
                      className="adm-input"
                      placeholder="Defaults to Title | Galaxy Movers Calgary"
                      value={form.metaTitle}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, metaTitle: e.target.value }))
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label>Robots</label>
                    <select
                      className="adm-select"
                      value={form.robots}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, robots: e.target.value }))
                      }
                    >
                      <option value="index, follow">index, follow</option>
                      <option value="noindex, follow">noindex, follow</option>
                      <option value="noindex, nofollow">noindex, nofollow</option>
                    </select>
                  </div>
                </div>

                <div className="adm-field">
                  <label>Meta Description ({form.metaDescription.length} chars)</label>
                  <textarea
                    className="adm-textarea"
                    rows={2}
                    value={form.metaDescription}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, metaDescription: e.target.value }))
                    }
                  />
                </div>

                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label>Canonical URL</label>
                    <input
                      className="adm-input"
                      value={form.canonical}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, canonical: e.target.value }))
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label>Keywords</label>
                    <input
                      className="adm-input"
                      value={form.keywords}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, keywords: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label>Open Graph Title</label>
                    <input
                      className="adm-input"
                      value={form.ogTitle}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, ogTitle: e.target.value }))
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label>Twitter Title</label>
                    <input
                      className="adm-input"
                      value={form.twitterTitle}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, twitterTitle: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="adm-grid-2">
                  <ImageUploadField
                    label="Open Graph (OG) Image"
                    folder="seo"
                    value={form.ogImage}
                    onChange={(url) => setForm((prev) => ({ ...prev, ogImage: url }))}
                    onUploaded={(url) =>
                      setNotice({ type: 'success', text: `Uploaded OG image: ${url}` })
                    }
                    onError={(msg) => setNotice({ type: 'error', text: msg })}
                  />
                  <ImageUploadField
                    label="Twitter Card Image"
                    folder="seo"
                    value={form.twitterImage}
                    onChange={(url) => setForm((prev) => ({ ...prev, twitterImage: url }))}
                    onUploaded={(url) =>
                      setNotice({ type: 'success', text: `Uploaded Twitter image: ${url}` })
                    }
                    onError={(msg) => setNotice({ type: 'error', text: msg })}
                  />
                </div>
              </>
            )}

            {editorTab === 'faq' && (
              <FaqSectionEditor
                items={form.faqItems}
                onChange={(faqItems) => {
                  let base: Array<Record<string, unknown>> = [];
                  try {
                    const parsed = JSON.parse(form.jsonLdText || '[]');
                    base = Array.isArray(parsed) ? parsed : [parsed];
                  } catch {
                    base = [];
                  }
                  const nextJsonLd = upsertFaqIntoJsonLd(base, faqItems);
                  setForm((prev) => ({
                    ...prev,
                    faqItems,
                    jsonLdText: JSON.stringify(nextJsonLd, null, 2),
                  }));
                }}
                heading={form.faqHeading}
                onHeadingChange={(faqHeading) => setForm((prev) => ({ ...prev, faqHeading }))}
                showOnPage={form.showFaqSection}
                onShowOnPageChange={(showFaqSection) =>
                  setForm((prev) => ({ ...prev, showFaqSection }))
                }
              />
            )}

            {editorTab === 'schema' && (
              <div className="adm-field" style={{ marginBottom: 0 }}>
                <label>JSON-LD Structured Data (Optional)</label>
                <small>Leave blank to auto-generate BlogPosting schema.</small>
                <textarea
                  className="adm-textarea admin-textarea--code"
                  rows={12}
                  value={form.jsonLdText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, jsonLdText: e.target.value }))
                  }
                />
              </div>
            )}
          </form>
        )}
      </div>
    </>
  );
}

export default function AdminBlogsPage() {
  return (
    <Suspense fallback={<div className="adm-card">Loading blogs...</div>}>
      <BlogsManagerInner />
    </Suspense>
  );
}

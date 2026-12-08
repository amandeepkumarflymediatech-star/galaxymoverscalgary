'use client';

import { useCallback, useEffect, useState } from 'react';
import Pagination from '@/components/admin/Pagination';

interface MediaItem {
  name: string;
  url: string;
  folder: string;
  bytes: number;
  isUpload: boolean;
}

export default function AdminMediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [folder, setFolder] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadMedia = useCallback(async () => {
    const params = new URLSearchParams();
    if (folder !== 'all') params.set('folder', folder);
    if (search.trim()) params.set('q', search.trim());
    const res = await fetch(`/api/admin/media/?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as { items: MediaItem[]; total: number };
      setItems(data.items || []);
      setTotal(data.total || 0);
    }
  }, [folder, search]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const handleUpload = async (file: File) => {
    setNotice(null);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload/', { method: 'POST', body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (res.ok && data.url) {
      setNotice({ type: 'success', text: `Uploaded: ${data.url}` });
      setPage(1);
      await loadMedia();
    } else {
      setNotice({ type: 'error', text: data.error || 'Upload failed.' });
    }
  };

  const handleDelete = async (url: string) => {
    if (!confirm(`Delete ${url}?`)) return;
    const res = await fetch(`/api/admin/media/?url=${encodeURIComponent(url)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setNotice({ type: 'success', text: `Deleted ${url}` });
      await loadMedia();
    }
  };

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setNotice({ type: 'success', text: `Copied ${url}` });
    } catch {
      setNotice({ type: 'success', text: `URL: ${url}` });
    }
  };

  const paged = items.slice((page - 1) * pageSize, page * pageSize);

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
        <div className="adm-card__header">
          <h2>Media Library ({total} images)</h2>
          <div className="adm-actions">
            <select
              className="adm-select"
              style={{ width: 165 }}
              value={folder}
              onChange={(e) => {
                setFolder(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Folders</option>
              <option value="uploads">Uploaded Images</option>
              <option value="hero">Hero</option>
              <option value="services">Services</option>
              <option value="locations">Locations</option>
              <option value="logo">Logos</option>
            </select>
            <input
              className="adm-input"
              style={{ width: 210 }}
              placeholder="Search image..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <label className="adm-btn adm-btn--primary" style={{ cursor: 'pointer' }}>
              + Upload Image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUpload(f);
                }}
              />
            </label>
          </div>
        </div>

        <div className="adm-media-grid">
          {paged.map((item) => (
            <div key={item.url} className="adm-media-card">
              <div className="adm-media-thumb">
                <img src={item.url} alt={item.name} loading="lazy" />
              </div>
              <div className="adm-media-meta">
                <div className="adm-media-name adm-truncate" title={item.url}>
                  {item.name}
                </div>
                <small style={{ color: '#64748b' }}>
                  {(item.bytes / 1024).toFixed(1)} KB
                </small>
                <div className="adm-actions">
                  <button
                    type="button"
                    className="adm-btn adm-btn--ghost adm-btn--sm"
                    onClick={() => copyUrl(item.url)}
                  >
                    Copy URL
                  </button>
                  {item.isUpload && (
                    <button
                      type="button"
                      className="adm-btn adm-btn--danger adm-btn--sm"
                      onClick={() => handleDelete(item.url)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <Pagination
          currentPage={page}
          totalItems={items.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          pageSizeOptions={[8, 12, 24, 48]}
        />
      </div>
    </>
  );
}

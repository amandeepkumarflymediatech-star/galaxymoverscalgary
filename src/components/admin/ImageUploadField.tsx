'use client';

import { useRef, useState } from 'react';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: 'blog' | 'seo';
  placeholder?: string;
  helperText?: string;
  onUploaded?: (url: string) => void;
  onError?: (message: string) => void;
}

export default function ImageUploadField({
  label,
  value,
  onChange,
  folder = 'seo',
  placeholder = '/images/uploads/seo/... or https://...',
  helperText,
  onUploaded,
  onError,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/admin/upload/', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (res.ok && data.url) {
        onChange(data.url);
        onUploaded?.(data.url);
      } else {
        onError?.(data.error || 'Image upload failed.');
      }
    } catch {
      onError?.('Network error uploading image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="adm-field">
      <label>{label}</label>
      {helperText && <small>{helperText}</small>}
      <div className="adm-featured-img-box">
        <div className="adm-featured-img-preview">
          {value ? <img src={value} alt={label} /> : <span>No image</span>}
        </div>
        <div className="adm-featured-img-controls">
          <input
            className="adm-input"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <div className="adm-actions">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={uploading}
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.currentTarget.value = '';
              }}
            />
            <button
              type="button"
              className="adm-btn adm-btn--navy adm-btn--sm"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? 'Uploading...' : '📁 Upload Local Image'}
            </button>
            {value && (
              <button
                type="button"
                className="adm-btn adm-btn--ghost adm-btn--sm"
                onClick={() => onChange('')}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import Pagination from '@/components/admin/Pagination';
import { extractFaqFromHtmlClient, type FaqItem } from '@/lib/faq';

interface FaqSectionEditorProps {
  items: FaqItem[];
  onChange: (items: FaqItem[]) => void;
  heading: string;
  onHeadingChange: (val: string) => void;
  showOnPage: boolean;
  onShowOnPageChange: (val: boolean) => void;
  sourceHtmlForImport?: string;
}

export default function FaqSectionEditor({
  items,
  onChange,
  heading,
  onHeadingChange,
  showOnPage,
  onShowOnPageChange,
  sourceHtmlForImport,
}: FaqSectionEditorProps) {
  const [page, setPage] = useState(1);
  const pageSize = 3;

  const addItem = () => {
    const next = [...items, { question: '', answer: '' }];
    onChange(next);
    setPage(Math.max(1, Math.ceil(next.length / pageSize)));
  };

  const updateItem = (idx: number, field: 'question' | 'answer', value: string) => {
    const next = items.map((item, i) => (i === idx ? { ...item, [field]: value } : item));
    onChange(next);
  };

  const removeItem = (idx: number) => {
    const next = items.filter((_, i) => i !== idx);
    onChange(next);
    const maxPage = Math.max(1, Math.ceil(next.length / pageSize));
    if (page > maxPage) setPage(maxPage);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const handleImportFromHtml = () => {
    if (!sourceHtmlForImport) return;
    const extracted = extractFaqFromHtmlClient(sourceHtmlForImport);
    if (extracted.length > 0) {
      onChange(extracted);
      setPage(1);
    }
  };

  const startIdx = (page - 1) * pageSize;
  const pagedItems = items.slice(startIdx, startIdx + pageSize);

  return (
    <div>
      <div className="adm-grid-2" style={{ alignItems: 'end', marginBottom: 10 }}>
        <div className="adm-field" style={{ marginBottom: 0 }}>
          <label>FAQ Section Heading</label>
          <input
            className="adm-input"
            placeholder="Frequently Asked Questions"
            value={heading}
            onChange={(e) => onHeadingChange(e.target.value)}
          />
        </div>
        <div className="adm-actions" style={{ justifyContent: 'space-between', paddingBottom: 4 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.88rem' }}>
            <input
              type="checkbox"
              checked={showOnPage}
              onChange={(e) => onShowOnPageChange(e.target.checked)}
            />
            Show FAQ accordion on page
          </label>
          <div className="adm-actions">
            {sourceHtmlForImport && (
              <button
                type="button"
                className="adm-btn adm-btn--ghost adm-btn--sm"
                onClick={handleImportFromHtml}
              >
                Import from HTML
              </button>
            )}
            <button
              type="button"
              className="adm-btn adm-btn--navy adm-btn--sm"
              onClick={addItem}
            >
              + Add FAQ
            </button>
          </div>
        </div>
      </div>

      <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: '#64748b' }}>
        Every Q&amp;A added here automatically syncs <code>FAQPage</code> JSON-LD structured data for
        Google Rich Results.
      </p>

      {items.length === 0 ? (
        <div
          style={{
            border: '1px dashed #cbd5e1',
            borderRadius: 10,
            padding: 20,
            textAlign: 'center',
            color: '#64748b',
            background: '#f8fafc',
          }}
        >
          No FAQs added yet. Click <strong>+ Add FAQ</strong> to add your first Question &amp; Answer.
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pagedItems.map((item, localIdx) => {
              const globalIdx = startIdx + localIdx;
              return (
                <div
                  key={globalIdx}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: 12,
                    background: '#f8fafc',
                  }}
                >
                  <div className="adm-card__header" style={{ marginBottom: 8 }}>
                    <strong style={{ fontSize: '0.86rem', color: '#071b4d' }}>
                      FAQ #{globalIdx + 1}
                    </strong>
                    <div className="adm-actions">
                      <button
                        type="button"
                        className="adm-btn adm-btn--ghost adm-btn--sm"
                        disabled={globalIdx === 0}
                        onClick={() => moveItem(globalIdx, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn--ghost adm-btn--sm"
                        disabled={globalIdx === items.length - 1}
                        onClick={() => moveItem(globalIdx, 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn--danger adm-btn--sm"
                        onClick={() => removeItem(globalIdx)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="adm-grid-2">
                    <div className="adm-field" style={{ marginBottom: 0 }}>
                      <label>Question</label>
                      <input
                        className="adm-input"
                        placeholder="e.g., How much do Calgary movers cost?"
                        value={item.question}
                        onChange={(e) => updateItem(globalIdx, 'question', e.target.value)}
                      />
                    </div>
                    <div className="adm-field" style={{ marginBottom: 0 }}>
                      <label>Answer</label>
                      <textarea
                        className="adm-textarea"
                        rows={2}
                        style={{ minHeight: 42 }}
                        placeholder="Write a clear, helpful answer..."
                        value={item.answer}
                        onChange={(e) => updateItem(globalIdx, 'answer', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {items.length > pageSize && (
            <Pagination
              currentPage={page}
              totalItems={items.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}

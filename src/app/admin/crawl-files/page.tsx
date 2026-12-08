'use client';

import { useEffect, useState } from 'react';

export default function AdminCrawlFilesPage() {
  const [tab, setTab] = useState<'robots' | 'llms' | 'endpoints'>('robots');
  const [robotsTxt, setRobotsTxt] = useState('');
  const [llmsTxt, setLlmsTxt] = useState('');
  const [defaultRobots, setDefaultRobots] = useState('');
  const [defaultLlms, setDefaultLlms] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings/')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) {
          setRobotsTxt(d.settings.robots_txt || '');
          setLlmsTxt(d.settings.llms_txt || '');
        }
        if (d?.defaults) {
          setDefaultRobots(d.defaults.robots_txt || '');
          setDefaultLlms(d.defaults.llms_txt || '');
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          robots_txt: robotsTxt,
          llms_txt: llmsTxt,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; storage?: string; error?: string };
      if (res.ok && data.ok) {
        setNotice({
          type: 'success',
          text: `Saved robots.txt & llms.txt configuration (${data.storage}).`,
        });
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to save crawl files.' });
      }
    } finally {
      setSaving(false);
    }
  };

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
        <form onSubmit={handleSave}>
          <div className="adm-card__header">
            <h2>Sitemap, Robots &amp; LLMs Files</h2>
            <button className="adm-btn adm-btn--primary adm-btn--sm" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>

          <div className="adm-subtabs">
            <button
              type="button"
              className={`adm-subtab${tab === 'robots' ? ' is-active' : ''}`}
              onClick={() => setTab('robots')}
            >
              robots.txt
            </button>
            <button
              type="button"
              className={`adm-subtab${tab === 'llms' ? ' is-active' : ''}`}
              onClick={() => setTab('llms')}
            >
              llms.txt / llms.text
            </button>
            <button
              type="button"
              className={`adm-subtab${tab === 'endpoints' ? ' is-active' : ''}`}
              onClick={() => setTab('endpoints')}
            >
              Live Endpoints &amp; Sitemap
            </button>
          </div>

          {tab === 'robots' && (
            <div className="adm-field" style={{ marginBottom: 0 }}>
              <div className="adm-card__header" style={{ marginBottom: 8 }}>
                <label htmlFor="robots-txt">
                  robots.txt {robotsTxt.trim() ? '(Custom Override Active)' : '(Auto-Generated Active)'}
                </label>
                <div className="adm-actions">
                  <button
                    type="button"
                    className="adm-btn adm-btn--ghost adm-btn--sm"
                    onClick={() => setRobotsTxt(defaultRobots)}
                  >
                    Load Default
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn--ghost adm-btn--sm"
                    onClick={() => setRobotsTxt('')}
                  >
                    Auto Mode (Clear)
                  </button>
                </div>
              </div>
              <small>
                Leave blank to serve dynamic default rules automatically, or paste custom directives.
              </small>
              <textarea
                id="robots-txt"
                className="adm-textarea admin-textarea--code"
                rows={12}
                placeholder={defaultRobots}
                value={robotsTxt}
                onChange={(e) => setRobotsTxt(e.target.value)}
              />
            </div>
          )}

          {tab === 'llms' && (
            <div className="adm-field" style={{ marginBottom: 0 }}>
              <div className="adm-card__header" style={{ marginBottom: 8 }}>
                <label htmlFor="llms-txt">
                  llms.txt {llmsTxt.trim() ? '(Custom Override Active)' : '(Auto-Generated from Live Pages & Blogs)'}
                </label>
                <div className="adm-actions">
                  <button
                    type="button"
                    className="adm-btn adm-btn--ghost adm-btn--sm"
                    onClick={() => setLlmsTxt(defaultLlms)}
                  >
                    Load Auto Preview
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn--ghost adm-btn--sm"
                    onClick={() => setLlmsTxt('')}
                  >
                    Auto Mode (Clear)
                  </button>
                </div>
              </div>
              <small>
                Leave blank to auto-generate Markdown from all published, indexable pages and blog posts
                in real time. Served at both <code>/llms.txt</code> and <code>/llms.text</code>.
              </small>
              <textarea
                id="llms-txt"
                className="adm-textarea adm-textarea--code"
                rows={12}
                placeholder={defaultLlms.slice(0, 800)}
                value={llmsTxt}
                onChange={(e) => setLlmsTxt(e.target.value)}
              />
            </div>
          )}

          {tab === 'endpoints' && (
            <div>
              <p style={{ marginTop: 0, color: '#475569' }}>
                All crawl and AI discovery files are generated dynamically on every request from
                MySQL and your SEO <code>robots</code> directives. Pages marked{' '}
                <code>noindex</code> or unpublished are automatically excluded from{' '}
                <code>/sitemap.xml</code> and <code>/llms.txt</code>.
              </p>
              <div className="adm-actions">
                <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="adm-btn adm-btn--navy">
                  Open /sitemap.xml ↗
                </a>
                <a href="/robots.txt" target="_blank" rel="noreferrer" className="adm-btn adm-btn--navy">
                  Open /robots.txt ↗
                </a>
                <a href="/llms.txt" target="_blank" rel="noreferrer" className="adm-btn adm-btn--navy">
                  Open /llms.txt ↗
                </a>
                <a href="/llms.text" target="_blank" rel="noreferrer" className="adm-btn adm-btn--ghost">
                  Open /llms.text ↗
                </a>
              </div>
            </div>
          )}
        </form>
      </div>
    </>
  );
}

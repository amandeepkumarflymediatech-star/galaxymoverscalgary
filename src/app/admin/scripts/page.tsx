'use client';

import { useEffect, useState } from 'react';

export default function AdminScriptsPage() {
  const [tab, setTab] = useState<'header' | 'footer'>('header');
  const [headerScripts, setHeaderScripts] = useState('');
  const [footerScripts, setFooterScripts] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings/')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) {
          setHeaderScripts(d.settings.header_scripts || '');
          setFooterScripts(d.settings.footer_scripts || '');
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
          header_scripts: headerScripts,
          footer_scripts: footerScripts,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; storage?: string; error?: string };
      if (res.ok && data.ok) {
        setNotice({
          type: 'success',
          text: `Global header & footer scripts saved (${data.storage}) and applied site-wide.`,
        });
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to save global scripts.' });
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
            <h2>Global Header &amp; Footer Scripts</h2>
            <button className="adm-btn adm-btn--primary adm-btn--sm" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Global Scripts'}
            </button>
          </div>

          <div className="adm-subtabs">
            <button
              type="button"
              className={`adm-subtab${tab === 'header' ? ' is-active' : ''}`}
              onClick={() => setTab('header')}
            >
              Header Scripts (&lt;head&gt;)
            </button>
            <button
              type="button"
              className={`adm-subtab${tab === 'footer' ? ' is-active' : ''}`}
              onClick={() => setTab('footer')}
            >
              Footer Scripts (before &lt;/body&gt;)
            </button>
          </div>

          {tab === 'header' && (
            <div className="adm-field" style={{ marginBottom: 0 }}>
              <label htmlFor="header-scripts">Global Header Scripts (&lt;head&gt;)</label>
              <small>
                Supports &lt;script&gt;, &lt;meta&gt;, &lt;link&gt;, and &lt;style&gt; tags (e.g.,
                Google Tag Manager, Meta Pixel, Search Console verification).
              </small>
              <div className="adm-toolbar">
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost adm-btn--sm"
                  onClick={() =>
                    setHeaderScripts((s) =>
                      `${s}\n<meta name="google-site-verification" content="YOUR_TOKEN_HERE">`.trim()
                    )
                  }
                >
                  + Verification Meta
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost adm-btn--sm"
                  onClick={() =>
                    setHeaderScripts((s) =>
                      `${s}\n<script>\n  // Custom header script\n</script>`.trim()
                    )
                  }
                >
                  + Inline &lt;script&gt;
                </button>
              </div>
              <textarea
                id="header-scripts"
                className="adm-textarea adm-textarea--code"
                rows={13}
                placeholder={`<!-- Example: Google Tag Manager / Meta Pixel -->\n<script>\n  console.log('Header script active');\n</script>`}
                value={headerScripts}
                onChange={(e) => setHeaderScripts(e.target.value)}
              />
            </div>
          )}

          {tab === 'footer' && (
            <div className="adm-field" style={{ marginBottom: 0 }}>
              <label htmlFor="footer-scripts">Global Footer Scripts (before &lt;/body&gt;)</label>
              <small>
                Supports &lt;script&gt;, &lt;noscript&gt;, and &lt;style&gt; tags (e.g., live chat
                widgets, conversion pixels, custom JS).
              </small>
              <div className="adm-toolbar">
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost adm-btn--sm"
                  onClick={() =>
                    setFooterScripts((s) =>
                      `${s}\n<script src="https://example.com/widget.js" defer></script>`.trim()
                    )
                  }
                >
                  + External &lt;script&gt;
                </button>
              </div>
              <textarea
                id="footer-scripts"
                className="adm-textarea adm-textarea--code"
                rows={13}
                placeholder={`<!-- Example: Chat widget or footer tracking script -->\n<script>\n  console.log('Footer script active');\n</script>`}
                value={footerScripts}
                onChange={(e) => setFooterScripts(e.target.value)}
              />
            </div>
          )}
        </form>
      </div>
    </>
  );
}

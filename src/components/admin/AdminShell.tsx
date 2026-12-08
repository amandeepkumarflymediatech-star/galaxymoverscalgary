'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export interface AdminSessionState {
  authenticated: boolean;
  username?: string;
  mysqlConfigured?: boolean;
  isDefaultPassword?: boolean;
}

interface AdminContextValue {
  session: AdminSessionState;
  refreshSession: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdminContext() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdminContext must be used inside AdminShell');
  return ctx;
}

const NAV_ITEMS = [
  {
    href: '/admin/',
    label: 'Overview',
    section: 'Workspace',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    href: '/admin/blogs/',
    label: 'Blogs',
    section: 'Content & SEO',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    href: '/admin/pages/',
    label: 'All Pages & SEO',
    section: 'Content & SEO',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    href: '/admin/faqs/',
    label: 'FAQ Manager',
    section: 'Content & SEO',
    icon: (
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" />
        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  },
  {
    href: '/admin/media/',
    label: 'Media Library',
    section: 'Content & SEO',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    ),
  },
  {
    href: '/admin/scripts/',
    label: 'Header & Footer Scripts',
    section: 'Global Settings',
    icon: (
      <svg viewBox="0 0 24 24">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
  {
    href: '/admin/crawl-files/',
    label: 'Sitemap, Robots & LLMs',
    section: 'Global Settings',
    icon: (
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
  {
    href: '/admin/leads/',
    label: 'Form Leads',
    section: 'CRM',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
];

function getPageTitle(pathname: string | null): string {
  if (!pathname) return 'Admin Dashboard';
  if (pathname.startsWith('/admin/blogs')) return 'Blogs Manager';
  if (pathname.startsWith('/admin/pages')) return 'All Pages & SEO Editor';
  if (pathname.startsWith('/admin/faqs')) return 'FAQ Section Manager';
  if (pathname.startsWith('/admin/scripts')) return 'Global Header & Footer Scripts';
  if (pathname.startsWith('/admin/crawl-files')) return 'Sitemap, Robots & LLMs Files';
  if (pathname.startsWith('/admin/leads')) return 'Quote & Contact Leads';
  if (pathname.startsWith('/admin/media')) return 'Media Library';
  return 'Dashboard Overview';
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [session, setSession] = useState<AdminSessionState | null>(null);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/me/');
      if (res.ok) {
        const data = (await res.json()) as AdminSessionState;
        setSession(data);
      } else {
        setSession({ authenticated: false });
      }
    } catch {
      setSession({ authenticated: false });
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        await refreshSession();
      } else {
        const data = (await res.json()) as { error?: string };
        setLoginError(data.error || 'Invalid credentials.');
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout/', { method: 'POST' });
    setSession({ authenticated: false });
  };

  if (session === null) {
    return (
      <div className="adm-loading-screen">
        <div className="adm-card" style={{ padding: '24px 36px' }}>
          Loading Galaxy Movers Admin...
        </div>
      </div>
    );
  }

  if (!session.authenticated) {
    return (
      <div className="adm-login-screen">
        <div className="adm-login-card">
          <div className="adm-login-brand">
            <img src="/images/logo/galaxy-movers-logo.png" alt="Galaxy Movers Calgary" />
          </div>
          <h1>Admin Sign In</h1>
          <p>Manage blogs, dynamic pages, SEO metadata, global scripts, and leads.</p>
          {loginError && <div className="adm-alert adm-alert--error">{loginError}</div>}
          <form onSubmit={handleLogin}>
            <div className="adm-field">
              <label htmlFor="adm-login-user">Username</label>
              <input
                id="adm-login-user"
                className="adm-input"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="adm-field">
              <label htmlFor="adm-login-pass">Password</label>
              <input
                id="adm-login-pass"
                className="adm-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button
              className="adm-btn adm-btn--primary"
              type="submit"
              disabled={loggingIn}
              style={{ width: '100%' }}
            >
              {loggingIn ? 'Signing in...' : 'Sign In to Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const normalizedPath = pathname?.endsWith('/') ? pathname : `${pathname}/`;

  return (
    <AdminContext.Provider value={{ session, refreshSession }}>
      <div className={`adm-layout${collapsed ? ' is-collapsed' : ''}`}>
        <div
          className={`adm-backdrop${mobileOpen ? ' is-visible' : ''}`}
          onClick={() => setMobileOpen(false)}
        />

        <aside
          className={`adm-sidebar${mobileOpen ? ' is-mobile-open' : ''}`}
          aria-label="Admin sidebar navigation"
        >
          <div className="adm-sidebar__header">
            <Link href="/admin/" className="adm-sidebar__logo">
              <span className="adm-sidebar__logo-badge">
                <img src="/images/logo/galaxy-movers-logo.png" alt="Galaxy Movers" />
              </span>
              <span className="adm-sidebar__brand-text">
                <strong>Galaxy Movers</strong>
                <span>Next.js CMS</span>
              </span>
            </Link>
            <button
              type="button"
              className="adm-sidebar__close"
              aria-label="Close sidebar"
              onClick={() => setMobileOpen(false)}
            >
              ✕
            </button>
          </div>

          <nav className="adm-sidebar__nav">
            {NAV_ITEMS.map((item, idx) => {
              const showSection =
                idx === 0 || NAV_ITEMS[idx - 1].section !== item.section;
              const isActive =
                item.href === '/admin/'
                  ? normalizedPath === '/admin/'
                  : normalizedPath?.startsWith(item.href);

              return (
                <div key={item.href}>
                  {showSection && (
                    <div className="adm-nav-section-label">{item.section}</div>
                  )}
                  <Link
                    href={item.href}
                    className={`adm-nav-item${isActive ? ' is-active' : ''}`}
                    title={item.label}
                  >
                    {item.icon}
                    <span className="adm-nav-label">{item.label}</span>
                  </Link>
                </div>
              );
            })}
          </nav>

          <div className="adm-sidebar__footer">
            <div className="adm-db-pill" title={session.mysqlConfigured ? 'MySQL Connected' : 'Local JSON Mode'}>
              <span
                className={`adm-db-dot ${session.mysqlConfigured ? 'is-ok' : 'is-warn'}`}
              />
              <span className="adm-sidebar__footer-text">
                {session.mysqlConfigured ? 'MySQL Active' : 'Local JSON Mode'}
              </span>
            </div>
            <Link href="/" className="adm-nav-item" target="_blank" title="View Live Website">
              <svg viewBox="0 0 24 24">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              <span className="adm-nav-label">View Live Site</span>
            </Link>
            <button
              type="button"
              className="adm-nav-item"
              onClick={handleLogout}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', width: '100%' }}
              title="Sign Out"
            >
              <svg viewBox="0 0 24 24">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span className="adm-nav-label">Sign Out</span>
            </button>
          </div>
        </aside>

        <div className="adm-main">
          <header className="adm-topbar">
            <div className="adm-topbar__left">
              <button
                type="button"
                className="adm-icon-btn adm-mobile-menu-btn"
                aria-label="Open menu"
                onClick={() => setMobileOpen(true)}
              >
                <svg viewBox="0 0 24 24">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <button
                type="button"
                className="adm-icon-btn adm-desktop-collapse-btn"
                aria-label="Toggle sidebar"
                onClick={() => setCollapsed((c) => !c)}
              >
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                </svg>
              </button>
              <h1 className="adm-topbar__title">{getPageTitle(pathname)}</h1>
            </div>

            <div className="adm-topbar__right">
              <Link href="/admin/blogs/?new=1" className="adm-btn adm-btn--primary adm-btn--sm">
                + New Blog
              </Link>
              <Link
                href="/admin/pages/?new=1"
                className="adm-btn adm-btn--navy adm-btn--sm adm-topbar-hide-mobile"
              >
                + New Page
              </Link>
              <span className="adm-user-chip">{session.username}</span>
            </div>
          </header>

          <main className="adm-content">
            {session.isDefaultPassword && (
              <div className="adm-alert adm-alert--warn">
                Using default admin password. Set <code>ADMIN_USERNAME</code>,{' '}
                <code>ADMIN_PASSWORD</code>, and <code>ADMIN_SECRET</code> in{' '}
                <code>.env.local</code> for production.
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}

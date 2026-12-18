'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import ChristmasTree from '@/components/ChristmasTree';

interface NavLinkItem {
  label: string;
  href: string;
}

interface NavGroup {
  id: string;
  label: string;
  dropdownClass: string;
  links: NavLinkItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'about',
    label: 'About Us',
    dropdownClass: 'dropdown-menu--about',
    links: [
      { label: 'About Us', href: '/about-us/' },
      { label: 'Locations', href: '/locations/' },
      { label: 'Our Work', href: '/photo-gallery/' },
      { label: 'Blog', href: '/blog/' },
      { label: 'License', href: '/business-license/' },
      { label: 'Testimonials', href: '/testimonials/' },
      { label: 'Insurance and Policy Claims', href: '/insurance-and-policy-claims/' },
    ],
  },
  {
    id: 'residential',
    label: 'Residential',
    dropdownClass: 'dropdown-menu--mega',
    links: [
      { label: 'House Removal', href: '/house-removal/' },
      { label: 'Storage Services', href: '/storage-services/' },
      { label: 'Manpower Only', href: '/manpower-only/' },
      { label: 'Appliances Moving', href: '/appliances-moving/' },
      { label: 'Piano Moving', href: '/piano-moving/' },
      { label: 'Seniors Moving', href: '/seniors-moving/' },
      { label: 'Student Moving', href: '/student-moving/' },
      { label: 'Packaging Materials', href: '/packaging-materials/' },
      { label: 'Junk Removal', href: '/junk-removal/' },
      { label: 'Antique and Art Moving', href: '/antique-and-art-moving/' },
      { label: 'Furniture Transportation', href: '/furniture-transportation/' },
      { label: 'Condo and Apartment Moving', href: '/condo-and-apartment-moving/' },
    ],
  },
  {
    id: 'business',
    label: 'Business Moving',
    dropdownClass: 'dropdown-menu--mega',
    links: [
      { label: 'Commercial Moving', href: '/commercial-moving/' },
      { label: 'Business Factory Moving', href: '/business-factory-move/' },
      { label: 'Office Relocations', href: '/office-relocations/' },
      { label: 'Office Furniture Moving', href: '/office-furniture-moving/' },
      { label: 'White Gloves Service For B2B', href: '/white-gloves-service-for-b2b/' },
      { label: 'Transportation of Items', href: '/transportation-of-items/' },
      { label: 'IT and Computer Equipment Moving', href: '/it-and-computer-equipment-moving/' },
      { label: 'School Moving and Public Areas Moving', href: '/school-moving-and-public-areas-moving/' },
      { label: 'Installation and Removal of Furniture', href: '/installation-and-removal-of-furniture/' },
    ],
  },
  {
    id: 'long-distance',
    label: 'Long Distance',
    dropdownClass: 'dropdown-menu--long-distance',
    links: [
      { label: 'Employee Relocation', href: '/employee-relocation/' },
      { label: 'Cross Country Moving', href: '/cross-country-moving/' },
      { label: 'Interprovincial Moving', href: '/interprovincial-moving/' },
      { label: 'Long Distance Moving and Packing', href: '/long-distance-moving-and-packing/' },
    ],
  },
];

function normalizePath(p: string | null): string {
  if (!p) return '/';
  if (p === '/') return '/';
  return p.endsWith('/') ? p : `${p}/`;
}

export default function SiteHeader() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  const currentPath = normalizePath(pathname);

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);

  const navRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  // Close menus on route change
  useEffect(() => {
    setOpenDropdown(null);
    setMobileOpen(false);
  }, [pathname]);

  // Body lock and inert handling for mobile drawer
  useEffect(() => {
    if (isAdmin) return;
    document.body.classList.toggle('is-menu-open', mobileOpen);
    if (mobileMenuRef.current) {
      mobileMenuRef.current.inert = !mobileOpen;
    }
    return () => {
      document.body.classList.remove('is-menu-open');
    };
  }, [mobileOpen, isAdmin]);

  // Outside click, Escape key, and viewport resize handlers
  useEffect(() => {
    if (isAdmin) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (mobileOpen) {
          setMobileOpen(false);
          mobileToggleRef.current?.focus();
          return;
        }
        setOpenDropdown(null);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };

    const handleResize = () => {
      if (window.innerWidth > 1060 && mobileOpen) {
        setMobileOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleClickOutside);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileOpen, isAdmin]);

  if (isAdmin) return null;

  return (
    <>
      <header className="site-header">
        <div className="site-header__top site-header__top--desktop">
          <div className="site-header__container site-header__top-inner">
            <div className="header-contact">
              <span className="header-contact__label">Phone</span>
              <a className="header-contact__number" href="tel:4036189052">
                403-618-9052
              </a>
            </div>

            <Link className="site-brand site-brand--xmas" href="/" aria-label="Galaxy Movers Calgary home">
              <span className="xmas-santa-hat" aria-hidden="true">
                <svg viewBox="0 0 48 40" fill="none">
                  <path d="M10 31c2-13 11-23 23-24 6-.5 10 3 11 8 1 4-2 8-5 7-4-1-5-6-10-5-5 1-8 7-9 14H10Z" fill="#c71111" />
                  <rect x="6" y="29" width="28" height="8" rx="4" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
                  <circle cx="41" cy="19" r="5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
                </svg>
              </span>
              <img
                src="/images/logo/galaxy-movers-logo.png"
                alt="Galaxy Movers Calgary"
                width={220}
                height={49}
              />
            </Link>

            <div className="header-top__right">
              <ChristmasTree className="xmas-tree--header" />
              <span className="header-status">
                <span className="header-status__dot" aria-hidden="true" />
                Open 24 Hours
              </span>
              <div className="social-links social-links--header" aria-label="Social media links">
                <a
                  href="https://www.facebook.com/galaxymoversinc"
                  className="social-link"
                  aria-label="Facebook"
                  title="Facebook"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M14 8h3V4h-3c-3.3 0-5 1.9-5 5v3H6v4h3v6h4v-6h3.2l.8-4H13V9c0-.7.3-1 1-1Z" />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/galaxymoverscalgary"
                  className="social-link"
                  aria-label="Instagram"
                  title="Instagram"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle className="social-icon__dot" cx="17.3" cy="6.7" r="1" />
                  </svg>
                </a>
                <a
                  href="https://www.youtube.com/@GalaxyMoversCalgary-u9v"
                  className="social-link"
                  aria-label="YouTube"
                  title="YouTube"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M22 12s0-3.3-.4-4.9a2.5 2.5 0 0 0-1.8-1.8C18.2 4.8 12 4.8 12 4.8s-6.2 0-7.8.5a2.5 2.5 0 0 0-1.8 1.8C2 8.7 2 12 2 12s0 3.3.4 4.9a2.5 2.5 0 0 0 1.8 1.8c1.6.5 7.8.5 7.8.5s6.2 0 7.8-.5a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.9.4-4.9Z" />
                    <path d="m10 15.5 5-3.5-5-3.5v7Z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="site-header__mobile">
          <button
            ref={mobileToggleRef}
            className="mobile-menu-toggle"
            type="button"
            aria-controls="mobile-menu"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <span className="mobile-menu-toggle__bar" />
            <span className="mobile-menu-toggle__bar" />
            <span className="mobile-menu-toggle__bar" />
          </button>

          <Link
            className="site-brand site-brand--mobile site-brand--xmas"
            href="/"
            aria-label="Galaxy Movers Calgary home"
          >
            <span className="xmas-santa-hat xmas-santa-hat--mobile" aria-hidden="true">
              <svg viewBox="0 0 48 40" fill="none">
                <path d="M10 31c2-13 11-23 23-24 6-.5 10 3 11 8 1 4-2 8-5 7-4-1-5-6-10-5-5 1-8 7-9 14H10Z" fill="#c71111" />
                <rect x="6" y="29" width="28" height="8" rx="4" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
                <circle cx="41" cy="19" r="5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
              </svg>
            </span>
            <img
              src="/images/logo/galaxy-movers-logo.png"
              alt="Galaxy Movers Calgary"
              width={220}
              height={49}
            />
          </Link>

          <a
            className="mobile-call-link"
            href="tel:4036189052"
            aria-label="Call Galaxy Movers Calgary"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M7.2 3.5 9.5 3a1.5 1.5 0 0 1 1.7 1l1 3a1.5 1.5 0 0 1-.4 1.5l-1.4 1.1a14.7 14.7 0 0 0 4 4l1.1-1.4a1.5 1.5 0 0 1 1.5-.4l3 1a1.5 1.5 0 0 1 1 1.7l-.5 2.3a2.5 2.5 0 0 1-2.7 2C10.2 17.7 6.3 13.8 4.7 7.2a2.5 2.5 0 0 1 2.5-3.7Z" />
            </svg>
            <span>Call</span>
          </a>
        </div>
      </header>

      <div className="main-navigation" ref={navRef}>
        <div className="site-header__container main-navigation__inner">
          <nav className="desktop-navigation" aria-label="Primary navigation">
            <ul className="nav-list">
              <li className="nav-item">
                <Link
                  className={`nav-link${currentPath === '/' ? ' is-active' : ''}`}
                  href="/"
                >
                  Home
                </Link>
              </li>

              {NAV_GROUPS.map((group) => {
                const isOpen = openDropdown === group.id;
                const hasActiveChild = group.links.some((l) => l.href === currentPath);
                return (
                  <li
                    key={group.id}
                    className="nav-item nav-item--has-dropdown"
                    data-nav-dropdown=""
                    data-open={isOpen ? 'true' : undefined}
                    onMouseEnter={() => {
                      if (
                        document.activeElement instanceof HTMLElement &&
                        navRef.current?.contains(document.activeElement)
                      ) {
                        document.activeElement.blur();
                      }
                      setOpenDropdown(group.id);
                    }}
                    onMouseLeave={() => {
                      setOpenDropdown((prev) => (prev === group.id ? null : prev));
                    }}
                  >
                    <button
                      className={`nav-link nav-trigger${hasActiveChild ? ' is-active' : ''}`}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`desktop-dropdown-${group.id}`}
                      onClick={(event) => {
                        if (isOpen) {
                          event.currentTarget.blur();
                          setOpenDropdown(null);
                        } else {
                          setOpenDropdown(group.id);
                        }
                      }}
                    >
                      {group.label}{' '}
                      <svg
                        className="nav-trigger__chevron"
                        viewBox="0 0 16 16"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path d="m3.5 6 4.5 4.5L12.5 6" />
                      </svg>
                    </button>
                    <div
                      className={`dropdown-menu ${group.dropdownClass}`}
                      id={`desktop-dropdown-${group.id}`}
                    >
                      <div className="dropdown-menu__eyebrow">{group.label}</div>
                      <div className="dropdown-grid">
                        {group.links.map((link) => (
                          <Link
                            key={link.href}
                            className={`dropdown-link${currentPath === link.href ? ' is-active' : ''}`}
                            href={link.href}
                            onClick={() => setOpenDropdown(null)}
                          >
                            <span>{link.label}</span>
                            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                              <path d="m6 3 5 5-5 5" />
                            </svg>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}

              <li className="nav-item">
                <Link
                  className={`nav-link${currentPath === '/contact-us/' ? ' is-active' : ''}`}
                  href="/contact-us/"
                >
                  Contact Us
                </Link>
              </li>
            </ul>

            <Link className="quote-button" href="/get-a-free-quote/">
              <span>Get a Free Quote</span>
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" />
              </svg>
            </Link>
          </nav>
        </div>
        <div className="xmas-lights" aria-hidden="true">
          {Array.from({ length: 24 }, (_, idx) => (
            <span key={idx} className="xmas-lights__bulb" />
          ))}
        </div>
      </div>

      <div
        className={`mobile-menu-backdrop${mobileOpen ? ' is-visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside
        ref={mobileMenuRef}
        className={`mobile-menu${mobileOpen ? ' is-open' : ''}`}
        id="mobile-menu"
        aria-label="Mobile navigation"
        aria-hidden={!mobileOpen}
      >
        <div className="mobile-menu__header">
          <span className="mobile-menu__title">Menu</span>
          <button
            className="mobile-menu__close"
            type="button"
            aria-label="Close navigation menu"
            onClick={() => {
              setMobileOpen(false);
              mobileToggleRef.current?.focus();
            }}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>

        <nav className="mobile-navigation" aria-label="Mobile primary navigation">
          <ul className="mobile-nav-list">
            <li>
              <Link
                className={`mobile-nav-link${currentPath === '/' ? ' is-active' : ''}`}
                href="/"
              >
                Home
              </Link>
            </li>

            {NAV_GROUPS.map((group) => (
              <li key={group.id} className="mobile-nav-group">
                <details
                  open={openMobileGroup === group.id}
                  onToggle={(e) => {
                    const el = e.currentTarget;
                    if (el.open) {
                      setOpenMobileGroup(group.id);
                    } else if (openMobileGroup === group.id) {
                      setOpenMobileGroup(null);
                    }
                  }}
                >
                  <summary className="mobile-nav-link">
                    <span>{group.label}</span>
                    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                      <path d="m3.5 6 4.5 4.5L12.5 6" />
                    </svg>
                  </summary>
                  <ul className="mobile-subnav-list">
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <Link className="mobile-subnav-link" href={link.href}>
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}

            <li>
              <Link
                className={`mobile-nav-link${currentPath === '/contact-us/' ? ' is-active' : ''}`}
                href="/contact-us/"
              >
                Contact Us
              </Link>
            </li>
            <li className="mobile-nav-cta">
              <Link className="quote-button quote-button--mobile" href="/get-a-free-quote/">
                Get a Free Quote{' '}
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                  <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" />
                </svg>
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
    </>
  );
}

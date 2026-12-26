import type { Metadata } from 'next';
import Link from 'next/link';
import ChristmasTree from '@/components/ChristmasTree';

export const metadata: Metadata = {
  title: '404 — Page Not Found | Galaxy Movers Calgary',
  description:
    'The page you are looking for could not be found. Return to Galaxy Movers Calgary, explore our moving services, or request a free quote.',
  robots: {
    index: false,
    follow: true,
  },
};

const QUICK_DESTINATIONS = [
  {
    title: 'House Removal',
    description: 'Full-service residential moves across Calgary.',
    href: '/house-removal/',
  },
  {
    title: 'Condo & Apartment Moving',
    description: 'Elevator-ready moves with floor & wall protection.',
    href: '/condo-and-apartment-moving/',
  },
  {
    title: 'Commercial Moving',
    description: 'Office, retail, and business relocations.',
    href: '/commercial-moving/',
  },
  {
    title: 'Long Distance Moving',
    description: 'Interprovincial and cross-Canada moving routes.',
    href: '/long-distance-moving-and-packing/',
  },
  {
    title: 'Piano & Specialty Moving',
    description: 'Safe handling for pianos, antiques, and heavy items.',
    href: '/piano-moving/',
  },
  {
    title: 'Service Locations',
    description: 'Explore Calgary & Alberta communities we serve.',
    href: '/locations/',
  },
  {
    title: 'Moving Blog',
    description: 'Checklists, packing tips, and local moving guides.',
    href: '/blog/',
  },
  {
    title: 'Contact Us',
    description: 'Speak with our 24/7 Calgary moving dispatch.',
    href: '/contact-us/',
  },
];

export default function NotFound() {
  return (
    <main className="not-found-page">
      <section className="not-found-hero">
        <div className="site-header__container not-found-hero__grid">
          <div className="not-found-hero__content">
            <span className="not-found-kicker">404 • Page Not Found</span>
            <h1>
              Looks Like This Box <span>Got Misplaced</span>
            </h1>
            <p className="not-found-hero__lead">
              The page you&apos;re looking for may have moved to a new address or the link was
              mistyped. Let&apos;s get your move back on track.
            </p>

            <div className="not-found-hero__actions">
              <Link className="home-button home-button--primary" href="/">
                Back to Home <span aria-hidden="true">→</span>
              </Link>
              <Link className="not-found-btn-outline" href="/get-a-free-quote/">
                Get a Free Quote <span aria-hidden="true">↗</span>
              </Link>
            </div>

            <div className="not-found-hero__support">
              <span>Need immediate help with a move?</span>
              <a href="tel:4036189052">Call 403-618-9052 (Open 24 Hours)</a>
            </div>
          </div>

          <div className="not-found-hero__visual">
            <div className="not-found-card">
              <span className="not-found-card__code" aria-hidden="true">
                404
              </span>
              <img
                src="/images/hero/hero-moving-truck.webp"
                alt="Galaxy Movers Calgary moving truck"
                width={520}
                height={520}
              />
              <ChristmasTree className="not-found-card__tree" />
            </div>
          </div>
        </div>
      </section>

      <section className="not-found-links-section" aria-labelledby="not-found-links-heading">
        <div className="site-header__container">
          <div className="not-found-links-heading">
            <p className="page-kicker">Helpful Destinations</p>
            <h2 id="not-found-links-heading">Where Were You Headed?</h2>
            <p>Jump straight to our most requested Calgary moving services and resources.</p>
          </div>

          <div className="not-found-links-grid">
            {QUICK_DESTINATIONS.map((item) => (
              <Link key={item.href} href={item.href} className="not-found-link-card">
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </div>
                <b aria-hidden="true">→</b>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

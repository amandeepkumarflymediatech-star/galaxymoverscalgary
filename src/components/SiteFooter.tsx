'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ChristmasTree from '@/components/ChristmasTree';

export default function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  return (
    <footer className="site-footer" id="site-footer">
      <div className="xmas-footer-garland" aria-hidden="true" />
      <div className="site-header__container">
        <div className="footer-grid">
          <div className="footer-brand-column">
            <Link className="footer-brand" href="/" aria-label="Galaxy Movers Calgary home">
              <img
                src="/images/logo/galaxy-movers-logo.png"
                alt="Galaxy Movers Calgary"
                width={220}
                height={49}
              />
            </Link>
            <p className="footer-description">
              Galaxy Movers Calgary is a trusted moving company offering reliable and professional
              moving services for homes, offices, antiques, pianos, furniture, and heavy equipment.
              We specialize in long-distance, commercial, senior, student, and corporate relocations
              with white glove service. We are your go-to packers and movers in Calgary.
            </p>
          </div>

          <div className="footer-column">
            <h2>Quick Links</h2>
            <ul className="footer-links">
              <li><Link href="/">Home</Link></li>
              <li><Link href="/about-us/">About Us</Link></li>
              <li><Link href="/locations/">Locations</Link></li>
              <li><Link href="/photo-gallery/">Our Work</Link></li>
              <li><Link href="/blog/">Blog</Link></li>
              <li><Link href="/testimonials/">Testimonials</Link></li>
              <li><Link href="/contact-us/">Contact Us</Link></li>
            </ul>
          </div>

          <div className="footer-column">
            <h2>Residential Moving</h2>
            <ul className="footer-links">
              <li><Link href="/house-removal/">House Removal</Link></li>
              <li><Link href="/storage-services/">Storage Services</Link></li>
              <li><Link href="/manpower-only/">Manpower Only</Link></li>
              <li><Link href="/appliances-moving/">Appliances Moving</Link></li>
              <li><Link href="/piano-moving/">Piano Moving</Link></li>
              <li><Link href="/seniors-moving/">Senior Moving</Link></li>
              <li><Link href="/student-moving/">Student Moving</Link></li>
              <li><Link href="/furniture-transportation/">Furniture Transportation</Link></li>
            </ul>
          </div>

          <div className="footer-column">
            <h2>Business &amp; Long Distance</h2>
            <ul className="footer-links">
              <li><Link href="/commercial-moving/">Commercial Moving</Link></li>
              <li><Link href="/office-relocations/">Office Relocations</Link></li>
              <li><Link href="/business-factory-move/">Business Factory Moving</Link></li>
              <li><Link href="/employee-relocation/">Employee Relocation</Link></li>
              <li><Link href="/cross-country-moving/">Cross Country Moving</Link></li>
              <li><Link href="/interprovincial-moving/">Interprovincial Moving</Link></li>
              <li><Link href="/long-distance-moving-and-packing/">Long Distance Moving</Link></li>
            </ul>
          </div>
        </div>

        <section className="footer-contact-strip" aria-label="Contact details">
          <div className="footer-contact-strip__item">
            <span className="footer-contact-strip__label">Call us</span>
            <div className="footer-contact-strip__values">
              <a href="tel:4036189052">403-618-9052</a>
              <a href="tel:5874299052">587-429-9052</a>
            </div>
          </div>
          <div className="footer-contact-strip__item">
            <span className="footer-contact-strip__label">Hours</span>
            <span className="footer-contact-strip__value">
              <span className="footer-hours__dot" aria-hidden="true" /> Open 24 Hours
            </span>
          </div>
          <div className="footer-contact-strip__item">
            <span className="footer-contact-strip__label">Email</span>
            <div className="footer-contact-strip__values">
              <a href="mailto:Info@galaxymoverscalgary.ca">Info@galaxymoverscalgary.ca</a>
              <a href="mailto:Galaxymovers21@gmail.com">Galaxymovers21@gmail.com</a>
              <a href="mailto:Jagminder98030@gmail.com">Jagminder98030@gmail.com</a>
            </div>
          </div>
          <div className="footer-contact-strip__item">
            <span className="footer-contact-strip__label">Address</span>
            <div className="footer-contact-strip__values">
              <a
                href="https://maps.app.goo.gl/1Q9SV4aCcSfCwvwDA"
                target="_blank"
                rel="noopener noreferrer"
              >
                396 Cornerstone Passage NE, Calgary, AB T3N 1G1, Canada
              </a>
            </div>
          </div>
        </section>

        <div className="footer-social-row">
          <span className="footer-social-row__label">Follow Galaxy Movers</span>
          <div className="social-links social-links--footer" aria-label="Social media links">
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

        <div className="footer-bottom">
          <span>© Galaxy Movers Calgary. All Rights Reserved.</span>
          <span className="xmas-footer-wish">
            <ChristmasTree className="xmas-tree--footer" />
            <span>Happy Holidays &amp; Safe Winter Moves in Calgary</span>
          </span>
        </div>
      </div>
    </footer>
  );
}

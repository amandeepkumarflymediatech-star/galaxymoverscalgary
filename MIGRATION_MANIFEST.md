# Galaxy Movers Calgary — Next.js Migration Export

Complete site export crawled from `https://galaxymoverscalgary.ca` into `d:\galaxymoverscalgary`.

## Export Contents

| Path | Description |
| :--- | :--- |
| `pages-data/*.json` | Structured JSON for all **123** crawled pages (SEO metadata, Open Graph, Twitter cards, JSON-LD, headings, text content, HTML content, images, forms, links, per-page CSS/JS) |
| `raw-html/` | Full raw HTML snapshots for every route (`raw-html/index.html`, `raw-html/<slug>/index.html`) |
| `public/` | **367** downloaded local assets (~150.14 MB total) preserving exact URL paths for Next.js `public/` |
| `pages-index.json` | Master index of all 123 pages with route, status, title, description, canonical, H1, JSON-LD types, counts, and file pointers |
| `seo-summary.json` | Full SEO overview & audit (all routes' metadata, duplicate title/description check for `/blog/` query variants, missing checks) |
| `shared-components.json` | Extracted `<header>`, `<footer>`, global CSS list (49 internal + Google Fonts), and JS list (43 internal + GA4 + Turnstile) |
| `assets-manifest.json` | Manifest of all 367 downloaded assets with `localPath`, `nextPublicPath`, `contentType`, and byte size (0 failures) |
| `sitemap.xml` & `robots.txt` | Original `sitemap.xml` (119 URLs) and `robots.txt` |

## Page Inventory (123 Pages, All HTTP 200)

| Category | Count | Examples / Notes |
| :--- | :---: | :--- |
| Core / Company | 9 | `/`, `/about-us/`, `/locations/`, `/photo-gallery/`, `/business-license/`, `/testimonials/`, `/insurance-and-policy-claims/`, `/contact-us/`, `/get-a-free-quote/` |
| Residential Services | 12 | `/house-removal/`, `/storage-services/`, `/manpower-only/`, `/appliances-moving/`, `/piano-moving/`, `/seniors-moving/`, `/student-moving/`, `/packaging-materials/`, `/junk-removal/`, `/antique-and-art-moving/`, `/furniture-transportation/`, `/condo-and-apartment-moving/` |
| Business Moving Services | 9 | `/commercial-moving/`, `/business-factory-move/`, `/office-relocations/`, `/office-furniture-moving/`, `/white-gloves-service-for-b2b/`, `/transportation-of-items/`, `/it-and-computer-equipment-moving/`, `/school-moving-and-public-areas-moving/`, `/installation-and-removal-of-furniture/` |
| Long Distance Services | 4 | `/employee-relocation/`, `/cross-country-moving/`, `/interprovincial-moving/`, `/long-distance-moving-and-packing/` |
| Interprovincial Corridor Routes | 22 | `/alberta-to-ontario-movers/`, `/calgary-to-toronto-movers/`, `/vancouver-to-calgary-movers/`, etc. (all ending in `-movers/`) |
| Alberta Local City Pages | 38 | `/movers-in-airdrie/`, `/movers-in-banff/`, `/packers-and-movers-in-edmonton/`, `/long-distance-movers-in-red-deer/`, etc. |
| Blog Index & Pagination | 5 | `/blog/`, `/blog/?category=Movers`, `/blog/?page=1`, `/blog/?page=2`, `/blog/?page=3` |
| Blog Posts | 24 | Individual article routes at root (e.g. `/top-10-moving-companies-in-calgary/`) |

## Media & Static Assets (`public/`, 367 Files, 150.14 MB)

- `public/images/` — 257 files (hero, service, location, blog, and brand images)
- `public/css/` — 49 stylesheets (shared `style.css`, `responsive.css`, `blog.css`, plus per-service and per-location CSS)
- `public/js/` — 43 scripts (`main.js`, `testimonials-carousel.js`, plus per-service and per-location JS)
- `public/u can use imae/` — 14 files (gallery/license images served from `/u%20can%20use%20imae/...` on the live site)
- `public/assets/` — 4 review badge images (`trustpilot.png`, `yellow-pages.png`, `homestars.jpg`, `yelp.png`)
- **Asset breakdown by extension:** 194 `.jpg`, 37 `.jpeg`, 35 `.png`, 4 `.webp`, 5 `.arw` (note: raw Sony `.arw` files are linked on the site — consider converting to `.webp`/`.jpg` in Next.js), 49 `.css`, 43 `.js`.

## Key Next.js Migration Notes

1. **Shared Layout (`app/layout.tsx`)**:
   - Note that the site's top bar (`<header class="site-header">`), desktop mega-menu (`<div class="main-navigation">`), mobile drawer (`<aside id="mobile-menu">`), and footer (`<footer class="site-footer">`) are sibling elements in `<body>`. Use `raw-html/index.html` as the reference for the complete navigation + header + footer markup.
   - Fonts: Google Fonts `Inter` (400, 500, 600, 700, 800) and `Manrope` (500, 600, 700) — can use `next/font/google`.
   - Analytics & Verification: GA4 tag `G-DFYZP4G3KZ` and `google-site-verification` meta tag (`J60yTLOs-elRmaVnI5zATZ9VagmKmsbUGL4gDVYCHhY`).
2. **SEO & Trailing Slashes**:
   - All canonical URLs and sitemap URLs use trailing slashes (e.g. `https://galaxymoverscalgary.ca/about-us/`). Set `trailingSlash: true` in `next.config.ts`/`next.config.mjs` to preserve exact URL parity.
   - Every page includes `<title>`, `<meta name="description">`, `canonical`, `og:*`, `twitter:*`, and JSON-LD (`MovingCompany`, `WebPage`, and `FAQPage` on FAQ pages). All are preserved in `pages-data/*.json` under `seo`.
   - The `/blog/?page=1..3` and `/blog/?category=Movers` variants share the same title/description as `/blog/` (documented in `seo-summary.json`).
3. **Forms & Server Actions / Route Handlers**:
   - 35 pages contain POST forms (quote/contact forms on `/get-a-free-quote/`, `/contact-us/`, service pages, and location/corridor pages) protected by honeypot fields (`company_website_url`, `website_url`, `fax_number`), `form_timestamp`, and Cloudflare Turnstile (`https://challenges.cloudflare.com/turnstile/v0/api.js`). These will need Next.js API routes or Server Actions wired to your email/CRM handler.
4. **URLs with Spaces**:
   - 14 images live under `public/u can use imae/`. Next.js serves `/u%20can%20use%20imae/...` from `public/u can use imae/`, or you can rename and update references during migration.

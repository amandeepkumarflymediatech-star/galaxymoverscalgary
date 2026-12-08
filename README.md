# galaxymoverscalgary

Next.js App Router + MySQL CMS migration for Galaxy Movers Calgary (`https://galaxymoverscalgary.ca`).

## Features
- All 123 crawled pages, SEO metadata, Open Graph, Twitter cards, JSON-LD schemas, and media assets
- MySQL (`mysql2`) persistence for pages, form submissions (`form_submissions`), and global settings (`site_settings`)
- Admin CMS at `/admin/` (Overview, Blogs with CKEditor 5 & local image upload, Dynamic Pages & SEO, FAQ Manager, Global Header & Footer Scripts, Sitemap/Robots/LLMs editor, Form Leads, Media Library)
- Dynamic `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms.text`, and blog view counts (`/api/views/`)

## Setup
```powershell
copy .env.example .env.local
# Update MySQL & Admin credentials in .env.local
npm install
npm run db:seed
npm run dev
```

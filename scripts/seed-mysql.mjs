import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';

async function loadEnvFile(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // ignore missing env file
  }
}

function inferCategory(route) {
  if (route === '/' || [
    '/about-us/',
    '/locations/',
    '/photo-gallery/',
    '/business-license/',
    '/testimonials/',
    '/insurance-and-policy-claims/',
    '/contact-us/',
    '/get-a-free-quote/',
  ].includes(route)) {
    return 'core';
  }
  if (route.startsWith('/blog/')) return 'blog-index';
  if (route.startsWith('/movers-in-') || route === '/packers-and-movers-in-edmonton/' || route === '/long-distance-movers-in-red-deer/') {
    return 'location';
  }
  if (route === '/are-you-planning-to-relocate-your-commercial-space-consider-hiring-commercial-movers/' || route === '/what-questions-should-you-ask-before-booking-interstate-movers/') {
    return 'blog-post';
  }
  if (route.endsWith('-movers/')) return 'corridor';
  if ([
    '/commercial-moving/',
    '/business-factory-move/',
    '/office-relocations/',
    '/office-furniture-moving/',
    '/white-gloves-service-for-b2b/',
    '/transportation-of-items/',
    '/it-and-computer-equipment-moving/',
    '/school-moving-and-public-areas-moving/',
    '/installation-and-removal-of-furniture/',
  ].includes(route)) {
    return 'business';
  }
  if ([
    '/house-removal/',
    '/storage-services/',
    '/manpower-only/',
    '/appliances-moving/',
    '/piano-moving/',
    '/seniors-moving/',
    '/student-moving/',
    '/packaging-materials/',
    '/junk-removal/',
    '/antique-and-art-moving/',
    '/furniture-transportation/',
    '/condo-and-apartment-moving/',
  ].includes(route)) {
    return 'residential';
  }
  if ([
    '/employee-relocation/',
    '/cross-country-moving/',
    '/interprovincial-moving/',
    '/long-distance-moving-and-packing/',
  ].includes(route)) {
    return 'long-distance';
  }
  return 'blog-post';
}

async function main() {
  const root = process.cwd();
  await loadEnvFile(path.join(root, '.env.local'));
  await loadEnvFile(path.join(root, '.env'));

  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const port = Number(process.env.MYSQL_PORT || 3306);
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DATABASE || 'galaxymoverscalgary';

  const useSsl = process.env.MYSQL_SSL === 'true';
  const allowPublicKey = process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== 'false';

  const conn = process.env.DATABASE_URL
    ? await mysql.createConnection(process.env.DATABASE_URL)
    : await mysql.createConnection({
        host,
        port,
        user,
        password,
        allowPublicKeyRetrieval: allowPublicKey,
        ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
        multipleStatements: true,
      });

  if (!process.env.DATABASE_URL) {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await conn.changeUser({ database });
  }

  const schemaSql = await fs.readFile(path.join(root, 'db', 'schema.sql'), 'utf8');
  for (const stmt of schemaSql.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) {
    await conn.query(stmt);
  }
  console.log(`Database "${database}" and tables ensured.`);

  const pagesDir = path.join(root, 'src', 'data', 'pages');
  const files = (await fs.readdir(pagesDir)).filter((f) => f.endsWith('.json'));

  const upsertSql = `
    INSERT INTO pages (
      route, slug, url, lastmod, category, title, description, canonical, robots,
      seo_json, page_css_json, page_js_json, inline_styles_json, has_turnstile, content_html, is_published
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      url = VALUES(url),
      lastmod = VALUES(lastmod),
      category = VALUES(category),
      title = VALUES(title),
      description = VALUES(description),
      canonical = VALUES(canonical),
      robots = VALUES(robots),
      seo_json = VALUES(seo_json),
      page_css_json = VALUES(page_css_json),
      page_js_json = VALUES(page_js_json),
      inline_styles_json = VALUES(inline_styles_json),
      has_turnstile = VALUES(has_turnstile),
      content_html = VALUES(content_html),
      is_published = VALUES(is_published)
  `;

  let count = 0;
  for (const file of files) {
    let page;
    try {
      page = JSON.parse(await fs.readFile(path.join(pagesDir, file), 'utf8'));
    } catch (err) {
      throw new Error(`Invalid JSON in src/data/pages/${file}: ${err.message}`);
    }
    await conn.execute(upsertSql, [
      page.route,
      page.slug,
      page.url,
      page.lastmod || null,
      page.category || inferCategory(page.route),
      page.seo?.title || 'Galaxy Movers Calgary',
      page.seo?.description || null,
      page.seo?.canonical || null,
      page.seo?.robots || null,
      JSON.stringify(page.seo || {}),
      JSON.stringify(page.pageCss || []),
      JSON.stringify(page.pageJs || []),
      JSON.stringify(page.inlineStyles || []),
      page.hasTurnstile ? 1 : 0,
      page.contentHtml || '',
      page.isPublished === false ? 0 : 1,
    ]);
    count++;
  }

  console.log(`Seeded ${count} pages into MySQL table "pages".`);

  await conn.execute(
    `INSERT IGNORE INTO site_settings (setting_key, setting_value)
     VALUES ('header_scripts', ''), ('footer_scripts', ''), ('robots_txt', ''), ('llms_txt', '')`
  );
  await conn.execute(
    `UPDATE site_settings
     SET setting_value = REPLACE(REPLACE(setting_value, 'T3N 1G1', 'T3N 1G4'), 'T3N1G1', 'T3N1G4')
     WHERE setting_value LIKE '%T3N%1G1%'`
  );
  console.log('Initialized default site_settings rows.');

  await conn.end();
}

main().catch((err) => {
  console.error('MySQL seed failed:', err.message);
  process.exit(1);
});

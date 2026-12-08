import mysql, { type Pool, type PoolOptions } from 'mysql2/promise';

declare global {
  var __mysqlPool: Pool | undefined;
  var __mysqlSchemaReady: boolean | undefined;
}

export function isMysqlConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL ||
      (process.env.MYSQL_HOST && process.env.MYSQL_DATABASE && process.env.MYSQL_USER)
  );
}

function getPoolConfig(): string | PoolOptions {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  const useSsl = process.env.MYSQL_SSL === 'true';
  const allowPublicKey = process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== 'false';

  return {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'galaxymoverscalgary',
    allowPublicKeyRetrieval: allowPublicKey,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
  } as PoolOptions;
}

export function getPool(): Pool {
  if (!globalThis.__mysqlPool) {
    const config = getPoolConfig();
    globalThis.__mysqlPool =
      typeof config === 'string'
        ? mysql.createPool(config)
        : mysql.createPool(config);
  }
  return globalThis.__mysqlPool;
}

export async function ensureMysqlSchema(): Promise<void> {
  if (!isMysqlConfigured() || globalThis.__mysqlSchemaReady) return;
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`pages\` (
      \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`route\` VARCHAR(255) NOT NULL,
      \`slug\` VARCHAR(255) NOT NULL,
      \`url\` VARCHAR(512) NOT NULL,
      \`lastmod\` VARCHAR(32) NULL,
      \`category\` VARCHAR(64) NOT NULL DEFAULT 'general',
      \`title\` VARCHAR(512) NOT NULL,
      \`description\` TEXT NULL,
      \`canonical\` VARCHAR(512) NULL,
      \`robots\` VARCHAR(128) NULL,
      \`seo_json\` LONGTEXT NOT NULL,
      \`page_css_json\` TEXT NOT NULL,
      \`page_js_json\` TEXT NOT NULL,
      \`inline_styles_json\` LONGTEXT NOT NULL,
      \`has_turnstile\` TINYINT(1) NOT NULL DEFAULT 0,
      \`content_html\` LONGTEXT NOT NULL,
      \`is_published\` TINYINT(1) NOT NULL DEFAULT 1,
      \`view_count\` INT UNSIGNED NOT NULL DEFAULT 0,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uniq_pages_route\` (\`route\`),
      UNIQUE KEY \`uniq_pages_slug\` (\`slug\`),
      KEY \`idx_pages_category\` (\`category\`),
      KEY \`idx_pages_published\` (\`is_published\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`form_submissions\` (
      \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`source_route\` VARCHAR(255) NULL,
      \`form_type\` VARCHAR(64) NOT NULL DEFAULT 'quote',
      \`name\` VARCHAR(255) NOT NULL,
      \`email\` VARCHAR(255) NULL,
      \`phone\` VARCHAR(64) NULL,
      \`subject\` VARCHAR(255) NULL,
      \`move_type\` VARCHAR(128) NULL,
      \`home_size\` VARCHAR(128) NULL,
      \`pickup_location\` VARCHAR(255) NULL,
      \`delivery_location\` VARCHAR(255) NULL,
      \`move_date\` VARCHAR(64) NULL,
      \`services_json\` TEXT NULL,
      \`message\` TEXT NULL,
      \`raw_payload_json\` LONGTEXT NOT NULL,
      \`ip_address\` VARCHAR(64) NULL,
      \`user_agent\` VARCHAR(512) NULL,
      \`status\` VARCHAR(32) NOT NULL DEFAULT 'new',
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      KEY \`idx_submissions_created\` (\`created_at\`),
      KEY \`idx_submissions_status\` (\`status\`),
      KEY \`idx_submissions_type\` (\`form_type\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`site_settings\` (
      \`setting_key\` VARCHAR(128) NOT NULL,
      \`setting_value\` LONGTEXT NOT NULL,
      \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (\`setting_key\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Ensure view_count column exists on pre-seeded databases
  try {
    const [cols] = await pool.query<mysql.RowDataPacket[]>(
      "SHOW COLUMNS FROM `pages` LIKE 'view_count'"
    );
    if (cols.length === 0) {
      await pool.query(
        'ALTER TABLE `pages` ADD COLUMN `view_count` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `is_published`'
      );
    }
  } catch {
    // ignore if table inspection fails
  }

  globalThis.__mysqlSchemaReady = true;
}

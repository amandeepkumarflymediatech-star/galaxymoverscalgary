import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import type { RowDataPacket } from 'mysql2';
import { ensureMysqlSchema, getPool, isMysqlConfigured } from '@/lib/db';

export interface SiteScriptsSettings {
  header_scripts: string;
  footer_scripts: string;
  robots_txt: string;
  llms_txt: string;
}

export interface ParsedScriptTag {
  kind: 'script' | 'meta' | 'link' | 'style' | 'noscript';
  attrs: Record<string, string>;
  content?: string;
}

interface SettingRow extends RowDataPacket {
  setting_key: string;
  setting_value: string;
}

const SETTINGS_FILE = path.join(process.cwd(), 'src', 'data', 'site-settings.json');
const SETTINGS_TTL_MS = 60_000;

declare global {
  var __siteSettingsCache: { value: SiteScriptsSettings; expiresAt: number } | undefined;
}

export async function getSiteSettings(): Promise<SiteScriptsSettings> {
  const cached = globalThis.__siteSettingsCache;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const defaults: SiteScriptsSettings = {
    header_scripts: '',
    footer_scripts: '',
    robots_txt: '',
    llms_txt: '',
  };

  if (isMysqlConfigured()) {
    try {
      const pool = getPool();
      const [rows] = await pool.query<SettingRow[]>(
        "SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('header_scripts', 'footer_scripts', 'robots_txt', 'llms_txt')"
      );
      if (rows.length > 0) {
        for (const row of rows) {
          if (row.setting_key === 'header_scripts') defaults.header_scripts = row.setting_value || '';
          if (row.setting_key === 'footer_scripts') defaults.footer_scripts = row.setting_value || '';
          if (row.setting_key === 'robots_txt') defaults.robots_txt = row.setting_value || '';
          if (row.setting_key === 'llms_txt') defaults.llms_txt = row.setting_value || '';
        }
        globalThis.__siteSettingsCache = {
          value: defaults,
          expiresAt: Date.now() + SETTINGS_TTL_MS,
        };
        return defaults;
      }
    } catch (err) {
      console.warn('[MySQL] Falling back to local site-settings.json:', (err as Error).message);
    }
  }

  try {
    const raw = await fs.readFile(SETTINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SiteScriptsSettings>;
    const resolved = {
      header_scripts: parsed.header_scripts || '',
      footer_scripts: parsed.footer_scripts || '',
      robots_txt: parsed.robots_txt || '',
      llms_txt: parsed.llms_txt || '',
    };
    globalThis.__siteSettingsCache = {
      value: resolved,
      expiresAt: Date.now() + SETTINGS_TTL_MS,
    };
    return resolved;
  } catch {
    return defaults;
  }
}

export async function saveSiteSettings(
  partial: Partial<SiteScriptsSettings>
): Promise<{ storage: 'mysql' | 'local'; settings: SiteScriptsSettings }> {
  globalThis.__siteSettingsCache = undefined;
  const current = await getSiteSettings();
  const merged: SiteScriptsSettings = {
    header_scripts: partial.header_scripts !== undefined ? partial.header_scripts : current.header_scripts,
    footer_scripts: partial.footer_scripts !== undefined ? partial.footer_scripts : current.footer_scripts,
    robots_txt: partial.robots_txt !== undefined ? partial.robots_txt : current.robots_txt,
    llms_txt: partial.llms_txt !== undefined ? partial.llms_txt : current.llms_txt,
  };

  globalThis.__siteSettingsCache = {
    value: merged,
    expiresAt: Date.now() + SETTINGS_TTL_MS,
  };

  try {
    await fs.writeFile(SETTINGS_FILE, JSON.stringify(merged, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem
  }

  if (isMysqlConfigured()) {
    await ensureMysqlSchema();
    const pool = getPool();
    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES ('header_scripts', ?), ('footer_scripts', ?), ('robots_txt', ?), ('llms_txt', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [merged.header_scripts, merged.footer_scripts, merged.robots_txt, merged.llms_txt]
    );
    return { storage: 'mysql', settings: merged };
  }

  return { storage: 'local', settings: merged };
}

export function parseScriptSnippets(html: string): ParsedScriptTag[] {
  if (!html || !html.trim()) return [];
  const $ = cheerio.load(html, null, false);
  const items: ParsedScriptTag[] = [];

  $.root()
    .children()
    .each((_, el) => {
      if (el.type !== 'tag' && el.type !== 'script' && el.type !== 'style') return;
      const tagName = el.tagName?.toLowerCase();
      if (!tagName) return;

      const attrs: Record<string, string> = {};
      if (el.attribs) {
        for (const [k, v] of Object.entries(el.attribs)) {
          attrs[k] = v;
        }
      }

      if (tagName === 'script' || tagName === 'meta' || tagName === 'link' || tagName === 'style' || tagName === 'noscript') {
        items.push({
          kind: tagName,
          attrs,
          content: $(el).html() || '',
        });
      }
    });

  if (items.length === 0 && html.trim() && !html.trim().startsWith('<')) {
    items.push({
      kind: 'script',
      attrs: {},
      content: html.trim(),
    });
  }

  return items;
}

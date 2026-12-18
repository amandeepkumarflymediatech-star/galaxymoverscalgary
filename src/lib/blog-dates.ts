const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Extracts a YYYY-MM-DD string cleanly without local timezone day-shift.
 */
export function toIsoDateString(raw?: string | null): string {
  const val = (raw || '').trim();
  if (!val) return '';

  const isoMatch = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  const prettyMatch = val.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (prettyMatch) {
    const monthIdx = MONTH_INDEX[prettyMatch[1].toLowerCase()];
    const day = Number(prettyMatch[2]);
    const year = Number(prettyMatch[3]);
    if (monthIdx !== undefined && day >= 1 && day <= 31) {
      return `${year}-${pad2(monthIdx + 1)}-${pad2(day)}`;
    }
  }

  const parsed = new Date(val);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getUTCFullYear()}-${pad2(parsed.getUTCMonth() + 1)}-${pad2(parsed.getUTCDate())}`;
  }

  return '';
}

/**
 * Formats any supported date string as "Nov 13, 2026".
 */
export function formatBlogDate(raw?: string | null): string {
  const iso = toIsoDateString(raw);
  if (!iso) return (raw || '').trim();
  const [y, m, d] = iso.split('-').map(Number);
  const monthName = MONTHS_SHORT[(m || 1) - 1];
  if (!monthName || !y || !d) return (raw || '').trim();
  return `${monthName} ${d}, ${y}`;
}

export function extractDatePublishedFromJsonLd(
  jsonLd?: Array<Record<string, unknown>>
): string {
  if (!Array.isArray(jsonLd)) return '';
  for (const block of jsonLd) {
    if (!block || typeof block !== 'object') continue;
    if (typeof block.datePublished === 'string' && block.datePublished.trim()) {
      return block.datePublished.trim();
    }
    const graph = block['@graph'];
    if (Array.isArray(graph)) {
      const nested = extractDatePublishedFromJsonLd(
        graph as Array<Record<string, unknown>>
      );
      if (nested) return nested;
    }
  }
  return '';
}

export function extractDateModifiedFromJsonLd(
  jsonLd?: Array<Record<string, unknown>>
): string {
  if (!Array.isArray(jsonLd)) return '';
  for (const block of jsonLd) {
    if (!block || typeof block !== 'object') continue;
    if (typeof block.dateModified === 'string' && block.dateModified.trim()) {
      return block.dateModified.trim();
    }
    const graph = block['@graph'];
    if (Array.isArray(graph)) {
      const nested = extractDateModifiedFromJsonLd(
        graph as Array<Record<string, unknown>>
      );
      if (nested) return nested;
    }
  }
  return '';
}

export interface ResolvedBlogDates {
  publishedIso: string;
  publishedLabel: string;
  updatedIso: string;
  updatedLabel: string;
}

export function resolveBlogDates(input: {
  publishedDate?: string | null;
  updatedDate?: string | null;
  lastmod?: string | null;
  jsonLd?: Array<Record<string, unknown>>;
}): ResolvedBlogDates {
  const publishedIso =
    toIsoDateString(input.publishedDate) ||
    toIsoDateString(extractDatePublishedFromJsonLd(input.jsonLd)) ||
    toIsoDateString(input.lastmod);

  const updatedIso =
    toIsoDateString(input.updatedDate) ||
    toIsoDateString(input.lastmod) ||
    toIsoDateString(extractDateModifiedFromJsonLd(input.jsonLd)) ||
    publishedIso;

  return {
    publishedIso,
    publishedLabel: formatBlogDate(publishedIso || input.publishedDate),
    updatedIso,
    updatedLabel: formatBlogDate(updatedIso || input.updatedDate || publishedIso),
  };
}

export function upsertBlogPostingDatesInJsonLd(
  jsonLd: Array<Record<string, unknown>> | undefined,
  publishedIso: string,
  updatedIso: string
): Array<Record<string, unknown>> {
  if (!Array.isArray(jsonLd)) return [];

  const updateNode = (node: Record<string, unknown>): Record<string, unknown> => {
    const next = { ...node };
    const typeVal = next['@type'];
    const isBlogNode =
      typeVal === 'BlogPosting' ||
      typeVal === 'Article' ||
      (Array.isArray(typeVal) &&
        (typeVal.includes('BlogPosting') || typeVal.includes('Article')));

    if (isBlogNode) {
      if (publishedIso) next.datePublished = publishedIso;
      if (updatedIso) next.dateModified = updatedIso;
    }
    if (Array.isArray(next['@graph'])) {
      next['@graph'] = (next['@graph'] as Array<Record<string, unknown>>).map((child) =>
        child && typeof child === 'object' ? updateNode(child) : child
      );
    }
    return next;
  };

  return jsonLd.map((block) =>
    block && typeof block === 'object' ? updateNode(block) : block
  );
}

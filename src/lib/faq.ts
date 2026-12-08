export interface FaqItem {
  question: string;
  answer: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function extractFaqFromJsonLd(
  jsonLd: Array<Record<string, unknown>> | undefined
): FaqItem[] {
  if (!Array.isArray(jsonLd)) return [];
  const items: FaqItem[] = [];
  for (const block of jsonLd) {
    if (!block || typeof block !== 'object') continue;
    const type = block['@type'];
    const isFaq = type === 'FAQPage' || (Array.isArray(type) && type.includes('FAQPage'));
    if (!isFaq) continue;

    const mainEntity = block.mainEntity;
    if (!Array.isArray(mainEntity)) continue;
    for (const entry of mainEntity) {
      if (!entry || typeof entry !== 'object') continue;
      const q = typeof entry.name === 'string' ? entry.name.trim() : '';
      const accepted = entry.acceptedAnswer as Record<string, unknown> | undefined;
      const a = accepted && typeof accepted.text === 'string' ? accepted.text.trim() : '';
      if (q || a) {
        items.push({ question: q, answer: a });
      }
    }
  }
  return items;
}

export function upsertFaqIntoJsonLd(
  jsonLd: Array<Record<string, unknown>> | undefined,
  items: FaqItem[]
): Array<Record<string, unknown>> {
  const cleanItems = items
    .map((i) => ({ question: i.question.trim(), answer: i.answer.trim() }))
    .filter((i) => i.question && i.answer);

  const others = (Array.isArray(jsonLd) ? jsonLd : []).filter((block) => {
    if (!block || typeof block !== 'object') return false;
    const type = block['@type'];
    return !(type === 'FAQPage' || (Array.isArray(type) && type.includes('FAQPage')));
  });

  if (cleanItems.length === 0) {
    return others;
  }

  const faqBlock: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: cleanItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return [...others, faqBlock];
}

export function buildFaqSectionHtml(
  items: FaqItem[],
  heading = 'Frequently Asked Questions'
): string {
  const cleanItems = items
    .map((i) => ({ question: i.question.trim(), answer: i.answer.trim() }))
    .filter((i) => i.question && i.answer);

  if (cleanItems.length === 0) return '';

  const safeHeading = escapeHtml(heading.trim() || 'Frequently Asked Questions');
  const cards = cleanItems
    .map(
      (item, idx) => `<details class="faq-item"${idx === 0 ? ' open' : ''}>
        <summary><span>${escapeHtml(item.question)}</span><b aria-hidden="true">+</b></summary>
        <p>${escapeHtml(item.answer)}</p>
      </details>`
    )
    .join('\n      ');

  return `<section class="dynamic-faq-section" data-dynamic-faq="true">
  <div class="dynamic-faq-inner">
    <p class="eyebrow">Common Questions</p>
    <h2>${safeHeading}</h2>
    <div class="dynamic-faq-list">
      ${cards}
    </div>
  </div>
</section>`;
}

export function stripDynamicFaqHtml(contentHtml: string): string {
  return contentHtml.replace(
    /\s*<section\b[^>]*class="[^"]*dynamic-faq-section[^"]*"[^>]*>[\s\S]*?<\/section>\s*/gi,
    '\n'
  );
}

export function injectOrReplaceDynamicFaqHtml(
  contentHtml: string,
  items: FaqItem[],
  showOnPage: boolean,
  heading = 'Frequently Asked Questions'
): string {
  const withoutOld = stripDynamicFaqHtml(contentHtml);
  if (!showOnPage) return withoutOld.trim();

  const faqHtml = buildFaqSectionHtml(items, heading);
  if (!faqHtml) return withoutOld.trim();

  const mainCloseIdx = withoutOld.lastIndexOf('</main>');
  if (mainCloseIdx !== -1) {
    return `${withoutOld.slice(0, mainCloseIdx)}\n${faqHtml}\n${withoutOld.slice(mainCloseIdx)}`.trim();
  }
  return `${withoutOld}\n${faqHtml}`.trim();
}

export function extractFaqFromHtmlClient(html: string): FaqItem[] {
  if (typeof window === 'undefined' || !html) return [];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const found: FaqItem[] = [];

  // Pattern 1: <details class="faq-item"><summary>...</summary><p>...</p></details>
  doc.querySelectorAll('details.faq-item, details').forEach((det) => {
    const q = det.querySelector('summary span, summary')?.textContent?.trim() || '';
    const clone = det.cloneNode(true) as HTMLElement;
    clone.querySelector('summary')?.remove();
    const a = clone.textContent?.replace(/\s+/g, ' ').trim() || '';
    if (q && a) found.push({ question: q, answer: a });
  });

  if (found.length > 0) return found;

  // Pattern 2: .faq-item / .faq-question + .faq-answer
  doc.querySelectorAll('[class*="faq-item"], [class*="faq-card"]').forEach((card) => {
    const q =
      card
        .querySelector('[class*="question"], summary, h3, h4, button')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim() || '';
    const a =
      card
        .querySelector('[class*="answer"], p')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim() || '';
    if (q && a && q !== a) found.push({ question: q, answer: a });
  });

  return found;
}

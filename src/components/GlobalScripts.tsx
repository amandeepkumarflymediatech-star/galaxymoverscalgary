import { parseScriptSnippets } from '@/lib/settings';

interface GlobalScriptsProps {
  html: string;
  placement: 'head' | 'footer';
}

function toReactAttrs(attrs: Record<string, string>): Record<string, string | boolean> {
  const mapped: Record<string, string | boolean> = {};
  for (const [key, val] of Object.entries(attrs)) {
    const lower = key.toLowerCase();
    if (lower === 'async' || lower === 'defer' || lower === 'nomodule') {
      mapped[lower === 'nomodule' ? 'noModule' : lower] = true;
    } else if (lower === 'crossorigin') {
      mapped.crossOrigin = val || 'anonymous';
    } else if (lower === 'charset') {
      mapped.charSet = val;
    } else if (lower === 'http-equiv') {
      mapped.httpEquiv = val;
    } else if (lower === 'class') {
      mapped.className = val;
    } else if (lower === 'referrerpolicy') {
      mapped.referrerPolicy = val;
    } else if (lower === 'fetchpriority') {
      mapped.fetchPriority = val;
    } else {
      mapped[key] = val;
    }
  }
  return mapped;
}

export default function GlobalScripts({ html, placement }: GlobalScriptsProps) {
  const tags = parseScriptSnippets(html);
  if (tags.length === 0) return null;

  return (
    <>
      {tags.map((tag, idx) => {
        const key = `${placement}-${tag.kind}-${idx}`;
        const props = toReactAttrs(tag.attrs);

        if (tag.kind === 'meta') {
          return <meta key={key} {...props} />;
        }
        if (tag.kind === 'link') {
          return <link key={key} {...props} />;
        }
        if (tag.kind === 'style') {
          return (
            <style
              key={key}
              {...props}
              dangerouslySetInnerHTML={{ __html: tag.content || '' }}
            />
          );
        }
        if (tag.kind === 'noscript') {
          return (
            <noscript
              key={key}
              {...props}
              dangerouslySetInnerHTML={{ __html: tag.content || '' }}
            />
          );
        }
        if (tag.kind === 'script') {
          if (props.src) {
            return <script key={key} {...props} />;
          }
          return (
            <script
              key={key}
              {...props}
              dangerouslySetInnerHTML={{ __html: tag.content || '' }}
            />
          );
        }
        return null;
      })}
    </>
  );
}

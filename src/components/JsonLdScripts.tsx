interface JsonLdScriptsProps {
  items: Array<Record<string, unknown>>;
}

export default function JsonLdScripts({ items }: JsonLdScriptsProps) {
  if (!items || items.length === 0) return null;

  return (
    <>
      {items.map((item, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }}
        />
      ))}
    </>
  );
}

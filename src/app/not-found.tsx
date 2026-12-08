import Link from 'next/link';

export default function NotFound() {
  return (
    <main style={{ padding: '80px 20px', textAlign: 'center', maxWidth: 680, margin: '0 auto' }}>
      <p style={{ color: '#c71111', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        404 — Page Not Found
      </p>
      <h1 style={{ fontSize: '2.2rem', color: '#071b4d', margin: '12px 0 16px' }}>
        We couldn&apos;t find that page.
      </h1>
      <p style={{ color: '#65708a', marginBottom: 28 }}>
        The page you&apos;re looking for may have moved. Explore our moving services in Calgary or
        request a free quote directly.
      </p>
      <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link className="quote-button" href="/">
          <span>Back to Home</span>
        </Link>
        <Link className="quote-button" href="/get-a-free-quote/" style={{ background: '#071b4d' }}>
          <span>Get a Free Quote</span>
        </Link>
      </div>
    </main>
  );
}

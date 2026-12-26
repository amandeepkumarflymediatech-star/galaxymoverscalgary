import { NextResponse, type NextRequest } from 'next/server';

const CANONICAL_HOST = 'galaxymoverscalgary.ca';

const EXACT_REDIRECTS: Record<string, string> = {
  // Duplicate "-2" blog posts
  '/are-you-planning-to-relocate-your-commercial-space-consider-hiring-commercial-movers-2':
    '/are-you-planning-to-relocate-your-commercial-space-consider-hiring-commercial-movers/',
  '/which-services-are-provided-by-movers-for-stress-free-moving-in-edmonton-lets-find-out-2':
    '/which-services-are-provided-by-movers-for-stress-free-moving-in-edmonton-lets-find-out/',
  // Broken canonical target -> point to existing page
  '/what-are-different-types-of-boxes-that-are-used-by-professional-movers-and-packers':
    '/what-are-different-types-of-boxes-that-are-used-by-professional-movers-and-packe/',
  // Common legacy .php entry points
  '/index.php': '/',
  '/home.php': '/',
  '/about.php': '/about-us/',
  '/about-us.php': '/about-us/',
  '/contact.php': '/contact-us/',
  '/contact-us.php': '/contact-us/',
  '/quote.php': '/get-a-free-quote/',
  '/get-a-quote.php': '/get-a-free-quote/',
  '/free-quote.php': '/get-a-free-quote/',
  '/get-a-free-quote.php': '/get-a-free-quote/',
  '/blog.php': '/blog/',
  '/gallery.php': '/photo-gallery/',
  '/photo-gallery.php': '/photo-gallery/',
  '/testimonials.php': '/testimonials/',
  '/reviews.php': '/testimonials/',
  '/locations.php': '/locations/',
  '/license.php': '/business-license/',
  '/licence.php': '/business-license/',
  '/business-license.php': '/business-license/',
  '/insurance.php': '/insurance-and-policy-claims/',
  '/claims.php': '/insurance-and-policy-claims/',
  '/insurance-and-policy-claims.php': '/insurance-and-policy-claims/',
};

function resolvePhpRedirectPath(pathname: string): string | null {
  const lower = pathname.toLowerCase().replace(/\/+$/, '');
  if (EXACT_REDIRECTS[lower]) {
    return EXACT_REDIRECTS[lower];
  }
  if (!lower.endsWith('.php')) {
    return null;
  }

  let slug = lower
    .replace(/\.php$/, '')
    .replace(/^\/+(pages|blog|services|locations)\//, '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/_/g, '-');

  if (!slug || slug === 'index' || slug === 'home') {
    return '/';
  }
  if (slug === 'about') return '/about-us/';
  if (slug === 'contact') return '/contact-us/';
  if (slug === 'quote' || slug === 'free-quote' || slug === 'get-a-quote') {
    return '/get-a-free-quote/';
  }

  return `/${slug}/`;
}

export function proxy(request: NextRequest) {
  const url = request.nextUrl;
  const hostHeader = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  ).toLowerCase();
  const hostname = hostHeader.split(':')[0];
  const isWww = hostname === `www.${CANONICAL_HOST}`;

  const normalizedPath = url.pathname.replace(/\/+$/, '') || '/';
  const exactTarget =
    EXACT_REDIRECTS[normalizedPath.toLowerCase()] ||
    resolvePhpRedirectPath(url.pathname);

  if (isWww || exactTarget) {
    const finalPath = exactTarget || url.pathname;
    if (isWww) {
      return NextResponse.redirect(
        `https://${CANONICAL_HOST}${finalPath}${url.search}`,
        { status: 301 }
      );
    }
    const destination = new URL(`${finalPath}${url.search}`, request.url);
    return NextResponse.redirect(destination, { status: 301 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|llms\\.txt|llms\\.text|images/|assets/|css/|js/).*)',
  ],
};

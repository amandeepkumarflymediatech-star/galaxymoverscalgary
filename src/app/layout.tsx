import type { Metadata } from 'next';
import Script from 'next/script';
import GlobalScripts from '@/components/GlobalScripts';
import ChristmasTheme from '@/components/ChristmasTheme';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import { getSiteSettings } from '@/lib/settings';
import './globals.css';
import './christmas.css';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://galaxymoverscalgary.ca').replace(/\/+$/, '');
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Galaxy Movers Calgary';
const GOOGLE_VERIFICATION =
  process.env.GOOGLE_SITE_VERIFICATION || 'J60yTLOs-elRmaVnI5zATZ9VagmKmsbUGL4gDVYCHhY';
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-DFYZP4G3KZ';

export const revalidate = 60;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `Best Movers in Calgary | Local Calgary Moving Company`,
    template: '%s',
  },
  description:
    `${SITE_NAME} is a trusted local moving company offering house, commercial, and long-distance moving services at an affordable rates. Book Now!`,
  verification: GOOGLE_VERIFICATION
    ? {
        google: GOOGLE_VERIFICATION,
      }
    : undefined,
  icons: {
    icon: [{ url: '/images/logo/galaxy-movers-logo.png', type: 'image/png' }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteSettings = await getSiteSettings();

  return (
    <html lang="en-CA" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Manrope:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/css/style.css" />
        <link rel="stylesheet" href="/css/responsive.css" />
        <link rel="stylesheet" href="/css/blog.css" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(!location.pathname.startsWith('/admin')){var r=document.documentElement;r.classList.add('christmas-theme');if(localStorage.getItem('gm_christmas_motion_paused')==='1'){r.classList.add('christmas-motion-paused');}}}catch(e){}})();`,
          }}
        />
        <GlobalScripts html={siteSettings.header_scripts} placement="head" />
      </head>
      <body suppressHydrationWarning>
        <ChristmasTheme />
        <SiteHeader />
        {children}
        <WhatsAppFloat />
        <SiteFooter />

        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}');
              `}
            </Script>
          </>
        )}
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
        />
        <GlobalScripts html={siteSettings.footer_scripts} placement="footer" />
      </body>
    </html>
  );
}

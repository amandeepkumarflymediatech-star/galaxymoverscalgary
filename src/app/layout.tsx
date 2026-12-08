import type { Metadata } from 'next';
import Script from 'next/script';
import GlobalScripts from '@/components/GlobalScripts';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import { getSiteSettings } from '@/lib/settings';
import './globals.css';

export const revalidate = 60;

export const metadata: Metadata = {
  metadataBase: new URL('https://galaxymoverscalgary.ca'),
  title: {
    default: 'Best Movers in Calgary | Local Calgary Moving Company',
    template: '%s',
  },
  description:
    'Galaxy Movers Calgary is a trusted local moving company offering house, commercial, and long-distance moving services at an affordable rates. Book Now!',
  verification: {
    google: 'J60yTLOs-elRmaVnI5zATZ9VagmKmsbUGL4gDVYCHhY',
  },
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
        <GlobalScripts html={siteSettings.header_scripts} placement="head" />
      </head>
      <body suppressHydrationWarning>
        <SiteHeader />
        {children}
        <WhatsAppFloat />
        <SiteFooter />

        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-DFYZP4G3KZ"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-DFYZP4G3KZ');
          `}
        </Script>
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
        />
        <GlobalScripts html={siteSettings.footer_scripts} placement="footer" />
      </body>
    </html>
  );
}

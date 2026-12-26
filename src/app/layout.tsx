import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import Script from 'next/script';
import GlobalScripts from '@/components/GlobalScripts';
import ChristmasTheme from '@/components/ChristmasTheme';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import { getSiteSettings } from '@/lib/settings';
import '../../public/css/style.css';
import '../../public/css/responsive.css';
import '../../public/css/blog.css';
import './globals.css';
import './christmas.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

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
    <html lang="en-CA" className={`${inter.variable} ${manrope.variable}`} suppressHydrationWarning>
      <head>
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
              strategy="lazyOnload"
            />
            <Script id="google-analytics" strategy="lazyOnload">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}');
              `}
            </Script>
          </>
        )}
        <GlobalScripts html={siteSettings.footer_scripts} placement="footer" />
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import { getCanonicalBaseUrl, SITE_NAME } from '@/lib/seo';
import './globals.css';

const baseUrl = getCanonicalBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'Podsy Pro – Etsy Seller Operations, Personalization Studios & Free Training',
    template: '%s | Podsy Pro',
  },
  description:
    'A compliant workspace for independent Etsy sellers featuring the 365-Day Seller App, buyer personalization design studios, upcoming Print-on-Demand fulfillment, and complimentary training.',
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: 'Podsy Pro – Etsy Seller Operations, Personalization Studios & Free Training',
    description:
      'A compliant workspace for independent Etsy sellers featuring the 365-Day Seller App, buyer personalization design studios, upcoming Print-on-Demand fulfillment, and complimentary training.',
    url: baseUrl,
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Podsy Pro – Etsy Seller Operations, Personalization Studios & Free Training',
    description:
      'A compliant workspace for independent Etsy sellers featuring the 365-Day Seller App, buyer personalization design studios, upcoming Print-on-Demand fulfillment, and complimentary training.',
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('podsy-theme');if(t==='light'){document.documentElement.classList.remove('dark');}else{document.documentElement.classList.add('dark');}}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className="dark scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#F5F5F5] font-sans text-[#212121] antialiased selection:bg-[#F1641E]/25 selection:text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5] dark:selection:text-white">
        {children}
      </body>
    </html>
  );
}

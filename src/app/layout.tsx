import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, IBM_Plex_Mono } from 'next/font/google';
import { getCanonicalBaseUrl, SITE_NAME } from '@/lib/seo';
import './globals.css';

const displayFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
});

const bodyFont = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
});

const monoFont = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

const baseUrl = getCanonicalBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'Podsy Pro – Automated Etsy Store System & 365-Day App',
    template: '%s | Podsy Pro',
  },
  description:
    'Start from zero with the 365-Day Guided App, 10 product generator apps, 100 winning niches, and Listing Wizard. Strictly 100 founding seats.',
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: 'Podsy Pro – Automated Etsy Store System & 365-Day App',
    description:
      'Start from zero with the 365-Day Guided App, 10 product generator apps, 100 winning niches, and Listing Wizard. Strictly 100 founding seats.',
    url: baseUrl,
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Podsy Pro – Automated Etsy Store System & 365-Day App',
    description:
      'Start from zero with the 365-Day Guided App, 10 product generator apps, 100 winning niches, and Listing Wizard. Strictly 100 founding seats.',
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('podsy-theme');if(t==='light'){document.documentElement.classList.remove('dark');}else{document.documentElement.classList.add('dark');}}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark scroll-smooth ${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#F5F5F5] font-sans text-[#212121] antialiased selection:bg-[#F1641E]/25 selection:text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5] dark:selection:text-white">
        {children}
      </body>
    </html>
  );
}

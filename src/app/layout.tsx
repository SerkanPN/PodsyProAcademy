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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`scroll-smooth ${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}`}
    >
      <body className="min-h-screen bg-[#F5F5F5] font-sans text-[#212121] antialiased selection:bg-[#F1641E]/20 selection:text-[#212121]">
        {children}
      </body>
    </html>
  );
}

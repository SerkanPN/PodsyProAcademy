import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Podsy Pro Digital Art Academy',
  description:
    'Global Etsy hybrid model academy, PodsyPro automation tools hub, templates, community, and partner ecosystem.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}

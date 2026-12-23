'use client';

import { usePathname } from '@/i18n/navigation';

interface LocaleFrameShellProps {
  banner: React.ReactNode;
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}

export function LocaleFrameShell({
  banner,
  header,
  footer,
  children,
}: LocaleFrameShellProps) {
  const pathname = usePathname() || '/';
  const isStandaloneEtsy =
    pathname === '/etsy' || pathname.startsWith('/etsy/');

  if (isStandaloneEtsy) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      {banner}
      {header}
      <main className="flex-1">{children}</main>
      {footer}
    </div>
  );
}

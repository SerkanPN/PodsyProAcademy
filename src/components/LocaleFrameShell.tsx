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
  const isStandaloneCockpit =
    pathname === '/etsy' ||
    pathname.startsWith('/etsy/') ||
    pathname === '/account' ||
    pathname.startsWith('/account/') ||
    pathname === '/extension-app' ||
    pathname.startsWith('/extension-app/');

  if (isStandaloneCockpit) {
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

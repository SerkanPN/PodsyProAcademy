import { Megaphone, ArrowRight } from 'lucide-react';
import type { AnnouncementBanner } from '@/lib/types';

const TONE_CLASSES: Record<AnnouncementBanner['tone'], string> = {
  orange: 'bg-[#F1641E] text-white',
  info: 'bg-indigo-600 text-white',
  emerald: 'bg-emerald-700 text-white',
  dark: 'bg-neutral-900 text-neutral-100 border-b border-white/10',
};

export function AnnouncementBannerBar({
  banner,
  locale = 'en',
}: {
  banner: AnnouncementBanner | null;
  locale?: string;
}) {
  if (!banner || !banner.enabled) return null;
  const text =
    (locale === 'tr' ? banner.text_tr : locale === 'id' ? banner.text_id : banner.text_en) ||
    banner.text_en ||
    banner.text_tr ||
    banner.text_id;

  if (!text.trim()) return null;

  const isSafeLink =
    banner.link_url &&
    (banner.link_url.startsWith('/') || /^https:\/\//i.test(banner.link_url));

  const content = (
    <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-semibold">
      <Megaphone className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
      <span>{text}</span>
      {isSafeLink && <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />}
    </div>
  );

  return (
    <div className={TONE_CLASSES[banner.tone] || TONE_CLASSES.orange}>
      {isSafeLink ? (
        <a
          href={banner.link_url}
          className="block transition hover:opacity-95"
          {...(banner.link_url.startsWith('https://')
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {})}
        >
          {content}
        </a>
      ) : (
        content
      )}
    </div>
  );
}

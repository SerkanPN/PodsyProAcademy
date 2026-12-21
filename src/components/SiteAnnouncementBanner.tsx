import { getAnnouncementBanner } from '@/lib/settings/banner.server';
import { AnnouncementBannerBar } from '@/components/AnnouncementBannerBar';

export async function SiteAnnouncementBanner({ locale = 'en' }: { locale?: string }) {
  const banner = await getAnnouncementBanner();
  return <AnnouncementBannerBar banner={banner} locale={locale} />;
}

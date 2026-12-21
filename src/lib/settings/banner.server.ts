import { createAdminClient } from '@/lib/supabase/admin';
import type { AnnouncementBanner } from '@/lib/types';

export async function getAnnouncementBanner(): Promise<AnnouncementBanner | null> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('site_settings')
      .select('value')
      .eq('key', 'announcement_banner')
      .maybeSingle();

    if (error || !data?.value) return null;
    const raw = data.value as Partial<AnnouncementBanner>;
    return {
      enabled: Boolean(raw.enabled),
      text_tr: typeof raw.text_tr === 'string' ? raw.text_tr : '',
      text_en: typeof raw.text_en === 'string' ? raw.text_en : '',
      text_id: typeof raw.text_id === 'string' ? raw.text_id : '',
      link_url: typeof raw.link_url === 'string' ? raw.link_url : '',
      tone:
        raw.tone === 'info' || raw.tone === 'emerald' || raw.tone === 'dark' || raw.tone === 'orange'
          ? raw.tone
          : 'orange',
    };
  } catch {
    return null;
  }
}

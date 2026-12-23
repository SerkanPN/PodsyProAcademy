import { createAdminClient } from '@/lib/supabase/admin';
import {
  DEFAULT_LANDING_PRESET,
  normalizeLandingPreset,
  type LandingPresetKey,
} from '@/lib/settings/landing';

export async function getActiveLandingPreset(): Promise<LandingPresetKey> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('site_settings')
      .select('value')
      .eq('key', 'landing_page_preset')
      .maybeSingle();

    if (error || !data?.value) return DEFAULT_LANDING_PRESET;
    const val = data.value as { preset?: unknown };
    return normalizeLandingPreset(val?.preset);
  } catch {
    return DEFAULT_LANDING_PRESET;
  }
}

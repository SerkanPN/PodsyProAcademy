// Server-only helper to load structured payment channels (USDT, GoPay, ShopeePay, Bank)
import { createClient } from '@/lib/supabase/server';
import { pickI18n, type StructuredPaymentChannels } from '@/lib/types';

export interface LoadedPaymentChannels {
  instructions: string;
  structured: StructuredPaymentChannels;
}

const EMPTY_STRUCTURED: StructuredPaymentChannels = {
  usdt_network: 'TRC20 / BEP20',
  usdt_address: '',
  usdt_note: '',
  gopay_number: '',
  gopay_name: '',
  shopeepay_number: '',
  shopeepay_name: '',
  bank_text: '',
};

export async function loadPaymentChannels(locale: string): Promise<LoadedPaymentChannels> {
  try {
    const supabase = await createClient();
    const { data: settings } = await supabase
      .from('site_settings')
      .select('key, value')
      .in('key', [
        'manual_payment_instructions',
        'payment_channels',
        'payment_channels_structured',
      ]);

    const instRow = settings?.find((s) => s.key === 'manual_payment_instructions');
    const legacyRow = settings?.find((s) => s.key === 'payment_channels');
    const structRow = settings?.find((s) => s.key === 'payment_channels_structured');

    const instructions = pickI18n(
      instRow?.value as Record<string, string> | undefined,
      locale,
      ''
    );

    const legacyText =
      ((legacyRow?.value as Record<string, string> | undefined)?.instructions_text) || '';

    const raw = (structRow?.value as Partial<StructuredPaymentChannels> | undefined) || {};

    return {
      instructions,
      structured: {
        usdt_network: raw.usdt_network || EMPTY_STRUCTURED.usdt_network,
        usdt_address: raw.usdt_address || '',
        usdt_note: raw.usdt_note || '',
        gopay_number: raw.gopay_number || '',
        gopay_name: raw.gopay_name || '',
        shopeepay_number: raw.shopeepay_number || '',
        shopeepay_name: raw.shopeepay_name || '',
        bank_text: raw.bank_text || legacyText,
      },
    };
  } catch {
    return {
      instructions: '',
      structured: EMPTY_STRUCTURED,
    };
  }
}

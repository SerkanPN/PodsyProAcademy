'use client';

import { useState } from 'react';
import { Check, Copy, Landmark, Smartphone, Wallet } from 'lucide-react';
import type { StructuredPaymentChannels } from '@/lib/types';

export type PaymentMethodKey = 'usdt' | 'gopay' | 'shopeepay' | 'bank';

interface PaymentChannelSelectorProps {
  channels: StructuredPaymentChannels;
  selectedMethod: PaymentMethodKey;
  onSelectMethod: (method: PaymentMethodKey) => void;
  locale: string;
}

const LABELS = {
  en: {
    chooseMethod: 'Select your payment method',
    usdt: 'USDT (Crypto)',
    gopay: 'GoPay',
    shopeepay: 'ShopeePay',
    bank: 'Bank / Other',
    network: 'Network',
    address: 'Wallet Address',
    number: 'Account Number',
    accountName: 'Account Name',
    copy: 'Copy',
    copied: 'Copied',
    notConfigured: 'Address will be shared by support@podsy.pro or configured in Admin Settings.',
  },
  tr: {
    chooseMethod: 'Ödeme yönteminizi seçin',
    usdt: 'USDT (Kripto)',
    gopay: 'GoPay',
    shopeepay: 'ShopeePay',
    bank: 'Banka / Diğer',
    network: 'Ağ (Network)',
    address: 'Cüzdan Adresi',
    number: 'Hesap / Telefon No',
    accountName: 'Alıcı Adı',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    notConfigured: 'Bu ödeme adresi henüz tanımlanmadı; support@podsy.pro üzerinden teyit alabilir veya Admin Ayarları ekranından ekleyebilirsiniz.',
  },
  id: {
    chooseMethod: 'Pilih metode pembayaran',
    usdt: 'USDT (Kripto)',
    gopay: 'GoPay',
    shopeepay: 'ShopeePay',
    bank: 'Bank / Lainnya',
    network: 'Jaringan',
    address: 'Alamat Dompet',
    number: 'Nomor Akun',
    accountName: 'Nama Pemilik',
    copy: 'Salin',
    copied: 'Disalin',
    notConfigured: 'Alamat belum dikonfigurasi. Hubungi support@podsy.pro atau atur di Pengaturan Admin.',
  },
};

export function PaymentChannelSelector({
  channels,
  selectedMethod,
  onSelectMethod,
  locale,
}: PaymentChannelSelectorProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = LABELS[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];

  async function handleCopy(key: string, value: string) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  }

  const methods: { key: PaymentMethodKey; label: string; icon: typeof Wallet }[] = [
    { key: 'usdt', label: copy.usdt, icon: Wallet },
    { key: 'gopay', label: copy.gopay, icon: Smartphone },
    { key: 'shopeepay', label: copy.shopeepay, icon: Smartphone },
    { key: 'bank', label: copy.bank, icon: Landmark },
  ];

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
        {copy.chooseMethod}
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {methods.map((item) => {
          const Icon = item.icon;
          const active = selectedMethod === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectMethod(item.key)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                active
                  ? 'border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FFB088]'
                  : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 hover:border-neutral-400 dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-300 dark:hover:border-white/25'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Channel Details */}
      <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-[#0E0E10]">
        {selectedMethod === 'usdt' && (
          <div className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-neutral-500 dark:text-neutral-400">{copy.network}</span>
              <span className="rounded-md bg-[#212121] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-[#F1641E]">
                {channels.usdt_network || 'TRC20 / BEP20'}
              </span>
            </div>
            {channels.usdt_address ? (
              <div>
                <p className="mb-1 text-neutral-500 dark:text-neutral-400">{copy.address}</p>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 break-all rounded-lg border border-neutral-200 bg-white px-3 py-2 font-mono text-xs text-[#212121] dark:border-white/10 dark:bg-[#151518] dark:text-white">
                    {channels.usdt_address}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('usdt', channels.usdt_address)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[11px] font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
                  >
                    {copiedKey === 'usdt' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        {copy.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        {copy.copy}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-neutral-500 dark:text-neutral-400">{copy.notConfigured}</p>
            )}
            {channels.usdt_note && (
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{channels.usdt_note}</p>
            )}
          </div>
        )}

        {selectedMethod === 'gopay' && (
          <div className="space-y-2.5 text-xs">
            {channels.gopay_name && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">{copy.accountName}</span>
                <span className="font-semibold text-[#212121] dark:text-white">{channels.gopay_name}</span>
              </div>
            )}
            {channels.gopay_number ? (
              <div>
                <p className="mb-1 text-neutral-500 dark:text-neutral-400">{copy.number}</p>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 font-mono text-sm font-bold text-[#212121] dark:border-white/10 dark:bg-[#151518] dark:text-white">
                    {channels.gopay_number}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('gopay', channels.gopay_number)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[11px] font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
                  >
                    {copiedKey === 'gopay' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        {copy.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        {copy.copy}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-neutral-500 dark:text-neutral-400">{copy.notConfigured}</p>
            )}
          </div>
        )}

        {selectedMethod === 'shopeepay' && (
          <div className="space-y-2.5 text-xs">
            {channels.shopeepay_name && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">{copy.accountName}</span>
                <span className="font-semibold text-[#212121] dark:text-white">
                  {channels.shopeepay_name}
                </span>
              </div>
            )}
            {channels.shopeepay_number ? (
              <div>
                <p className="mb-1 text-neutral-500 dark:text-neutral-400">{copy.number}</p>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 font-mono text-sm font-bold text-[#212121] dark:border-white/10 dark:bg-[#151518] dark:text-white">
                    {channels.shopeepay_number}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('shopeepay', channels.shopeepay_number)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[11px] font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
                  >
                    {copiedKey === 'shopeepay' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        {copy.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        {copy.copy}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-neutral-500 dark:text-neutral-400">{copy.notConfigured}</p>
            )}
          </div>
        )}

        {selectedMethod === 'bank' && (
          <div className="whitespace-pre-line font-mono text-xs leading-relaxed text-[#212121] dark:text-neutral-200">
            {channels.bank_text || copy.notConfigured}
          </div>
        )}
      </div>
    </div>
  );
}

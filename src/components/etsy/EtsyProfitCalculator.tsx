'use client';

import { useState, useEffect } from 'react';
import { Calculator } from 'lucide-react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';

interface EtsyProfitCalculatorProps {
  locale: EtsyCopyLocale;
  initialPriceUsd?: number;
  initialLabel?: string;
}

const CALC_COPY = {
  en: {
    title: 'Etsy Fee & Net Profit Calculator',
    subtitle:
      'Models real 2026 Etsy Seller Fees ($0.20 listing + 6.5% transaction + 3% + $0.25 processing + optional Offsite Ads) before launching a listing.',
    selectedItem: 'Pre-filled from listing',
    salePrice: 'Listing Sale Price ($)',
    shippingCharged: 'Shipping Charged to Buyer ($)',
    productCost: 'Product / POD Base Cost ($)',
    shippingCost: 'Actual Shipping Cost ($)',
    offsiteAds: 'Offsite Ads Attribution',
    adsNone: 'None (0%)',
    ads12: 'Mandatory High-Rev (12%)',
    ads15: 'Standard Opt-in (15%)',
    breakdown: 'Per-Order Margin Breakdown',
    grossRevenue: 'Gross Order Total',
    listingFee: 'Etsy Listing Fee',
    txFee: 'Transaction Fee (6.5%)',
    paymentFee: 'Payment Processing (3% + $0.25)',
    adsFee: 'Offsite Ads Fee',
    totalFees: 'Total Etsy Fees',
    totalCosts: 'COGS + Shipping Cost',
    netProfit: 'Estimated Net Profit',
    margin: 'Net Margin',
    breakEven: 'Break-Even Sale Price',
    roi: 'Return on Cost (ROI)',
  },
  tr: {
    title: 'Etsy Komisyon ve Net Kâr Hesaplayıcı',
    subtitle:
      'İlan açmadan önce güncel Etsy kesintilerini ($0.20 ilan + %6.5 işlem + %3 + $0.25 ödeme altyapısı + opsiyonel Offsite Ads) net kâr bazında hesaplayın.',
    selectedItem: 'İlandan aktarıldı',
    salePrice: 'İlan Satış Fiyatı ($)',
    shippingCharged: 'Alıcıdan Alınan Kargo ($)',
    productCost: 'Ürün / POD Üretim Maliyeti ($)',
    shippingCost: 'Gerçek Kargo Maliyeti ($)',
    offsiteAds: 'Etsy Offsite Ads Kesintisi',
    adsNone: 'Yok (%0)',
    ads12: 'Zorunlu Üst Dilim (%12)',
    ads15: 'Standart Reklam (%15)',
    breakdown: 'Sipariş Başına Detaylı Kâr Dökümü',
    grossRevenue: 'Brüt Sipariş Toplamı',
    listingFee: 'İlan Listeleme Ücreti',
    txFee: 'İşlem Komisyonu (%6.5)',
    paymentFee: 'Ödeme İşlem Ücreti (%3 + $0.25)',
    adsFee: 'Offsite Ads Kesintisi',
    totalFees: 'Toplam Etsy Kesintileri',
    totalCosts: 'Ürün + Kargo Maliyeti',
    netProfit: 'Tahmini Net Kâr',
    margin: 'Net Kâr Marjı',
    breakEven: 'Başabaş Satış Fiyatı',
    roi: 'Maliyet Getirisi (ROI)',
  },
  id: {
    title: 'Kalkulator Biaya & Profit Bersih Etsy',
    subtitle:
      'Hitung potongan biaya Etsy nyata ($0.20 listing + 6.5% transaksi + 3% + $0.25 pembayaran + opsional Offsite Ads) sebelum merilis produk.',
    selectedItem: 'Diisi dari produk',
    salePrice: 'Harga Jual Listing ($)',
    shippingCharged: 'Ongkir Dibayar Pembeli ($)',
    productCost: 'Biaya Modal / POD ($)',
    shippingCost: 'Biaya Pengiriman Asli ($)',
    offsiteAds: 'Potongan Offsite Ads',
    adsNone: 'Tidak Ada (0%)',
    ads12: 'Wajib Omzet Tinggi (12%)',
    ads15: 'Standar Opt-in (15%)',
    breakdown: 'Rincian Profit per Pesanan',
    grossRevenue: 'Total Pesanan Kotor',
    listingFee: 'Biaya Listing Etsy',
    txFee: 'Biaya Transaksi (6.5%)',
    paymentFee: 'Biaya Pembayaran (3% + $0.25)',
    adsFee: 'Biaya Offsite Ads',
    totalFees: 'Total Biaya Etsy',
    totalCosts: 'Modal + Ongkir',
    netProfit: 'Estimasi Profit Bersih',
    margin: 'Margin Bersih',
    breakEven: 'Harga Impas (Break-Even)',
    roi: 'ROI Modal',
  },
} as const;

export function EtsyProfitCalculator({
  locale,
  initialPriceUsd,
  initialLabel,
}: EtsyProfitCalculatorProps) {
  const c = CALC_COPY[locale];

  const [salePrice, setSalePrice] = useState<string>(
    initialPriceUsd && initialPriceUsd > 0 ? String(initialPriceUsd) : '29.90'
  );
  const [shippingCharged, setShippingCharged] = useState<string>('0');
  const [productCost, setProductCost] = useState<string>('11.50');
  const [shippingCost, setShippingCost] = useState<string>('0');
  const [offsiteAdsPct, setOffsiteAdsPct] = useState<0 | 12 | 15>(0);

  useEffect(() => {
    if (initialPriceUsd && initialPriceUsd > 0) {
      setSalePrice(String(initialPriceUsd));
    }
  }, [initialPriceUsd]);

  const priceNum = Math.max(0, Number(salePrice) || 0);
  const shipInNum = Math.max(0, Number(shippingCharged) || 0);
  const cogsNum = Math.max(0, Number(productCost) || 0);
  const shipOutNum = Math.max(0, Number(shippingCost) || 0);

  const gross = priceNum + shipInNum;
  const listingFee = gross > 0 ? 0.2 : 0;
  const txFee = gross * 0.065;
  const paymentFee = gross > 0 ? gross * 0.03 + 0.25 : 0;
  const adsFee = gross * (offsiteAdsPct / 100);
  const totalFees = listingFee + txFee + paymentFee + adsFee;
  const totalCosts = cogsNum + shipOutNum;
  const netProfit = gross - totalFees - totalCosts;
  const marginPct = gross > 0 ? (netProfit / gross) * 100 : 0;
  const roiPct = totalCosts > 0 ? (netProfit / totalCosts) * 100 : 0;

  const feeRate = 0.065 + 0.03 + offsiteAdsPct / 100;
  const breakEven =
    feeRate < 1 ? Math.max(0, (totalCosts + 0.45) / (1 - feeRate) - shipInNum) : 0;

  const fmtUsd = (val: number) => `${val < 0 ? '-' : ''}$${Math.abs(val).toFixed(2)}`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-6 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-start gap-3 border-b border-neutral-200 pb-4 dark:border-white/10">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
              {c.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
              {c.subtitle}
            </p>
            {initialLabel && (
              <p className="mt-2 text-xs font-semibold text-[#F1641E]">
                {c.selectedItem}: {initialLabel}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {c.salePrice}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3.5 py-2.5 font-mono text-sm font-semibold text-[#212121] tabular-nums focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {c.shippingCharged}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={shippingCharged}
              onChange={(e) => setShippingCharged(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3.5 py-2.5 font-mono text-sm font-semibold text-[#212121] tabular-nums focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {c.productCost}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={productCost}
              onChange={(e) => setProductCost(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3.5 py-2.5 font-mono text-sm font-semibold text-[#212121] tabular-nums focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {c.shippingCost}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={shippingCost}
              onChange={(e) => setShippingCost(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3.5 py-2.5 font-mono text-sm font-semibold text-[#212121] tabular-nums focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
          </div>
        </div>

        <div className="mt-5">
          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            {c.offsiteAds}
          </label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(
              [
                { value: 0, label: c.adsNone },
                { value: 12, label: c.ads12 },
                { value: 15, label: c.ads15 },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setOffsiteAdsPct(opt.value)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  offsiteAdsPct === opt.value
                    ? 'border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                    : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-6 dark:border-white/10 dark:bg-[#151518]">
        <h3 className="text-xs font-semibold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
          {c.breakdown}
        </h3>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {c.netProfit}
            </div>
            <div
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                netProfit >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {fmtUsd(netProfit)}
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {c.margin}
            </div>
            <div
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                marginPct >= 20
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : marginPct >= 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {marginPct.toFixed(1)}%
            </div>
          </div>
        </div>

        <dl className="mt-5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2 dark:border-white/5">
            <dt className="text-neutral-600 dark:text-neutral-400">{c.grossRevenue}</dt>
            <dd className="font-mono font-semibold text-[#212121] tabular-nums dark:text-white">
              {fmtUsd(gross)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-neutral-600 dark:text-neutral-400">{c.listingFee}</dt>
            <dd className="font-mono text-neutral-700 tabular-nums dark:text-neutral-300">
              -{fmtUsd(listingFee)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-neutral-600 dark:text-neutral-400">{c.txFee}</dt>
            <dd className="font-mono text-neutral-700 tabular-nums dark:text-neutral-300">
              -{fmtUsd(txFee)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-neutral-600 dark:text-neutral-400">{c.paymentFee}</dt>
            <dd className="font-mono text-neutral-700 tabular-nums dark:text-neutral-300">
              -{fmtUsd(paymentFee)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2 dark:border-white/5">
            <dt className="text-neutral-600 dark:text-neutral-400">{c.adsFee}</dt>
            <dd className="font-mono text-neutral-700 tabular-nums dark:text-neutral-300">
              -{fmtUsd(adsFee)}
            </dd>
          </div>
          <div className="flex items-center justify-between font-semibold">
            <dt className="text-[#212121] dark:text-white">{c.totalFees}</dt>
            <dd className="font-mono text-rose-600 tabular-nums dark:text-rose-400">
              -{fmtUsd(totalFees)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2 font-semibold dark:border-white/5">
            <dt className="text-[#212121] dark:text-white">{c.totalCosts}</dt>
            <dd className="font-mono text-neutral-700 tabular-nums dark:text-neutral-300">
              -{fmtUsd(totalCosts)}
            </dd>
          </div>
          <div className="flex items-center justify-between pt-1">
            <dt className="text-neutral-600 dark:text-neutral-400">{c.breakEven}</dt>
            <dd className="font-mono font-bold text-[#212121] tabular-nums dark:text-white">
              {fmtUsd(breakEven)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-neutral-600 dark:text-neutral-400">{c.roi}</dt>
            <dd className="font-mono font-bold text-[#212121] tabular-nums dark:text-white">
              {roiPct.toFixed(1)}%
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

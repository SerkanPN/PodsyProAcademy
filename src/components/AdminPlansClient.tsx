'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import { savePlanAction } from '@/app/admin/actions';
import type { Plan } from '@/lib/types';

function PlanEditorCard({ plan }: { plan: Plan }) {
  const [priceUsd, setPriceUsd] = useState(String(plan.price_usd ?? 0));
  const [priceTry, setPriceTry] = useState(String(plan.price_try ?? 0));
  const [priceIdr, setPriceIdr] = useState(String(plan.price_idr ?? 0));
  const [normalUsd, setNormalUsd] = useState(
    plan.normal_price_usd !== null && plan.normal_price_usd !== undefined
      ? String(plan.normal_price_usd)
      : ''
  );
  const [normalIdr, setNormalIdr] = useState(
    plan.normal_price_idr !== null && plan.normal_price_idr !== undefined
      ? String(plan.normal_price_idr)
      : ''
  );
  const [seatLimit, setSeatLimit] = useState(
    plan.seat_limit !== null && plan.seat_limit !== undefined ? String(plan.seat_limit) : ''
  );
  const [isActive, setIsActive] = useState(Boolean(plan.is_active));
  const [nameTr, setNameTr] = useState(plan.name_i18n?.tr || '');
  const [nameEn, setNameEn] = useState(plan.name_i18n?.en || '');
  const [nameId, setNameId] = useState(plan.name_i18n?.id || '');
  const [descTr, setDescTr] = useState(plan.description_i18n?.tr || '');
  const [descEn, setDescEn] = useState(plan.description_i18n?.en || '');
  const [descId, setDescId] = useState(plan.description_i18n?.id || '');
  const [featuresTr, setFeaturesTr] = useState((plan.features_i18n?.tr || []).join('\n'));
  const [featuresEn, setFeaturesEn] = useState((plan.features_i18n?.en || []).join('\n'));
  const [featuresId, setFeaturesId] = useState((plan.features_i18n?.id || []).join('\n'));

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);

    const res = await savePlanAction({
      id: plan.id,
      price_usd: Number(priceUsd) || 0,
      price_try: Number(priceTry) || 0,
      price_idr: Number(priceIdr) || 0,
      normal_price_usd: normalUsd.trim() === '' ? null : Number(normalUsd),
      normal_price_idr: normalIdr.trim() === '' ? null : Number(normalIdr),
      seat_limit: seatLimit.trim() === '' ? null : Number(seatLimit),
      is_active: isActive,
      name_tr: nameTr,
      name_en: nameEn,
      name_id: nameId,
      desc_tr: descTr,
      desc_en: descEn,
      desc_id: descId,
      features_tr: featuresTr.split('\n'),
      features_en: featuresEn.split('\n'),
      features_id: featuresId.split('\n'),
    });

    setBusy(false);
    if (!res.ok) {
      setStatus({ type: 'err', text: res.error || 'Kaydedilemedi.' });
    } else {
      setStatus({ type: 'ok', text: 'Paket bilgileri güncellendi ve fiyat sayfaları yenilendi.' });
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase text-[#F1641E]">
            {plan.slug} · {plan.grants_role}
          </span>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {nameTr || nameEn || plan.slug}
          </h2>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          Satışta (Aktif)
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Fiyat (USD)</label>
          <input
            type="number"
            step="0.01"
            value={priceUsd}
            onChange={(e) => setPriceUsd(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Fiyat (TRY)</label>
          <input
            type="number"
            step="0.01"
            value={priceTry}
            onChange={(e) => setPriceTry(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Fiyat (IDR)</label>
          <input
            type="number"
            step="1"
            value={priceIdr}
            onChange={(e) => setPriceIdr(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Liste Fiyatı (USD)</label>
          <input
            type="number"
            step="0.01"
            placeholder="opsiyonel"
            value={normalUsd}
            onChange={(e) => setNormalUsd(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Liste Fiyatı (IDR)</label>
          <input
            type="number"
            step="1"
            placeholder="opsiyonel"
            value={normalIdr}
            onChange={(e) => setNormalIdr(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Kontenjan</label>
          <input
            type="number"
            step="1"
            placeholder="sınırsız"
            value={seatLimit}
            onChange={(e) => setSeatLimit(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Paket Adı (TR)</label>
          <input
            value={nameTr}
            onChange={(e) => setNameTr(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Paket Adı (EN)</label>
          <input
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Paket Adı (ID)</label>
          <input
            value={nameId}
            onChange={(e) => setNameId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Açıklama (TR)</label>
          <textarea
            rows={2}
            value={descTr}
            onChange={(e) => setDescTr(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Açıklama (EN)</label>
          <textarea
            rows={2}
            value={descEn}
            onChange={(e) => setDescEn(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Açıklama (ID)</label>
          <textarea
            rows={2}
            value={descId}
            onChange={(e) => setDescId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Özellikler TR (satır başına 1)</label>
          <textarea
            rows={4}
            value={featuresTr}
            onChange={(e) => setFeaturesTr(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Özellikler EN (satır başına 1)</label>
          <textarea
            rows={4}
            value={featuresEn}
            onChange={(e) => setFeaturesEn(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold">Özellikler ID (satır başına 1)</label>
          <textarea
            rows={4}
            value={featuresId}
            onChange={(e) => setFeaturesId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          {status && (
            <p
              className={`text-xs font-medium ${
                status.type === 'ok'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {status.text}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {busy ? 'Kaydediliyor...' : 'Paketi Kaydet'}
        </button>
      </div>
    </form>
  );
}

export function AdminPlansClient({ initialPlans }: { initialPlans: Plan[] }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Paketler, Fiyatlandırma & Kontenjan
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          USD/TRY/IDR fiyatlarını, liste fiyatlarını, kontenjan sınırlarını ve çok dilli paket özelliklerini anlık güncelleyin.
        </p>
      </div>

      {initialPlans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
          Henüz kayıtlı paket bulunmuyor.
        </div>
      ) : (
        <div className="space-y-5">
          {initialPlans.map((plan) => (
            <PlanEditorCard key={plan.id} plan={plan} />
          ))}
        </div>
      )}
    </div>
  );
}

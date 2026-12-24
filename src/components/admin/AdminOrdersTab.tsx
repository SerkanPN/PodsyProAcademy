'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CreditCard,
  FileText,
  Gift,
  MapPin,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';

type OrdersSubTab = 'orders' | 'transactions' | 'reviews' | 'ledger' | 'payments';

interface ConnectedShopOption {
  id: string;
  etsy_shop_id: number;
  shop_name: string;
  last_synced_at?: string | null;
}

interface GenericRecord extends Record<string, unknown> {
  id?: string;
  shop_name?: string | null;
}

function fmtDate(iso?: unknown): string {
  if (!iso || typeof iso !== 'string') return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtMoney(val: unknown, currency = 'USD'): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '—';
  return `${n.toFixed(2)} ${currency}`;
}

export function AdminOrdersTab() {
  const [sub, setSub] = useState<OrdersSubTab>('orders');
  const [items, setItems] = useState<GenericRecord[]>([]);
  const [shops, setShops] = useState<ConnectedShopOption[]>([]);
  const [selectedShopId, setSelectedShopId] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selected, setSelected] = useState<GenericRecord | null>(null);

  const loadData = useCallback(async (targetSub: OrdersSubTab, q: string, shopId: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ sub: targetSub });
      if (q.trim()) params.set('q', q.trim());
      if (shopId) params.set('shop_id', shopId);
      const res = await fetch(`/api/admin/etsy-orders?${params.toString()}`, { cache: 'no-store' });
      const json = (await res.json()) as {
        ready?: boolean;
        items?: GenericRecord[];
        shops?: ConnectedShopOption[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(json.error || 'Veriler yüklenemedi.');
        return;
      }
      setReady(json.ready !== false);
      setItems(json.items || []);
      if (Array.isArray(json.shops)) setShops(json.shops);
    } catch {
      setErrorMsg('Sunucuya bağlanırken hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(sub, searchQ, selectedShopId);
  }, [sub, selectedShopId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadData(sub, searchQ, selectedShopId);
  };

  return (
    <div className="space-y-4 pt-4">
      {!ready && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            Tam sipariş ve detay tabloları için Supabase SQL Editor’de{' '}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-semibold dark:bg-amber-900/40">
              supabase/migrations/0019_etsy_full_raw_orders_and_admin_intel.sql
            </code>{' '}
            dosyasını çalıştırın.
          </div>
        </div>
      )}

      {/* Sub-tabs + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'orders' as const, label: 'Siparişler & Müşteriler', icon: ShoppingBag },
            { id: 'transactions' as const, label: 'Varyasyon & SKU', icon: Package },
            { id: 'reviews' as const, label: 'Yorumlar', icon: MessageSquare },
            { id: 'ledger' as const, label: 'Defter (Ledger)', icon: FileText },
            { id: 'payments' as const, label: 'Ödemeler', icon: CreditCard },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setSub(btn.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  sub === btn.id
                    ? 'bg-slate-900 text-white dark:bg-[#F1641E]'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {btn.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
          <select
            value={selectedShopId}
            onChange={(e) => setSelectedShopId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">Tüm Bağlı Mağazalar</option>
            {shops.map((s) => (
              <option key={s.id} value={String(s.etsy_shop_id)}>
                {s.shop_name}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Ad, e-posta, şehir, ürün..."
              className="w-48 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#F1641E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#d85415] disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Ara
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-slate-700">
            Kayıtlı veri bulunamadı. Bağlı mağazayı senkronize ettikten sonra tüm kayıtlar burada listelenir.
          </div>
        ) : sub === 'orders' ? (
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-3 font-medium">Sipariş / Mağaza</th>
                <th className="py-2.5 pr-3 font-medium">Alıcı (Ad / E-posta)</th>
                <th className="py-2.5 pr-3 font-medium">Adres / Ülke</th>
                <th className="py-2.5 pr-3 font-medium">Ürünler & Varyasyon</th>
                <th className="py-2.5 pr-3 font-medium">Tutar</th>
                <th className="py-2.5 pr-3 font-medium">Durum</th>
                <th className="py-2.5 pr-3 font-medium">Tarih</th>
                <th className="py-2.5 text-right font-medium">Detay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((r, i) => {
                const txList = Array.isArray(r.items_json)
                  ? (r.items_json as Array<Record<string, unknown>>)
                  : [];
                return (
                  <tr
                    key={String(r.id || r.etsy_receipt_id || i)}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 pr-3 font-mono">
                      <p className="font-bold text-slate-900 dark:text-white">
                        #{String(r.etsy_receipt_id || '')}
                      </p>
                      <p className="text-[11px] font-sans text-slate-500">{r.shop_name || '—'}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {String(r.buyer_name || '—')}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {String(r.buyer_email || '—')}
                      </p>
                      {Boolean(r.is_gift) && (
                        <span className="mt-0.5 inline-flex items-center gap-1 rounded bg-pink-100 px-1.5 py-0.5 text-[10px] font-semibold text-pink-700 dark:bg-pink-500/20 dark:text-pink-300">
                          <Gift className="h-2.5 w-2.5" /> Hediye
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-[11px] text-slate-600 dark:text-slate-300">
                      <p className="max-w-[200px] truncate">
                        {[r.city, r.state, r.zip].filter(Boolean).join(', ') || '—'}
                      </p>
                      <p className="font-mono text-slate-500">
                        {String(r.buyer_country_iso || '—')}
                      </p>
                    </td>
                    <td className="max-w-[240px] py-3 pr-3">
                      {txList.slice(0, 2).map((item, idx) => {
                        const vars = Array.isArray(item.variations)
                          ? (item.variations as Array<{ formatted_name?: string; formatted_value?: string }>)
                          : [];
                        return (
                          <div key={idx} className="mb-1 last:mb-0">
                            <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                              {String(item.quantity || 1)}× {String(item.title || '')}
                            </p>
                            {vars.length > 0 && (
                              <p className="truncate text-[10px] text-[#F1641E]">
                                {vars.map((v) => `${v.formatted_name}: ${v.formatted_value}`).join(' · ')}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </td>
                    <td className="py-3 pr-3 font-mono font-bold whitespace-nowrap text-slate-900 dark:text-white">
                      {fmtMoney(r.grandtotal_amount, String(r.currency || 'USD'))}
                    </td>
                    <td className="py-3 pr-3 text-[11px] font-semibold whitespace-nowrap">
                      <span
                        className={
                          r.is_shipped
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : r.is_paid
                              ? 'text-[#F1641E]'
                              : 'text-slate-500'
                        }
                      >
                        {String(r.status || (r.is_shipped ? 'SHIPPED' : 'PAID'))}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px] whitespace-nowrap text-slate-500">
                      {fmtDate(r.receipt_created_at)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(r)}
                        className="rounded-lg bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-800 transition hover:bg-[#F1641E] hover:text-white dark:bg-slate-800 dark:text-slate-200"
                      >
                        Tam Detay
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : sub === 'transactions' ? (
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-3 font-medium">Ürün / Mağaza</th>
                <th className="py-2.5 pr-3 font-medium">SKU</th>
                <th className="py-2.5 pr-3 font-medium">Varyasyonlar (Boyut / Renk)</th>
                <th className="py-2.5 pr-3 font-medium">Adet × Fiyat</th>
                <th className="py-2.5 pr-3 font-medium">Kargo</th>
                <th className="py-2.5 pr-3 font-medium">Tarih</th>
                <th className="py-2.5 text-right font-medium">Ham</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((t, i) => {
                const vars = Array.isArray(t.variations_json)
                  ? (t.variations_json as Array<{ formatted_name?: string; formatted_value?: string }>)
                  : [];
                return (
                  <tr key={String(t.id || t.transaction_id || i)}>
                    <td className="max-w-[260px] py-3 pr-3">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">
                        {String(t.title || '—')}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {t.shop_name || '—'} · #{String(t.receipt_id || '')}
                      </p>
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px]">{String(t.sku || '—')}</td>
                    <td className="py-3 pr-3 text-[11px]">
                      {vars.length > 0 ? (
                        vars.map((v, idx) => (
                          <span
                            key={idx}
                            className="mr-1 mb-1 inline-block rounded bg-orange-100 px-1.5 py-0.5 font-medium text-orange-800 dark:bg-orange-500/20 dark:text-orange-300"
                          >
                            {v.formatted_name}: {v.formatted_value}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-mono font-bold whitespace-nowrap">
                      {String(t.quantity || 1)}× {fmtMoney(t.price_amount, String(t.currency || 'USD'))}
                    </td>
                    <td className="py-3 pr-3 font-mono whitespace-nowrap">
                      {fmtMoney(t.shipping_cost_amount, String(t.currency || 'USD'))}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px] whitespace-nowrap text-slate-500">
                      {fmtDate(t.tx_created_at)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(t)}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-[#F1641E] hover:text-white dark:bg-slate-800 dark:text-slate-200"
                      >
                        JSON
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : sub === 'reviews' ? (
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-3 font-medium">Puan</th>
                <th className="py-2.5 pr-3 font-medium">Mağaza / İlan</th>
                <th className="py-2.5 pr-3 font-medium">Alıcı ID</th>
                <th className="py-2.5 pr-3 font-medium">Yorum</th>
                <th className="py-2.5 pr-3 font-medium">Tarih</th>
                <th className="py-2.5 text-right font-medium">Ham</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((rev, i) => (
                <tr key={String(rev.id || rev.review_key || i)}>
                  <td className="py-3 pr-3 whitespace-nowrap text-amber-500">
                    <span className="inline-flex items-center gap-1 font-mono font-bold">
                      <Star className="h-3.5 w-3.5 fill-amber-500" />
                      {String(rev.rating || 5)}
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {rev.shop_name || '—'}
                    </p>
                    <p className="font-mono text-[10px] text-slate-500">
                      #{String(rev.listing_id || '')}
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-[11px]">
                    {String(rev.buyer_user_id || '—')}
                  </td>
                  <td className="max-w-[360px] py-3 pr-3 text-slate-700 dark:text-slate-300">
                    {String(rev.review_text || '—')}
                  </td>
                  <td className="py-3 pr-3 font-mono text-[11px] whitespace-nowrap text-slate-500">
                    {fmtDate(rev.review_created_at)}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(rev)}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-[#F1641E] hover:text-white dark:bg-slate-800 dark:text-slate-200"
                    >
                      JSON
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-3 font-medium">ID / Mağaza</th>
                <th className="py-2.5 pr-3 font-medium">Tip / Durum</th>
                <th className="py-2.5 pr-3 font-medium">Açıklama / Sipariş</th>
                <th className="py-2.5 pr-3 font-medium">Tutar</th>
                <th className="py-2.5 pr-3 font-medium">Tarih</th>
                <th className="py-2.5 text-right font-medium">Ham</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((row, i) => (
                <tr key={String(row.id || row.entry_id || row.payment_id || i)}>
                  <td className="py-3 pr-3 font-mono">
                    <p className="font-bold">#{String(row.entry_id || row.payment_id || '')}</p>
                    <p className="font-sans text-[11px] text-slate-500">{row.shop_name || '—'}</p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-[11px]">
                    {String(row.ledger_type || row.status || '—')}
                  </td>
                  <td className="max-w-[300px] truncate py-3 pr-3 text-slate-700 dark:text-slate-300">
                    {String(row.description || (row.receipt_id ? `Receipt #${row.receipt_id}` : '—'))}
                  </td>
                  <td className="py-3 pr-3 font-mono font-bold whitespace-nowrap">
                    {fmtMoney(
                      sub === 'payments' ? row.amount_net : row.amount,
                      String(row.currency || 'USD')
                    )}
                  </td>
                  <td className="py-3 pr-3 font-mono text-[11px] whitespace-nowrap text-slate-500">
                    {fmtDate(row.entry_created_at || row.payment_created_at)}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(row)}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-[#F1641E] hover:text-white dark:bg-slate-800 dark:text-slate-200"
                    >
                      JSON
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Full Raw Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {selected.etsy_receipt_id
                    ? `Sipariş #${String(selected.etsy_receipt_id)}`
                    : 'Tam Ham Veri'}
                </h3>
                <p className="text-xs text-slate-500">{selected.shop_name || 'Bağlı Mağaza'}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-slate-900 dark:border-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs">
              {Boolean(selected.etsy_receipt_id) && (
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                      <MapPin className="h-3.5 w-3.5 text-[#F1641E]" /> Alıcı & Teslimat Adresi
                    </p>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {String(selected.buyer_name || '—')}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      {String(selected.buyer_email || '—')}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-slate-600 dark:text-slate-300">
                      {String(
                        selected.formatted_address ||
                          [
                            selected.first_line,
                            selected.second_line,
                            [selected.city, selected.state, selected.zip].filter(Boolean).join(' '),
                            selected.buyer_country_iso,
                          ]
                            .filter(Boolean)
                            .join('\n') ||
                          '—'
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                      <Truck className="h-3.5 w-3.5 text-[#F1641E]" /> Notlar, Kargo & Finans
                    </p>
                    <p>
                      Ara Toplam: <strong>{fmtMoney(selected.subtotal_amount, String(selected.currency || 'USD'))}</strong> · Kargo:{' '}
                      <strong>{fmtMoney(selected.total_shipping_cost, String(selected.currency || 'USD'))}</strong>
                    </p>
                    <p>
                      Vergi/VAT: <strong>{fmtMoney(Number(selected.total_tax_cost || 0) + Number(selected.total_vat_cost || 0), String(selected.currency || 'USD'))}</strong> · İndirim:{' '}
                      <strong>{fmtMoney(selected.discount_amount, String(selected.currency || 'USD'))}</strong>
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#F1641E]">
                      Toplam: {fmtMoney(selected.grandtotal_amount, String(selected.currency || 'USD'))}
                    </p>
                    {Boolean(selected.message_from_buyer) && (
                      <p className="mt-2 rounded bg-white p-2 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                        <strong>Alıcı Notu:</strong> {String(selected.message_from_buyer)}
                      </p>
                    )}
                    {Boolean(selected.gift_message) && (
                      <p className="mt-1 rounded bg-white p-2 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                        <strong>Hediye Notu:</strong> {String(selected.gift_message)}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1.5 text-[11px] font-bold text-slate-500 uppercase">
                  Tam Ham Etsy API Yanıtı (JSON)
                </p>
                <pre className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-[11px] text-slate-200 dark:border-slate-800">
                  {JSON.stringify(selected.raw_receipt_json || selected.raw_json || selected, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';
import {
  normalizeKeywordText,
  runAutomatedIntelBatch,
} from '@/lib/etsy/intel-automation.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const HEADER_WORDS = new Set([
  'keyword',
  'keywords',
  'kelime',
  'kelimeler',
  'anahtar kelime',
  'anahtar kelimeler',
  'tag',
  'tags',
  'etiket',
  'etiketler',
  'query',
  'search',
  'term',
  'title',
]);

async function requireAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { admin, user };
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim();
  }
  if (typeof val === 'object') {
    if ('text' in val && typeof val.text === 'string') return val.text.trim();
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text).join('').trim();
    }
    if ('result' in val && val.result !== undefined) return String(val.result).trim();
  }
  return '';
}

interface ParsedKeywordRow {
  keyword: string;
  category: string | null;
}

function parseDelimitedText(text: string): ParsedKeywordRow[] {
  const lines = text.split(/\r?\n/);
  const rows: ParsedKeywordRow[] = [];
  let kwColIdx = 0;
  let catColIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue;

    // Split CSV/TSV/semicolon or fallback to plain line
    const sep = rawLine.includes('\t')
      ? '\t'
      : rawLine.includes(';')
        ? ';'
        : rawLine.includes(',')
          ? ','
          : null;

    if (!sep) {
      const clean = normalizeKeywordText(rawLine.replace(/^["']|["']$/g, ''));
      if (i === 0 && HEADER_WORDS.has(clean.toLowerCase())) continue;
      if (clean.length >= 2) rows.push({ keyword: clean, category: null });
      continue;
    }

    const cells = rawLine
      .split(sep)
      .map((c) => c.trim().replace(/^["']|["']$/g, ''));

    if (i === 0) {
      const foundKw = cells.findIndex((c) => HEADER_WORDS.has(c.toLowerCase()));
      const foundCat = cells.findIndex((c) =>
        ['category', 'kategori', 'niche', 'nis', 'group', 'grup'].includes(c.toLowerCase())
      );
      if (foundKw >= 0 || foundCat >= 0) {
        if (foundKw >= 0) kwColIdx = foundKw;
        catColIdx = foundCat;
        continue;
      }
      // If CSV has only 1 row or looks like comma-separated keywords on one line without category
      if (lines.length <= 2 && cells.length > 2) {
        for (const c of cells) {
          const clean = normalizeKeywordText(c);
          if (clean.length >= 2 && !HEADER_WORDS.has(clean.toLowerCase())) {
            rows.push({ keyword: clean, category: null });
          }
        }
        return rows;
      }
    }

    const kw = normalizeKeywordText(cells[kwColIdx] || cells[0] || '');
    const cat = catColIdx >= 0 && cells[catColIdx] ? cells[catColIdx].slice(0, 80) : null;
    if (kw.length >= 2 && !HEADER_WORDS.has(kw.toLowerCase())) {
      rows.push({ keyword: kw, category: cat });
    }
  }
  return rows;
}

async function parseExcelBuffer(buffer: ArrayBuffer): Promise<ParsedKeywordRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const rows: ParsedKeywordRow[] = [];

  for (const sheet of workbook.worksheets) {
    let kwCol = 1;
    let catCol = -1;
    let headerProcessed = false;

    sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      const values = new Map<number, string>();
      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        const str = cellToString(cell.value);
        if (str) values.set(colNumber, str);
      });
      if (values.size === 0) return;

      if (rowNumber === 1 && !headerProcessed) {
        headerProcessed = true;
        let isHeader = false;
        for (const [col, str] of values.entries()) {
          const low = str.toLowerCase();
          if (HEADER_WORDS.has(low)) {
            kwCol = col;
            isHeader = true;
          } else if (['category', 'kategori', 'niche', 'nis', 'group', 'grup'].includes(low)) {
            catCol = col;
            isHeader = true;
          }
        }
        if (isHeader) return;
      }

      const firstVal = values.get(kwCol) || Array.from(values.values())[0] || '';
      const cleanKw = normalizeKeywordText(firstVal);
      if (cleanKw.length < 2 || HEADER_WORDS.has(cleanKw.toLowerCase())) return;
      if (/^\d+$/.test(cleanKw)) return; // Skip bare row index numbers

      const catVal = catCol > 0 ? values.get(catCol) || null : null;
      rows.push({
        keyword: cleanKw,
        category: catVal ? catVal.slice(0, 80) : null,
      });
    });
  }

  return rows;
}

export async function GET(request: NextRequest) {
  const gate = await requireAdminUser();
  if ('error' in gate && gate.error) return gate.error;
  const { admin } = gate;

  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const todayUtc = new Date().toISOString().slice(0, 10);

  const [kwRes, snapRes, trackedListingsRes, trackedShopsRes, runsRes] = await Promise.all([
    admin
      .from('etsy_keyword_watchlist')
      .select('*')
      .order('last_analyzed_date', { ascending: true, nullsFirst: true })
      .order('priority', { ascending: false })
      .limit(500),
    admin
      .from('etsy_keyword_daily_snapshots')
      .select('*')
      .order('snapshot_date', { ascending: false })
      .order('total_favorites', { ascending: false })
      .limit(120),
    admin
      .from('etsy_tracked_listings')
      .select('*')
      .eq('is_active', true)
      .order('last_delta_views', { ascending: false })
      .order('num_favorers', { ascending: false })
      .limit(120),
    admin
      .from('etsy_tracked_shops')
      .select('*')
      .eq('is_active', true)
      .order('transaction_sold_count', { ascending: false })
      .limit(100),
    admin
      .from('etsy_automation_runs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  if (kwRes.error && isMissingTableError(kwRes.error.code, kwRes.error.message)) {
    return NextResponse.json({
      tablesReady: false,
      keywords: [],
      snapshots: [],
      trackedListings: [],
      trackedShops: [],
      runs: [],
      stats: {
        totalKeywords: 0,
        activeKeywords: 0,
        pendingKeywordsToday: 0,
        trackedListingsCount: 0,
        trackedShopsCount: 0,
      },
    });
  }

  let keywords = kwRes.data || [];
  if (q) {
    keywords = keywords.filter(
      (k) =>
        String(k.keyword || '').toLowerCase().includes(q) ||
        String(k.category || '').toLowerCase().includes(q) ||
        String(k.source_batch || '').toLowerCase().includes(q)
    );
  }

  const allKw = kwRes.data || [];
  const activeKeywords = allKw.filter((k) => k.status === 'active');
  const pendingKeywordsToday = activeKeywords.filter(
    (k) => !k.last_analyzed_date || String(k.last_analyzed_date) < todayUtc
  ).length;

  const [tlCountRes, tsCountRes] = await Promise.all([
    admin
      .from('etsy_tracked_listings')
      .select('listing_id', { count: 'exact', head: true })
      .eq('is_active', true),
    admin
      .from('etsy_tracked_shops')
      .select('shop_id', { count: 'exact', head: true })
      .eq('is_active', true),
  ]);

  return NextResponse.json({
    tablesReady: true,
    keywords,
    snapshots: snapRes.data || [],
    trackedListings: trackedListingsRes.data || [],
    trackedShops: trackedShopsRes.data || [],
    runs: runsRes.data || [],
    stats: {
      totalKeywords: allKw.length,
      activeKeywords: activeKeywords.length,
      pendingKeywordsToday,
      trackedListingsCount: tlCountRes.count || 0,
      trackedShopsCount: tsCountRes.count || 0,
    },
  });
}

export async function POST(request: NextRequest) {
  const gate = await requireAdminUser();
  if ('error' in gate && gate.error) return gate.error;
  const { admin, user } = gate;

  const contentType = (request.headers.get('content-type') || '').toLowerCase();

  let parsedRows: ParsedKeywordRow[] = [];
  let sourceBatch = 'manual';
  let defaultCategory: string | null = null;
  let minViews = 20;
  let minFavorers = 2;
  let minShopSales = 5;
  let maxResults = 100;
  let priority = 10;

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Dosya seçilmedi.' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'Dosya boyutu 5 MB sınırını aşıyor.' }, { status: 413 });
    }

    const name = file.name || 'upload.xlsx';
    const ext = name.split('.').pop()?.toLowerCase() || '';
    sourceBatch = name.slice(0, 120);
    defaultCategory = String(formData.get('category') || '').trim().slice(0, 80) || null;
    minViews = Math.max(0, Math.min(100_000, Number(formData.get('min_views') ?? 20) || 0));
    minFavorers = Math.max(0, Math.min(50_000, Number(formData.get('min_favorers') ?? 2) || 0));
    minShopSales = Math.max(0, Math.min(100_000, Number(formData.get('min_shop_sales') ?? 5) || 0));
    maxResults = Math.max(10, Math.min(100, Number(formData.get('max_results') ?? 100) || 100));
    priority = Math.max(1, Math.min(100, Number(formData.get('priority') ?? 10) || 10));

    if (ext === 'xlsx') {
      const ab = await file.arrayBuffer();
      try {
        parsedRows = await parseExcelBuffer(ab);
      } catch {
        return NextResponse.json(
          { error: 'Excel (.xlsx) dosyası okunamadı. Geçerli bir .xlsx veya .csv dosyası yükleyin.' },
          { status: 400 }
        );
      }
    } else if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
      const text = await file.text();
      parsedRows = parseDelimitedText(text);
    } else if (ext === 'xls') {
      return NextResponse.json(
        { error: 'Eski .xls formatı desteklenmiyor. Excel\'de "Farklı Kaydet → .xlsx veya .csv" olarak kaydedip yükleyin.' },
        { status: 400 }
      );
    } else {
      return NextResponse.json(
        { error: 'Desteklenen dosya formatları: .xlsx, .csv, .tsv, .txt' },
        { status: 400 }
      );
    }
  } else {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    sourceBatch = String(body.source_batch || 'manual').trim().slice(0, 120) || 'manual';
    defaultCategory = String(body.category || '').trim().slice(0, 80) || null;
    minViews = Math.max(0, Math.min(100_000, Number(body.min_views ?? 20) || 0));
    minFavorers = Math.max(0, Math.min(50_000, Number(body.min_favorers ?? 2) || 0));
    minShopSales = Math.max(0, Math.min(100_000, Number(body.min_shop_sales ?? 5) || 0));
    maxResults = Math.max(10, Math.min(100, Number(body.max_results ?? 100) || 100));
    priority = Math.max(1, Math.min(100, Number(body.priority ?? 10) || 10));

    if (Array.isArray(body.keywords)) {
      parsedRows = body.keywords
        .map((k) => normalizeKeywordText(String(k || '')))
        .filter((k) => k.length >= 2)
        .map((keyword) => ({ keyword, category: defaultCategory }));
    } else if (typeof body.keywords === 'string') {
      parsedRows = parseDelimitedText(body.keywords);
    }
  }

  // Deduplicate by normalized_keyword (cap at 2000 per upload)
  const dedup = new Map<string, ParsedKeywordRow>();
  for (const r of parsedRows) {
    const clean = normalizeKeywordText(r.keyword);
    if (clean.length < 2) continue;
    const norm = clean.toLowerCase();
    if (!dedup.has(norm)) {
      dedup.set(norm, {
        keyword: clean,
        category: r.category || defaultCategory,
      });
    }
    if (dedup.size >= 2000) break;
  }

  if (dedup.size === 0) {
    return NextResponse.json(
      { error: 'İçe aktarılacak geçerli anahtar kelime bulunamadı.' },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const payload = Array.from(dedup.entries()).map(([normalized_keyword, item]) => ({
    keyword: item.keyword,
    normalized_keyword,
    category: item.category,
    source_batch: sourceBatch,
    status: 'active' as const,
    priority,
    min_views: minViews,
    min_favorers: minFavorers,
    min_shop_sales: minShopSales,
    max_results: maxResults,
    created_by: user.id,
    updated_at: nowIso,
  }));

  let insertedCount = 0;
  for (let i = 0; i < payload.length; i += 250) {
    const chunk = payload.slice(i, i + 250);
    const { data, error } = await admin
      .from('etsy_keyword_watchlist')
      .upsert(chunk, { onConflict: 'normalized_keyword' })
      .select('id');

    if (error) {
      if (isMissingTableError(error.code, error.message)) {
        return NextResponse.json(
          { error: 'Veritabanı tablosu eksik: 0021_keyword_watchlist_and_daily_intel.sql çalıştırın.' },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    insertedCount += (data || []).length;
  }

  return NextResponse.json({
    ok: true,
    imported: insertedCount,
    totalParsed: parsedRows.length,
    sourceBatch,
  });
}

export async function PATCH(request: NextRequest) {
  const gate = await requireAdminUser();
  if ('error' in gate && gate.error) return gate.error;
  const { admin, user } = gate;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (body.action === 'run_now') {
    const maxKeywords = Math.min(20, Math.max(1, Number(body.max_keywords ?? 8) || 8));
    const maxShops = Math.min(20, Math.max(0, Number(body.max_shops ?? 8) || 8));
    const force = Boolean(body.force);

    const runResult = await runAutomatedIntelBatch({
      triggerType: 'manual',
      maxKeywords,
      maxShops,
      maxListingBatches: 5,
      timeBudgetMs: 46_000,
      force,
      actorUserId: user.id,
    });

    return NextResponse.json(runResult);
  }

  const id = String(body.id || '').trim();
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid watchlist ID' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (body.status === 'active' || body.status === 'paused') {
    updates.status = body.status;
  }
  if (typeof body.min_views === 'number') {
    updates.min_views = Math.max(0, Math.min(100_000, Math.round(body.min_views)));
  }
  if (typeof body.min_favorers === 'number') {
    updates.min_favorers = Math.max(0, Math.min(50_000, Math.round(body.min_favorers)));
  }
  if (typeof body.min_shop_sales === 'number') {
    updates.min_shop_sales = Math.max(0, Math.min(100_000, Math.round(body.min_shop_sales)));
  }
  if (typeof body.priority === 'number') {
    updates.priority = Math.max(1, Math.min(100, Math.round(body.priority)));
  }

  const { data, error } = await admin
    .from('etsy_keyword_watchlist')
    .update(updates)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Güncellenemedi.' }, { status: 400 });
  }

  return NextResponse.json({ ok: true, keyword: data });
}

export async function DELETE(request: NextRequest) {
  const gate = await requireAdminUser();
  if ('error' in gate && gate.error) return gate.error;
  const { admin } = gate;

  const url = new URL(request.url);
  const id = url.searchParams.get('id')?.trim() || '';
  const clearAllPaused = url.searchParams.get('clear_paused') === '1';

  if (clearAllPaused) {
    const { error } = await admin
      .from('etsy_keyword_watchlist')
      .delete()
      .eq('status', 'paused');
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }

  const { error } = await admin
    .from('etsy_keyword_watchlist')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

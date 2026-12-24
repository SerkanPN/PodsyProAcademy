import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const url = new URL(request.url);
  const sub = url.searchParams.get('sub') || 'orders';
  const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
  const shopIdRaw = (url.searchParams.get('shop_id') || '').trim();
  const shopId = /^\d{1,20}$/.test(shopIdRaw) ? Number(shopIdRaw) : null;

  // Fetch connected shops map for display
  const { data: conns } = await admin
    .from('etsy_connections')
    .select('id, etsy_shop_id, shop_name, user_id, last_synced_at, etsy_connection_status');
  const shopsByConn: Record<string, { shop_name: string; etsy_shop_id: number }> = {};
  for (const c of conns || []) {
    shopsByConn[String(c.id)] = {
      shop_name: String(c.shop_name || ''),
      etsy_shop_id: Number(c.etsy_shop_id || 0),
    };
  }

  if (sub === 'reviews') {
    let query = admin
      .from('etsy_shop_reviews')
      .select('*')
      .order('review_created_at', { ascending: false })
      .limit(100);
    if (shopId) query = query.eq('etsy_shop_id', shopId);
    if (q) query = query.ilike('review_text', `%${q}%`);
    const { data, error } = await query;
    if (error && isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ready: false, items: [], shops: conns || [] });
    }
    return NextResponse.json({
      ready: true,
      items: (data || []).map((r) => ({
        ...r,
        shop_name: shopsByConn[String(r.etsy_connection_id)]?.shop_name || null,
      })),
      shops: conns || [],
    });
  }

  if (sub === 'ledger') {
    let query = admin
      .from('etsy_shop_ledger_entries')
      .select('*')
      .order('entry_created_at', { ascending: false })
      .limit(100);
    if (shopId) query = query.eq('etsy_shop_id', shopId);
    if (q) query = query.ilike('description', `%${q}%`);
    const { data, error } = await query;
    if (error && isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ready: false, items: [], shops: conns || [] });
    }
    return NextResponse.json({
      ready: true,
      items: (data || []).map((r) => ({
        ...r,
        shop_name: shopsByConn[String(r.etsy_connection_id)]?.shop_name || null,
      })),
      shops: conns || [],
    });
  }

  if (sub === 'transactions') {
    let query = admin
      .from('etsy_shop_transactions')
      .select('*')
      .order('tx_created_at', { ascending: false })
      .limit(100);
    if (shopId) query = query.eq('etsy_shop_id', shopId);
    if (q) query = query.ilike('title', `%${q}%`);
    const { data, error } = await query;
    if (error && isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ready: false, items: [], shops: conns || [] });
    }
    return NextResponse.json({
      ready: true,
      items: (data || []).map((r) => ({
        ...r,
        shop_name: shopsByConn[String(r.etsy_connection_id)]?.shop_name || null,
      })),
      shops: conns || [],
    });
  }

  if (sub === 'payments') {
    let query = admin
      .from('etsy_shop_payments')
      .select('*')
      .order('payment_created_at', { ascending: false })
      .limit(100);
    if (shopId) query = query.eq('etsy_shop_id', shopId);
    const { data, error } = await query;
    if (error && isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ready: false, items: [], shops: conns || [] });
    }
    return NextResponse.json({
      ready: true,
      items: (data || []).map((r) => ({
        ...r,
        shop_name: shopsByConn[String(r.etsy_connection_id)]?.shop_name || null,
      })),
      shops: conns || [],
    });
  }

  // Default: full orders / receipts with buyer name, email, address, variations, notes, refunds, shipments & raw JSON
  let query = admin
    .from('etsy_receipts')
    .select('*')
    .order('receipt_created_at', { ascending: false })
    .limit(100);
  if (shopId) query = query.eq('etsy_shop_id', shopId);
  if (q) {
    // Parameterized OR filter using safe sanitized text
    const safeQ = q.replace(/[%,()]/g, '');
    if (safeQ) {
      query = query.or(
        `buyer_name.ilike.%${safeQ}%,buyer_email.ilike.%${safeQ}%,city.ilike.%${safeQ}%,buyer_country_iso.ilike.%${safeQ}%`
      );
    }
  }

  const { data, error } = await query;
  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ready: false, items: [], shops: conns || [] });
    }
    return NextResponse.json({ error: 'Sipariş verileri okunamadı.' }, { status: 500 });
  }

  return NextResponse.json({
    ready: true,
    items: (data || []).map((r) => ({
      ...r,
      shop_name: shopsByConn[String(r.etsy_connection_id)]?.shop_name || null,
    })),
    shops: conns || [],
  });
}

import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasRoleAccess } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import type { GeoPricing } from '@/lib/geo';
import { loadEtsySuiteWorkspace, type EtsySuiteWorkspaceData } from '@/lib/etsy/server';
import { loadAssistantProgress } from '@/lib/assistant/progress.server';
import type { AssistantProgressState } from '@/lib/assistant/progress';
import { loadLeaderboard, type LeaderboardSummary } from '@/lib/leaderboard/server';
import { hasNativeTool } from '@/lib/tools/registry';
import { getToolCategory, TOOL_CATEGORY_LABELS } from '@/lib/tools/categories';
import { loadToolsRegistry } from '@/lib/tools/registry.server';
import { buildAccountCopy } from '@/lib/workspace/account-copy.server';
import type { AccountCopy } from '@/components/AccountDashboardClient';
import type { ToolCardItem, ToolsHubCopy } from '@/components/tools/ToolsHubClient';
import type { PartnerInvitedRow } from '@/components/PartnersDashboardClient';
import {
  pickI18n,
  type AffiliateLink,
  type AppLocale,
  type CertificateRecord,
  type Course,
  type LeaderboardEntry,
  type Lesson,
  type PaymentRequest,
  type Profile,
  type TemplateItem,
  type UserRole,
  type UserStore,
} from '@/lib/types';

export interface UnifiedCommunityPost {
  id: string;
  author_id: string;
  author_name: string;
  author_role: string;
  category: 'general' | 'activation' | 'qa' | 'wins';
  title: string;
  body: string;
  is_pinned: boolean;
  comment_count: number;
  created_at: string;
}

export interface UnifiedWorkspaceData {
  etsyWorkspace: EtsySuiteWorkspaceData;
  geoPricing: GeoPricing;
  account: {
    profile: Profile;
    initialStores: UserStore[];
    storesTableReady: boolean;
    requests: PaymentRequest[];
    refLink: string;
    certificateData: {
      initialCertificate: CertificateRecord | null;
      completedLessons: number;
      totalLessons: number;
      verifyBaseUrl: string;
      canSelfIssue: boolean;
      certificatesReady: boolean;
    };
    workspaceLinks: {
      academy: string;
      tools: string;
      community: string;
      templates: string;
      partners: string;
    };
    assistantData: {
      initialProgress: AssistantProgressState;
      assistantHref: string;
    };
    copy: AccountCopy;
  };
  toolsData: {
    tools: ToolCardItem[];
    copy: ToolsHubCopy;
  };
  coursesData: {
    courses: Course[];
    lessons: Omit<Lesson, 'video_path'>[];
    lessonHasVideoIds: Record<string, boolean>;
    completedLessonIds: string[];
  };
  templates: TemplateItem[];
  leaderboard: {
    entries: LeaderboardEntry[];
    summary: LeaderboardSummary;
  };
  communityPosts: UnifiedCommunityPost[];
  partnersData: {
    refUrl: string;
    referralCode: string;
    payoutConfigured: boolean;
    payoutMethodLabel: string;
    accountPayoutUrl: string;
    commissionRatePercent: number;
    invited: PartnerInvitedRow[];
    totalsByCurrency: Record<string, { pending: number; approved: number; paid: number }>;
    links: AffiliateLink[];
  };
}

const TOOLS_HUB_COPY: Record<string, ToolsHubCopy> = {
  en: {
    empty: 'No tools are available for your account yet.',
    openInternal: 'Launch Studio',
    openExternal: 'Open Tool',
    upgrade: 'Upgrade to Unlock',
    locked: 'Locked',
    nativeBadge: 'Built-in Studio',
    embeddedBadge: 'App Workspace',
    inactiveBadge: 'Inactive',
    searchPlaceholder: 'Search tools by title or description...',
    clearSearch: 'Clear search',
    favoritesOnly: 'Favorites',
    noMatches: 'No tools match your search.',
    noFavorites: 'You have not favorited any tools yet.',
    resetFilters: 'Show all tools',
    addFavorite: 'Add to favorites',
    removeFavorite: 'Remove from favorites',
    showingCount: 'Showing {shown} of {total}',
  },
  tr: {
    empty: 'Hesabınız için henüz aktif araç bulunmuyor.',
    openInternal: 'Stüdyoyu Aç',
    openExternal: 'Aracı Aç',
    upgrade: 'Erişim İçin Yükselt',
    locked: 'Kilitli',
    nativeBadge: 'Dahili Stüdyo',
    embeddedBadge: 'Uygulama Alanı',
    inactiveBadge: 'Pasif',
    searchPlaceholder: 'Araç adı veya açıklamasına göre ara...',
    clearSearch: 'Aramayı temizle',
    favoritesOnly: 'Favoriler',
    noMatches: 'Aramanızla eşleşen araç bulunamadı.',
    noFavorites: 'Henüz favori araç eklemediniz.',
    resetFilters: 'Tüm araçları göster',
    addFavorite: 'Favorilere ekle',
    removeFavorite: 'Favorilerden çıkar',
    showingCount: '{total} araçtan {shown} gösteriliyor',
  },
  id: {
    empty: 'Belum ada alat yang tersedia untuk akun Anda.',
    openInternal: 'Buka Studio',
    openExternal: 'Buka Alat',
    upgrade: 'Upgrade untuk Membuka',
    locked: 'Terkunci',
    nativeBadge: 'Studio Bawaan',
    embeddedBadge: 'Workspace',
    inactiveBadge: 'Nonaktif',
    searchPlaceholder: 'Cari alat berdasarkan judul atau deskripsi...',
    clearSearch: 'Hapus pencarian',
    favoritesOnly: 'Favorit',
    noMatches: 'Tidak ada alat yang cocok.',
    noFavorites: 'Belum ada alat favorit.',
    resetFilters: 'Tampilkan semua alat',
    addFavorite: 'Tambahkan ke favorit',
    removeFavorite: 'Hapus dari favorit',
    showingCount: 'Menampilkan {shown} dari {total}',
  },
};

const PAYOUT_LABELS: Record<string, string> = {
  usdt_trc20: 'USDT (TRC20)',
  usdt_bep20: 'USDT (BEP20)',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank: 'Bank Transfer',
  payoneer: 'Payoneer',
  other: 'Other',
};

function maskDisplayName(fullName: string | null | undefined, email: string | null | undefined): string {
  const clean = (fullName || '').trim();
  if (clean) {
    const parts = clean.split(/\s+/);
    if (parts.length > 1) {
      return `${parts[0]} ${parts[parts.length - 1][0]?.toUpperCase() || ''}.`;
    }
    return parts[0];
  }
  const local = (email || 'student').split('@')[0] || 'student';
  return `${local.slice(0, 3)}***`;
}

export async function loadUnifiedWorkspaceData(
  profile: Profile,
  locale: string
): Promise<UnifiedWorkspaceData> {
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const supabase = await createClient();
  const admin = createAdminClient();
  const t = await getTranslations('account');

  const [
    etsyWorkspace,
    geoPricing,
    requestsRes,
    storesRes,
    certRes,
    assistantProgress,
    rawTools,
    coursesRes,
    lessonsRes,
    lessonVideoCheckRes,
    lessonProgressRes,
    templatesRes,
    leaderboardRes,
    communityRes,
    affiliateLinksRes,
    referralEventsRes,
    invitedProfilesRes,
    affiliateSettingsRes,
  ] = await Promise.all([
    loadEtsySuiteWorkspace(profile.id),
    getVisitorGeoPricing(locale),
    supabase
      .from('payment_requests')
      .select('*, plans(slug, grants_role, name_i18n)')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('user_stores')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false }),
    admin
      .from('certificates')
      .select('*')
      .eq('user_id', profile.id)
      .order('issued_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    loadAssistantProgress(profile.id, profile.created_at),
    loadToolsRegistry({ includeInactive: profile.role === 'admin' }),
    supabase.from('courses').select('*').eq('is_published', true).order('sort_order', { ascending: true }),
    supabase
      .from('lessons')
      .select(
        'id, course_id, lesson_number, slug, title_i18n, summary_i18n, duration_seconds, resource_pdf_path, is_free_preview, is_published, sort_order, created_at, updated_at'
      )
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    // Compute strict boolean availability without ever passing video_path to the client
    admin.from('lessons').select('id, video_path').eq('is_published', true),
    supabase.from('lesson_progress').select('lesson_id, is_completed').eq('user_id', profile.id),
    supabase
      .from('templates_catalog')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    loadLeaderboard({ viewerUserId: profile.id }),
    supabase.rpc('get_community_posts_with_authors', { p_category: null }),
    admin.from('affiliate_links').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
    admin
      .from('referral_events')
      .select('*')
      .eq('referrer_id', profile.id)
      .order('created_at', { ascending: false }),
    admin
      .from('profiles')
      .select('id, full_name, email, role, account_status, created_at')
      .eq('referred_by', profile.id)
      .order('created_at', { ascending: false }),
    admin.from('site_settings').select('value').eq('key', 'affiliate_settings').maybeSingle(),
  ]);

  const missingStoresTable =
    storesRes.error?.code === '42P01' || storesRes.error?.code === 'PGRST205';
  const missingCertTable =
    certRes.error?.code === '42P01' || certRes.error?.code === 'PGRST205';
  const initialStores = (missingStoresTable ? [] : storesRes.data || []) as UserStore[];
  const initialCert = (missingCertTable ? null : certRes.data || null) as CertificateRecord | null;
  const refLink = getSubdomainUrl('root', `/register?ref=${profile.referral_code}`);

  const lessons = (lessonsRes.data || []) as Omit<Lesson, 'video_path'>[];
  const lessonHasVideoIds: Record<string, boolean> = {};
  for (const row of lessonVideoCheckRes.data || []) {
    lessonHasVideoIds[row.id] = Boolean(row.video_path && String(row.video_path).trim().length > 0);
  }
  const completedLessonIds = (lessonProgressRes.data || [])
    .filter((r) => r.is_completed)
    .map((r) => r.lesson_id);

  const upgradeHref = getSubdomainUrl('root', `${prefix}/pricing`);
  const toolItems: ToolCardItem[] = rawTools.map((tool) => {
    const allowed = hasRoleAccess(profile.role, tool.required_role as UserRole[]);
    const isNative = hasNativeTool(tool.slug);
    const openInWorkspace =
      isNative || tool.embed_mode === 'iframe' || tool.url.startsWith('/');
    const category = getToolCategory(tool.slug, tool.category);

    return {
      id: tool.id,
      slug: tool.slug,
      icon: tool.icon ?? null,
      category,
      categoryLabel:
        TOOL_CATEGORY_LABELS[category][locale as AppLocale] || TOOL_CATEGORY_LABELS[category].en,
      title: pickI18n(tool.name_i18n, locale, tool.slug),
      description: pickI18n(tool.description_i18n, locale),
      allowed,
      isNative,
      isEmbedded: tool.embed_mode === 'iframe',
      isActive: tool.is_active,
      openInWorkspace,
      href: openInWorkspace ? getSubdomainUrl('tools', `/${tool.slug}`) : tool.url,
      upgradeHref,
    };
  });

  // Partners summary aggregation
  const events = referralEventsRes.data || [];
  const defaultRate =
    Number(
      (affiliateSettingsRes.data?.value as { default_commission_percent?: number } | null)
        ?.default_commission_percent
    ) || 20;
  const commissionRatePercent =
    profile.affiliate_rate_percent !== null && profile.affiliate_rate_percent !== undefined
      ? Number(profile.affiliate_rate_percent)
      : defaultRate;

  const eventByUser = new Map<string, (typeof events)[number]>();
  const totalsByCurrency: Record<string, { pending: number; approved: number; paid: number }> = {};

  for (const ev of events) {
    if (!eventByUser.has(ev.referred_user_id)) {
      eventByUser.set(ev.referred_user_id, ev);
    }
    const cur = (ev.currency as string) || 'USD';
    if (!totalsByCurrency[cur]) {
      totalsByCurrency[cur] = { pending: 0, approved: 0, paid: 0 };
    }
    const amt = Number(ev.commission_amount) || 0;
    if (ev.status === 'pending') totalsByCurrency[cur].pending += amt;
    else if (ev.status === 'approved') totalsByCurrency[cur].approved += amt;
    else if (ev.status === 'paid') totalsByCurrency[cur].paid += amt;
  }

  const invitedRows: PartnerInvitedRow[] = (invitedProfilesRes.data || []).map((u) => {
    const ev = eventByUser.get(u.id);
    const paymentState: PartnerInvitedRow['paymentState'] =
      u.role !== 'free' && u.account_status !== 'suspended'
        ? 'approved'
        : u.account_status === 'pending_payment'
          ? 'pending'
          : 'unpaid';

    return {
      id: u.id,
      displayName: maskDisplayName(u.full_name, u.email),
      joinedAt: u.created_at,
      paymentState,
      commissionAmount: ev ? Number(ev.commission_amount) || 0 : null,
      currency: (ev?.currency as string) || 'USD',
      commissionStatus: ev
        ? (ev.status as PartnerInvitedRow['commissionStatus'])
        : 'none',
    };
  });

  const payoutConfigured = Boolean(profile.payout_method && profile.payout_address);
  const payoutMethodLabel = profile.payout_method
    ? PAYOUT_LABELS[profile.payout_method] || profile.payout_method
    : '';

  return {
    etsyWorkspace,
    geoPricing,
    account: {
      profile,
      initialStores,
      storesTableReady: !missingStoresTable,
      requests: (requestsRes.data || []) as PaymentRequest[],
      refLink,
      certificateData: {
        initialCertificate: initialCert,
        completedLessons: completedLessonIds.length,
        totalLessons: lessons.length,
        verifyBaseUrl: getSubdomainUrl('root', ''),
        canSelfIssue: profile.role === 'admin',
        certificatesReady: !missingCertTable,
      },
      workspaceLinks: {
        academy: getSubdomainUrl('academy'),
        tools: getSubdomainUrl('tools'),
        community: getSubdomainUrl('community'),
        templates: getSubdomainUrl('templates'),
        partners: getSubdomainUrl('partners'),
      },
      assistantData: {
        initialProgress: assistantProgress,
        assistantHref: getSubdomainUrl('root', `${prefix}/assistant`),
      },
      copy: buildAccountCopy(t, locale, geoPricing),
    },
    toolsData: {
      tools: toolItems,
      copy: TOOLS_HUB_COPY[locale] || TOOLS_HUB_COPY.en,
    },
    coursesData: {
      courses: (coursesRes.data || []) as Course[],
      lessons,
      lessonHasVideoIds,
      completedLessonIds,
    },
    templates: (templatesRes.data || []) as TemplateItem[],
    leaderboard: leaderboardRes,
    communityPosts: (communityRes.data || []) as UnifiedCommunityPost[],
    partnersData: {
      refUrl: refLink,
      referralCode: profile.referral_code,
      payoutConfigured,
      payoutMethodLabel,
      accountPayoutUrl: getSubdomainUrl('root', `${prefix}/account?view=profile`),
      commissionRatePercent,
      invited: invitedRows,
      totalsByCurrency,
      links: (affiliateLinksRes.data || []) as AffiliateLink[],
    },
  };
}

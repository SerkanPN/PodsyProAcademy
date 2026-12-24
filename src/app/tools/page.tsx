import { AppHeader } from '@/components/AppHeader';
import {
  ToolsHubClient,
  type ToolCardItem,
  type ToolsHubCopy,
} from '@/components/tools/ToolsHubClient';
import { hasRoleAccess, requireAuth } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import { resolveAppLocale } from '@/lib/i18n/server-locale';
import { hasNativeTool } from '@/lib/tools/registry';
import { getToolCategory, TOOL_CATEGORY_LABELS } from '@/lib/tools/categories';
import { loadToolsRegistry } from '@/lib/tools/registry.server';
import { pickI18n, type UserRole } from '@/lib/types';

export const dynamic = 'force-dynamic';

const HUB_COPY: Record<string, ToolsHubCopy & { title: string; subtitle: string }> = {
  en: {
    title: 'PodsyPro Tools Hub',
    subtitle:
      'Unified launcher for Podsy Pro creation studios and connected GitHub automation tools.',
    empty: 'No tools are available for your account yet. Please check back soon.',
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
    noFavorites: 'You have not favorited any tools yet. Click the star on any tool card to pin it here.',
    resetFilters: 'Show all tools',
    addFavorite: 'Add to favorites',
    removeFavorite: 'Remove from favorites',
    showingCount: 'Showing {shown} of {total}',
  },
  tr: {
    title: 'PodsyPro Araçlar Merkezi',
    subtitle:
      'Podsy Pro dahili ürün oluşturucu stüdyoları ve bağlı GitHub otomasyon araçlarınız.',
    empty: 'Hesabınız için henüz aktif araç bulunmuyor.',
    openInternal: 'Aracı Başlat',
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
    noFavorites: 'Henüz favori araç eklemediniz. Hızlı erişim için kartlardaki yıldıza tıklayın.',
    resetFilters: 'Tüm araçları göster',
    addFavorite: 'Favorilere ekle',
    removeFavorite: 'Favorilerden çıkar',
    showingCount: '{total} araçtan {shown} gösteriliyor',
  },
  id: {
    title: 'PodsyPro Tools Hub',
    subtitle:
      'Pusat peluncur studio pembuat produk Podsy Pro dan alat otomatisasi GitHub terhubung.',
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
    noMatches: 'Tidak ada alat yang cocok dengan pencarian Anda.',
    noFavorites: 'Anda belum menambahkan alat favorit. Klik bintang pada kartu alat untuk menyimpannya.',
    resetFilters: 'Tampilkan semua alat',
    addFavorite: 'Tambahkan ke favorit',
    removeFavorite: 'Hapus dari favorit',
    showingCount: 'Menampilkan {shown} dari {total}',
  },
};

export default async function ToolsHubPage() {
  const { profile } = await requireAuth(getSubdomainUrl('tools', '/'));
  const locale = await resolveAppLocale(profile.preferred_locale);
  const copy = HUB_COPY[locale] || HUB_COPY.en;

  const tools = await loadToolsRegistry({
    includeInactive: profile.role === 'admin',
  });

  const upgradeHref = getSubdomainUrl('root', '/pricing');
  const toolItems: ToolCardItem[] = tools.map((tool) => {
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
      categoryLabel: TOOL_CATEGORY_LABELS[category][locale],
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="tools" profile={profile} locale={locale} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {copy.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {copy.subtitle}
          </p>
        </div>

        <ToolsHubClient tools={toolItems} copy={copy} locale={locale} />
      </main>
    </div>
  );
}

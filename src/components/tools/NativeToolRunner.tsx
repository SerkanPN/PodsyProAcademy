'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import { ToolLocaleProvider } from '@/lib/i18n/tool-i18n';
import type { AppLocale } from '@/lib/types';

const StudioLoader = ({ label = 'Loading PodsyPro Studio...' }: { label?: string }) => (
  <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 bg-[#0D0D0F] text-zinc-300">
    <Loader2 className="h-7 w-7 animate-spin text-[#F1641E]" />
    <p className="text-xs font-medium text-zinc-400">{label}</p>
  </div>
);

const PodsyDesignStudio = dynamic(
  () => import('@/components/tools/studio/PodsyDesignStudio'),
  { ssr: false, loading: () => <StudioLoader label="Loading PodsyPro Design Studio..." /> }
);

const EbookCreator = dynamic(
  () => import('@/components/tools/ebook-creator/EbookCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading E-Book Studio..." /> }
);

const PetPassportCreator = dynamic(
  () => import('@/components/tools/pet-passport/PetPassportCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Pet Passport Studio..." /> }
);

const UNIFIED_STUDIO_TITLES: Record<string, Record<AppLocale, string>> = {
  'movie-ticket': { en: 'Movie Ticket Creator', tr: 'Sinema Bileti Oluşturucu', id: 'Pembuat Tiket Bioskop' },
  'concert-ticket': { en: 'Concert Pass Creator', tr: 'Konser Bileti Oluşturucu', id: 'Pembuat Tiket Konser' },
  'flight-ticket': { en: 'Boarding Pass Creator', tr: 'Biniş Kartı Oluşturucu', id: 'Pembuat Boarding Pass' },
  'travel-tag': { en: 'Luggage Tag Creator', tr: 'Valiz Etiketi Oluşturucu', id: 'Pembuat Tag Bagasi' },
  'special-ticket': { en: 'Special Event Creator', tr: 'Özel Gün Bileti Oluşturucu', id: 'Pembuat Tiket Acara Spesial' },
  'album-poster': { en: 'Album Poster Studio', tr: 'Albüm Poster Stüdyosu', id: 'Studio Poster Album' },
  'spotify-poster': { en: 'Spotify Poster Studio', tr: 'Spotify Poster Stüdyosu', id: 'Studio Poster Spotify' },
  'vinyl-poster': { en: 'Vinyl Record Studio', tr: 'Plak Poster Stüdyosu', id: 'Studio Poster Vinyl' },
  'soundwave-poster': { en: 'Soundwave Studio', tr: 'Ses Dalgası Stüdyosu', id: 'Studio Soundwave' },
  'met-poster': { en: 'MET Museum Studio', tr: 'MET Müzesi Stüdyosu', id: 'Studio Museum MET' },
  'receipt-poster': { en: 'Receipt Poster Studio', tr: 'Fiş Poster Stüdyosu', id: 'Studio Poster Struk' },
  'typography-poster': { en: 'Typography Studio', tr: 'Tipografi Stüdyosu', id: 'Studio Tipografi' },
  'coordinates-poster': { en: 'Coordinates Studio', tr: 'Koordinat Poster Stüdyosu', id: 'Studio Koordinat' },
  'starmap-poster': { en: 'Star Map Studio', tr: 'Yıldız Haritası Stüdyosu', id: 'Studio Peta Bintang' },
  'cassette-poster': { en: 'Cassette Tape Studio', tr: 'Kaset Poster Stüdyosu', id: 'Studio Kaset' },
  'typewriter-poster': { en: 'Typewriter Studio', tr: 'Daktilo Poster Stüdyosu', id: 'Studio Mesin Tik' },
  'polaroid-poster': { en: 'Polaroid Gallery Studio', tr: 'Polaroid Galeri Stüdyosu', id: 'Studio Galeri Polaroid' },
  'patent-poster': { en: 'Patent Blueprint Studio', tr: 'Patent Çizim Stüdyosu', id: 'Studio Paten' },
  'pantone-poster': { en: 'Pantone Palette Studio', tr: 'Pantone Renk Stüdyosu', id: 'Studio Palet Pantone' },
  'newspaper-poster': { en: 'Retro Newspaper Studio', tr: 'Nostaljik Gazete Stüdyosu', id: 'Studio Koran Retro' },
  'heart-poster': { en: 'Heart Word Cloud Studio', tr: 'Kalp Kelime Bulutu Stüdyosu', id: 'Studio Awan Kata Hati' },
  'airbnb-poster': { en: 'Airbnb Welcome Sign Studio', tr: 'Airbnb Karşılama Tabelası', id: 'Studio Tanda Airbnb' },
  'toddler-poster': { en: 'Toddler Milestone Studio', tr: 'Çocuk Gelişim Posteri', id: 'Studio Milestone Anak' },
  'minimalist-calendar': { en: 'Minimalist Calendar Studio', tr: 'Minimalist Takvim Stüdyosu', id: 'Studio Kalender Minimalis' },
  'calendar-creator': { en: '2027 Calendar Studio', tr: '2027 Takvim Stüdyosu', id: 'Studio Kalender 2027' },
  'aesthetic-calendar': { en: 'Aesthetic Calendar Studio', tr: 'Estetik Takvim Stüdyosu', id: 'Studio Kalender Estetik' },
  'top-100-movies': { en: 'Top 100 Movies Studio', tr: 'En İyi 100 Film Stüdyosu', id: 'Studio 100 Film Terbaik' },
  'movie-barcode': { en: 'Movie Barcode Studio', tr: 'Film Barkodu Stüdyosu', id: 'Studio Barcode Film' },
  'movie-mosaic': { en: 'Movie Frame Mosaic Studio', tr: 'Film Kare Mozaik Stüdyosu', id: 'Studio Mosaik Frame Film' },
};

interface NativeToolRunnerProps {
  slug: string;
  locale?: AppLocale;
}

export function NativeToolRunner({ slug, locale = 'en' }: NativeToolRunnerProps) {
  const key = slug.trim().toLowerCase();

  let toolElement: React.ReactNode = null;

  if (key === 'ebook-creator') {
    toolElement = <EbookCreator />;
  } else if (key === 'pet-passport') {
    toolElement = <PetPassportCreator />;
  } else if (UNIFIED_STUDIO_TITLES[key]) {
    const title = UNIFIED_STUDIO_TITLES[key][locale] || UNIFIED_STUDIO_TITLES[key].en;
    toolElement = <PodsyDesignStudio key={key} slug={key} locale={locale} displayName={title} />;
  }

  if (!toolElement) return null;

  return <ToolLocaleProvider locale={locale}>{toolElement}</ToolLocaleProvider>;
}


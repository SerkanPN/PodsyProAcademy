'use client';
import '@/lib/tools/fabric-compat';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import { ToolLocaleProvider } from '@/lib/i18n/tool-i18n';
import type { AppLocale } from '@/lib/types';

import type { TemplateGroup } from '@/lib/tools/movie-ticket/types';

const StudioLoader = ({ label = 'Loading PodsyPro Studio...' }: { label?: string }) => (
  <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 bg-[#0D0D0F] text-zinc-300">
    <Loader2 className="h-7 w-7 animate-spin text-[#F1641E]" />
    <p className="text-xs font-medium text-zinc-400">{label}</p>
  </div>
);

const MovieTicketApp = dynamic(
  () => import('@/components/tools/movie-ticket/MovieTicketApp'),
  { ssr: false, loading: () => <StudioLoader /> }
);

const AlbumPosterCreator = dynamic(
  () => import('@/components/tools/posterwallart/AlbumPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Album Poster Studio..." /> }
);

const SpotifyPosterCreator = dynamic(
  () => import('@/components/tools/posterwallart/SpotifyPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Spotify Poster Studio..." /> }
);

const VinylPosterCreator = dynamic(
  () => import('@/components/tools/posterwallart/VinylPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Vinyl Poster Studio..." /> }
);

const SoundwavePosterCreator = dynamic(
  () => import('@/components/tools/posterwallart/SoundwavePosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Soundwave Studio..." /> }
);

const MetPosterCreator = dynamic(
  () => import('@/components/tools/posterwallart/MetPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading MET Museum Studio..." /> }
);

const ReceiptPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/ReceiptPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Receipt Poster Studio..." /> }
);

const TypographyPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/TypographyPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Typography Studio..." /> }
);

const CoordinatesPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/CoordinatesPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Coordinates Studio..." /> }
);

const StarMapPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/StarMapPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Star Map Studio..." /> }
);

const CassettePosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/CassettePosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Cassette Studio..." /> }
);

const TypewriterPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/TypewriterPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Typewriter Studio..." /> }
);

const PolaroidPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/PolaroidPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Polaroid Studio..." /> }
);

const PatentPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/PatentPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Patent Blueprint Studio..." /> }
);

const PantonePosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/PantonePosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Pantone Studio..." /> }
);

const NewspaperPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/NewspaperPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Newspaper Studio..." /> }
);

const HeartPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/HeartPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Heart Word Cloud Studio..." /> }
);

const AirbnbPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/AirbnbPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Airbnb Sign Studio..." /> }
);

const ToddlerPosterCreator = dynamic(
  () => import('@/components/tools/musicpostershop/ToddlerPosterCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Toddler Milestone Studio..." /> }
);

const CalendarCreator = dynamic(
  () => import('@/components/tools/calendar/CalendarCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading 2027 Calendar Studio..." /> }
);

const TopMoviesCreator = dynamic(
  () => import('@/components/tools/top-100-movies/TopMoviesCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Top 100 Movies Studio..." /> }
);

const EbookCreator = dynamic(
  () => import('@/components/tools/ebook-creator/EbookCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading E-Book Studio..." /> }
);

const PetPassportCreator = dynamic(
  () => import('@/components/tools/pet-passport/PetPassportCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Pet Passport Studio..." /> }
);

const AestheticCalendarCreator = dynamic(
  () => import('@/components/tools/aesthetic-calendar/AestheticCalendarCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Aesthetic Calendar Studio..." /> }
);

const MovieBarcodeCreator = dynamic(
  () => import('@/components/tools/movie-barcode/MovieBarcodeCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Movie Barcode Studio..." /> }
);

const MovieMosaicCreator = dynamic(
  () => import('@/components/tools/movie-mosaic/MovieMosaicCreator'),
  { ssr: false, loading: () => <StudioLoader label="Loading Movie Frame Mosaic Studio..." /> }
);

const TICKET_TOOL_CONFIG: Record<
  string,
  { group: TemplateGroup; title: Record<AppLocale, string> }
> = {
  'movie-ticket': {
    group: 'movie',
    title: {
      en: 'Movie Ticket Creator',
      tr: 'Sinema Bileti Oluşturucu',
      id: 'Pembuat Tiket Bioskop',
    },
  },
  'concert-ticket': {
    group: 'concert',
    title: {
      en: 'Concert Pass Creator',
      tr: 'Konser Bileti Oluşturucu',
      id: 'Pembuat Tiket Konser',
    },
  },
  'flight-ticket': {
    group: 'flight',
    title: {
      en: 'Boarding Pass Creator',
      tr: 'Biniş Kartı Oluşturucu',
      id: 'Pembuat Boarding Pass',
    },
  },
  'travel-tag': {
    group: 'travel',
    title: {
      en: 'Luggage Tag Creator',
      tr: 'Valiz Etiketi Oluşturucu',
      id: 'Pembuat Tag Bagasi',
    },
  },
  'special-ticket': {
    group: 'special',
    title: {
      en: 'Special Event Creator',
      tr: 'Özel Gün Bileti Oluşturucu',
      id: 'Pembuat Tiket Acara Spesial',
    },
  },
};

interface NativeToolRunnerProps {
  slug: string;
  locale?: AppLocale;
}

export function NativeToolRunner({ slug, locale = 'en' }: NativeToolRunnerProps) {
  const key = slug.trim().toLowerCase();
  const ticketConfig = TICKET_TOOL_CONFIG[key];

  let toolElement: React.ReactNode = null;

  if (ticketConfig) {
    toolElement = (
      <>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,400..800;1,400..800&family=Archivo+Black&family=Caveat:wght@400..700&family=Courier+Prime:wght@400;700&family=Fraunces:opsz,wght@9..144,400..800&family=Oswald:wght@400..700&family=Playfair+Display:ital,wght@0,400..800;1,400..800&display=swap"
        />
        <MovieTicketApp
          key={ticketConfig.group}
          lockedGroup={ticketConfig.group}
          toolTitle={ticketConfig.title[locale] || ticketConfig.title.en}
        />
      </>
    );
  } else if (key === 'album-poster') toolElement = <AlbumPosterCreator />;
  else if (key === 'spotify-poster') toolElement = <SpotifyPosterCreator />;
  else if (key === 'vinyl-poster') toolElement = <VinylPosterCreator />;
  else if (key === 'soundwave-poster') toolElement = <SoundwavePosterCreator />;
  else if (key === 'met-poster') toolElement = <MetPosterCreator />;
  else if (key === 'receipt-poster') toolElement = <ReceiptPosterCreator />;
  else if (key === 'typography-poster') toolElement = <TypographyPosterCreator />;
  else if (key === 'coordinates-poster') toolElement = <CoordinatesPosterCreator />;
  else if (key === 'starmap-poster') toolElement = <StarMapPosterCreator />;
  else if (key === 'cassette-poster') toolElement = <CassettePosterCreator />;
  else if (key === 'typewriter-poster') toolElement = <TypewriterPosterCreator />;
  else if (key === 'polaroid-poster') toolElement = <PolaroidPosterCreator />;
  else if (key === 'patent-poster') toolElement = <PatentPosterCreator />;
  else if (key === 'pantone-poster') toolElement = <PantonePosterCreator />;
  else if (key === 'newspaper-poster') toolElement = <NewspaperPosterCreator />;
  else if (key === 'heart-poster') toolElement = <HeartPosterCreator />;
  else if (key === 'airbnb-poster') toolElement = <AirbnbPosterCreator />;
  else if (key === 'toddler-poster') toolElement = <ToddlerPosterCreator />;
  else if (key === 'minimalist-calendar' || key === 'calendar-creator')
    toolElement = <CalendarCreator />;
  else if (key === 'top-100-movies') toolElement = <TopMoviesCreator />;
  else if (key === 'ebook-creator') toolElement = <EbookCreator />;
  else if (key === 'pet-passport') toolElement = <PetPassportCreator />;
  else if (key === 'aesthetic-calendar') toolElement = <AestheticCalendarCreator />;
  else if (key === 'movie-barcode') toolElement = <MovieBarcodeCreator />;
  else if (key === 'movie-mosaic') toolElement = <MovieMosaicCreator />;

  if (!toolElement) return null;

  return <ToolLocaleProvider locale={locale}>{toolElement}</ToolLocaleProvider>;
}

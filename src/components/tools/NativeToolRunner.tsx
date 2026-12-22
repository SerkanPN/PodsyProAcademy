'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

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

const TICKET_TOOL_CONFIG: Record<
  string,
  { group: TemplateGroup; title: string }
> = {
  'movie-ticket': {
    group: 'movie',
    title: 'Movie Ticket Creator',
  },
  'concert-ticket': {
    group: 'concert',
    title: 'Concert Pass Creator',
  },
  'flight-ticket': {
    group: 'flight',
    title: 'Boarding Pass Creator',
  },
  'travel-tag': {
    group: 'travel',
    title: 'Luggage Tag Creator',
  },
  'special-ticket': {
    group: 'special',
    title: 'Special Event Creator',
  },
};

interface NativeToolRunnerProps {
  slug: string;
}

export function NativeToolRunner({ slug }: NativeToolRunnerProps) {
  const key = slug.trim().toLowerCase();
  const ticketConfig = TICKET_TOOL_CONFIG[key];

  if (ticketConfig) {
    return (
      <>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,400..800;1,400..800&family=Archivo+Black&family=Caveat:wght@400..700&family=Courier+Prime:wght@400;700&family=Fraunces:opsz,wght@9..144,400..800&family=Oswald:wght@400..700&family=Playfair+Display:ital,wght@0,400..800;1,400..800&display=swap"
        />
        <MovieTicketApp
          key={ticketConfig.group}
          lockedGroup={ticketConfig.group}
          toolTitle={ticketConfig.title}
        />
      </>
    );
  }

  if (key === 'album-poster') return <AlbumPosterCreator />;
  if (key === 'spotify-poster') return <SpotifyPosterCreator />;
  if (key === 'vinyl-poster') return <VinylPosterCreator />;
  if (key === 'soundwave-poster') return <SoundwavePosterCreator />;
  if (key === 'met-poster') return <MetPosterCreator />;
  if (key === 'receipt-poster') return <ReceiptPosterCreator />;
  if (key === 'typography-poster') return <TypographyPosterCreator />;
  if (key === 'coordinates-poster') return <CoordinatesPosterCreator />;
  if (key === 'starmap-poster') return <StarMapPosterCreator />;
  if (key === 'cassette-poster') return <CassettePosterCreator />;
  if (key === 'typewriter-poster') return <TypewriterPosterCreator />;
  if (key === 'polaroid-poster') return <PolaroidPosterCreator />;
  if (key === 'patent-poster') return <PatentPosterCreator />;
  if (key === 'pantone-poster') return <PantonePosterCreator />;
  if (key === 'newspaper-poster') return <NewspaperPosterCreator />;
  if (key === 'heart-poster') return <HeartPosterCreator />;
  if (key === 'airbnb-poster') return <AirbnbPosterCreator />;
  if (key === 'toddler-poster') return <ToddlerPosterCreator />;
  if (key === 'minimalist-calendar' || key === 'calendar-creator') return <CalendarCreator />;
  if (key === 'top-100-movies') return <TopMoviesCreator />;
  if (key === 'ebook-creator') return <EbookCreator />;
  if (key === 'pet-passport') return <PetPassportCreator />;
  if (key === 'aesthetic-calendar') return <AestheticCalendarCreator />;

  return null;
}

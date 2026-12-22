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

  return null;
}

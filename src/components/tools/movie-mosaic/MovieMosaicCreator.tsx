'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Film,
  ImagePlus,
  LayoutGrid,
  Loader2,
  Palette,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useToolLocale } from '@/lib/i18n/tool-i18n';
import type { AppLocale } from '@/lib/types';
import { PosterSizeControls } from '@/components/tools/shared/PosterSizeControls';
import {
  computePreviewBox,
  resolvePosterDimensions,
  type PosterOrientation,
  type ResolvedPosterDimensions,
  type UnifiedPosterRatioId,
} from '@/lib/tools/poster-dimensions';
import {
  ensureAllUnifiedFontsLoaded,
  ensureUnifiedFontLoaded,
  UNIFIED_FONT_NAMES,
} from '@/lib/tools/unified-fonts';
import {
  exportCanvasSourceAs300DpiJpeg,
  exportCanvasSourceAsMockupJpeg72,
  exportProceduralPosterAs300DpiPng,
  registerPosterMockupExporter,
} from '@/lib/tools/poster-export';

interface FilmMosaicPreset {
  id: string;
  title: string;
  year: string;
  directedBy: string;
  starring: string;
  writtenBy: string;
  duration: string;
  /** Warm/cool tonal palette progression for procedural contact sheet frames */
  stops: string[];
}

const FILM_MOSAIC_PRESETS: FilmMosaicPreset[] = [
  {
    id: 'interstellar',
    title: 'INTERSTELLAR',
    year: '2014',
    directedBy: 'Christopher Nolan',
    starring:
      'Matthew McConaughey\nAnne Hathaway\nJessica Chastain\nBill Irwin\nEllen Burstyn\nMichael Caine',
    writtenBy: 'Jonathan Nolan\nChristopher Nolan',
    duration: '2h 49m',
    stops: [
      '#786852',
      '#B89E74',
      '#463F35',
      '#1C2530',
      '#0B0E13',
      '#8AA2B8',
      '#DCE3EA',
      '#283444',
      '#C8934A',
      '#151820',
      '#3A2B22',
      '#9B8974',
      '#171C24',
      '#0D0F14',
    ],
  },
  {
    id: 'dune',
    title: 'DUNE',
    year: '2021',
    directedBy: 'Denis Villeneuve',
    starring:
      'Timothee Chalamet\nRebecca Ferguson\nOscar Isaac\nJosh Brolin\nZendaya\nJason Momoa',
    writtenBy: 'Jon Spaihts\nDenis Villeneuve\nEric Roth',
    duration: '2h 35m',
    stops: [
      '#1F1C17',
      '#4D4334',
      '#9B8666',
      '#2C363B',
      '#6E5F4B',
      '#C4A672',
      '#DFC38E',
      '#8F7046',
      '#33291E',
      '#161412',
      '#7B6950',
      '#BA9E6F',
      '#28231B',
      '#121110',
    ],
  },
  {
    id: 'blade-runner-2049',
    title: 'BLADE RUNNER 2049',
    year: '2017',
    directedBy: 'Denis Villeneuve',
    starring:
      'Ryan Gosling\nHarrison Ford\nAna de Armas\nSylvia Hoeks\nRobin Wright\nJared Leto',
    writtenBy: 'Hampton Fancher\nMichael Green',
    duration: '2h 44m',
    stops: [
      '#111A24',
      '#273A46',
      '#4E6972',
      '#1A242D',
      '#7F3F26',
      '#D97C2A',
      '#E89B3C',
      '#9E4F22',
      '#1D252C',
      '#316075',
      '#8C3B6E',
      '#14191E',
      '#B5D0DB',
      '#0D1115',
    ],
  },
  {
    id: 'oppenheimer',
    title: 'OPPENHEIMER',
    year: '2023',
    directedBy: 'Christopher Nolan',
    starring:
      'Cillian Murphy\nEmily Blunt\nMatt Damon\nRobert Downey Jr.\nFlorence Pugh\nJosh Hartnett',
    writtenBy: 'Christopher Nolan',
    duration: '3h 00m',
    stops: [
      '#23211E',
      '#6E5844',
      '#C67E3B',
      '#3C3A37',
      '#8A867F',
      '#D7D3CC',
      '#B34C21',
      '#F0A74B',
      '#28231F',
      '#585551',
      '#1B1A19',
      '#9B8D7B',
      '#2D2B28',
      '#111110',
    ],
  },
  {
    id: 'inception',
    title: 'INCEPTION',
    year: '2010',
    directedBy: 'Christopher Nolan',
    starring:
      'Leonardo DiCaprio\nJoseph Gordon-Levitt\nElliot Page\nTom Hardy\nKen Watanabe\nMarion Cotillard',
    writtenBy: 'Christopher Nolan',
    duration: '2h 28m',
    stops: [
      '#1C2A36',
      '#3B4E5F',
      '#7A8D9B',
      '#293541',
      '#A88B65',
      '#4B5F6F',
      '#CBD5DD',
      '#1D2833',
      '#5D707F',
      '#8D7351',
      '#2E3D4A',
      '#171F27',
      '#647380',
      '#0E1217',
    ],
  },
  {
    id: 'the-dark-knight',
    title: 'THE DARK KNIGHT',
    year: '2008',
    directedBy: 'Christopher Nolan',
    starring:
      'Christian Bale\nHeath Ledger\nAaron Eckhart\nMichael Caine\nMaggie Gyllenhaal\nGary Oldman',
    writtenBy: 'Jonathan Nolan\nChristopher Nolan',
    duration: '2h 32m',
    stops: [
      '#10151C',
      '#24313E',
      '#3F4F5C',
      '#1B2026',
      '#5E4A36',
      '#8B6842',
      '#253642',
      '#12161B',
      '#6B3438',
      '#3A4A57',
      '#9B8059',
      '#192129',
      '#2E3740',
      '#0B0D11',
    ],
  },
];

interface MosaicTheme {
  id: string;
  label: Record<AppLocale, string>;
  outerBg: string;
  headerBg: string;
  titleColor: string;
  labelColor: string;
  creditColor: string;
  gridBg: string;
}

const MOSAIC_THEMES: MosaicTheme[] = [
  {
    id: 'editorial-slate',
    label: { en: 'Editorial Slate', tr: 'Editoryal Arduvaz', id: 'Slate Editorial' },
    outerBg: '#FFFFFF',
    headerBg: '#96A0A6',
    titleColor: '#0E0F11',
    labelColor: '#FFFFFF',
    creditColor: '#121316',
    gridBg: '#090A0C',
  },
  {
    id: 'archival-stone',
    label: { en: 'Warm Stone', tr: 'Sıcak Taş', id: 'Batu Hangat' },
    outerBg: '#FAF8F4',
    headerBg: '#C4BCB0',
    titleColor: '#171513',
    labelColor: '#FFFFFF',
    creditColor: '#1C1A17',
    gridBg: '#0E0D0C',
  },
  {
    id: 'midnight-steel',
    label: { en: 'Midnight Steel', tr: 'Gece Çeliği', id: 'Baja Malam' },
    outerBg: '#FFFFFF',
    headerBg: '#232830',
    titleColor: '#F3F4F6',
    labelColor: '#9CA3AF',
    creditColor: '#E5E7EB',
    gridBg: '#0B0C0E',
  },
  {
    id: 'obsidian-gallery',
    label: { en: 'Obsidian Gallery', tr: 'Obsidyen Galeri', id: 'Galeri Obsidian' },
    outerBg: '#121316',
    headerBg: '#1E2026',
    titleColor: '#F4F4F5',
    labelColor: '#A1A1AA',
    creditColor: '#E4E4E7',
    gridBg: '#07080A',
  },
];

const GRID_DENSITIES = [
  { id: '12x18', cols: 12, rows: 18, label: '12 × 18 (216 frames)' },
  { id: '16x24', cols: 16, rows: 24, label: '16 × 24 (384 frames)' },
  { id: '20x28', cols: 20, rows: 28, label: '20 × 28 (560 frames)' },
  { id: '24x34', cols: 24, rows: 34, label: '24 × 34 (816 frames)' },
];


interface ImdbSearchHit {
  imdbId: string;
  title: string;
  year: string;
  stars: string;
  proxiedPosterUrl: string;
}

const COPY: Record<
  AppLocale,
  {
    studioTitle: string;
    studioSub: string;
    exportBtn: string;
    exporting: string;
    sourceSection: string;
    presetLabel: string;
    customOption: string;
    searchPlaceholder: string;
    searchBtn: string;
    searching: string;
    searchEmpty: string;
    extractVideoBtn: string;
    extractImagesBtn: string;
    sourceHint: string;
    resetDemoBtn: string;
    samplingFrames: string;
    cancelScan: string;
    scanError: string;
    mosaicSection: string;
    gridDensityLabel: string;
    ratioLabel: string;
    tileGapLabel: string;
    frameShowToggle: string;
    shuffleSeedBtn: string;
    headerSection: string;
    movieTitle: string;
    releaseYear: string;
    directedBy: string;
    starring: string;
    writtenBy: string;
    duration: string;
    themeSection: string;
    headerColorLabel: string;
    outerColorLabel: string;
    creditHeadings: {
      directedBy: string;
      starring: string;
      writtenBy: string;
      duration: string;
    };
    realFramesBadge: string;
    demoFramesBadge: string;
  }
> = {
  en: {
    studioTitle: 'Movie Frame Mosaic Studio',
    studioSub: 'Build full-film frame-by-frame contact sheet posters with editorial credits.',
    exportBtn: 'Export High-Res PNG',
    exporting: 'Rendering...',
    sourceSection: 'Film Source & Frame Capture',
    presetLabel: 'Film Presets',
    customOption: 'Custom Film / Uploaded Frames',
    searchPlaceholder: 'Search IMDb movie...',
    searchBtn: 'Search',
    searching: 'Searching...',
    searchEmpty: 'No movies found.',
    extractVideoBtn: 'Capture From Video',
    extractImagesBtn: 'Upload Scene Stills',
    sourceHint: 'Select a local MP4/WebM/MOV file to tile real sequential frames across the grid (processed locally in browser).',
    resetDemoBtn: 'Reset Frames',
    samplingFrames: 'Extracting frames',
    cancelScan: 'Cancel',
    scanError: 'Could not read frames from that video file.',
    mosaicSection: 'Mosaic Grid & Print Layout',
    gridDensityLabel: 'Grid Resolution',
    ratioLabel: 'Print Ratio',
    tileGapLabel: 'Frame Gap',
    frameShowToggle: 'Show Framed Gallery View',
    shuffleSeedBtn: 'Shuffle Scene Composition',
    headerSection: 'Title & Credits Header',
    movieTitle: 'Movie Title',
    releaseYear: 'Year',
    directedBy: 'Directed By',
    starring: 'Starring (1 per line)',
    writtenBy: 'Written By (1 per line)',
    duration: 'Duration',
    themeSection: 'Header & Paper Palette',
    headerColorLabel: 'Header Block',
    outerColorLabel: 'Paper Border',
    creditHeadings: {
      directedBy: 'DIRECTED BY:',
      starring: 'STARRING:',
      writtenBy: 'WRITTEN BY:',
      duration: 'DURATION:',
    },
    realFramesBadge: 'Real extracted frames',
    demoFramesBadge: 'Simulated contact sheet preview',
  },
  tr: {
    studioTitle: 'Film Kare Mozaik Stüdyosu',
    studioSub: 'Seçtiğiniz filmi kare kare mozaik kontak baskı posterine ve künye başlığına dönüştürün.',
    exportBtn: 'Yüksek Çözünürlüklü PNG İndir',
    exporting: 'Hazırlanıyor...',
    sourceSection: 'Film Kaynağı & Kare Yakalama',
    presetLabel: 'Hazır Film Şablonları',
    customOption: 'Özel Film / Yüklenen Kareler',
    searchPlaceholder: 'IMDb film ara...',
    searchBtn: 'Ara',
    searching: 'Aranıyor...',
    searchEmpty: 'Film bulunamadı.',
    extractVideoBtn: 'Videodan Kare Çıkar',
    extractImagesBtn: 'Sahne Görselleri Yükle',
    sourceHint: 'MP4/WebM/MOV video seçerek filmin başından sonuna gerçek kareleri otomatik mozaik ızgaraya dizebilirsiniz (sunucuya yüklenmez).',
    resetDemoBtn: 'Kareleri Sıfırla',
    samplingFrames: 'Kareler çıkarılıyor',
    cancelScan: 'İptal',
    scanError: 'Video dosyasından kareler okunamadı.',
    mosaicSection: 'Mozaik Izgara & Baskı Ayarları',
    gridDensityLabel: 'Izgara Yoğunluğu',
    ratioLabel: 'Baskı Oranı',
    tileGapLabel: 'Kare Boşluğu',
    frameShowToggle: 'Çerçeveli Önizleme Göster',
    shuffleSeedBtn: 'Sahne Dizilimini Yenile',
    headerSection: 'Üst Başlık & Künye Bilgileri',
    movieTitle: 'Film Adı',
    releaseYear: 'Yıl',
    directedBy: 'Yönetmen',
    starring: 'Oyuncular (Her satıra 1 isim)',
    writtenBy: 'Senaryo (Her satıra 1 isim)',
    duration: 'Süre',
    themeSection: 'Başlık & Kağıt Paleti',
    headerColorLabel: 'Üst Blok Rengi',
    outerColorLabel: 'Kenar Boşluğu',
    creditHeadings: {
      directedBy: 'DIRECTED BY:',
      starring: 'STARRING:',
      writtenBy: 'WRITTEN BY:',
      duration: 'DURATION:',
    },
    realFramesBadge: 'Gerçek yakalanan kareler',
    demoFramesBadge: 'Örnek kontak baskı önizlemesi',
  },
  id: {
    studioTitle: 'Studio Poster Mosaik Frame Film',
    studioSub: 'Susun ratusan frame film secara kronologis dalam grid kontak dengan header kredit editorial.',
    exportBtn: 'Unduh PNG Resolusi Tinggi',
    exporting: 'Memproses...',
    sourceSection: 'Sumber Film & Pengambilan Frame',
    presetLabel: 'Preset Film',
    customOption: 'Film Kustom / Frame Diunggah',
    searchPlaceholder: 'Cari film IMDb...',
    searchBtn: 'Cari',
    searching: 'Mencari...',
    searchEmpty: 'Film tidak ditemukan.',
    extractVideoBtn: 'Ekstrak dari Video',
    extractImagesBtn: 'Unggah Foto Adegan',
    sourceHint: 'Pilih file MP4/WebM/MOV lokal untuk menangkap urutan frame asli secara langsung di browser.',
    resetDemoBtn: 'Reset Frame',
    samplingFrames: 'Menangkap frame',
    cancelScan: 'Batal',
    scanError: 'Gagal membaca frame dari video tersebut.',
    mosaicSection: 'Grid Mosaik & Ukuran Cetak',
    gridDensityLabel: 'Kepadatan Grid',
    ratioLabel: 'Rasio Cetak',
    tileGapLabel: 'Jarak Frame',
    frameShowToggle: 'Tampilkan Bingkai Galeri',
    shuffleSeedBtn: 'Acak Komposisi Adegan',
    headerSection: 'Judul & Kredit Header',
    movieTitle: 'Judul Film',
    releaseYear: 'Tahun',
    directedBy: 'Sutradara',
    starring: 'Pemeran (1 per baris)',
    writtenBy: 'Penulis (1 per baris)',
    duration: 'Durasi',
    themeSection: 'Palet Header & Kertas',
    headerColorLabel: 'Blok Header',
    outerColorLabel: 'Bingkai Kertas',
    creditHeadings: {
      directedBy: 'DIRECTED BY:',
      starring: 'STARRING:',
      writtenBy: 'WRITTEN BY:',
      duration: 'DURATION:',
    },
    realFramesBadge: 'Frame asli terekstrak',
    demoFramesBadge: 'Pratinjau kontak cetak simulasi',
  },
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.padEnd(6, '0').slice(0, 6), 16);
  if (Number.isNaN(n)) return [40, 40, 40];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbStr(r: number, g: number, b: number, alpha = 1) {
  const clamp = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
  return `rgba(${clamp(r)}, ${clamp(g)}, ${clamp(b)}, ${alpha})`;
}

/**
 * Draws a stylized miniature cinema frame composition when no real video frames
 * have been uploaded yet, giving the contact sheet authentic widescreen film depth.
 */
function drawSimulatedCinemaCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stops: string[],
  cellIndex: number,
  totalCells: number,
  seed: number
) {
  const t = cellIndex / Math.max(1, totalCells - 1);
  const rgbStops = stops.map(hexToRgb);
  const scaled = t * (rgbStops.length - 1);
  const idx = Math.min(rgbStops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const c0 = rgbStops[idx];
  const c1 = rgbStops[idx + 1];

  // Deterministic PRNG per cell
  let s = ((cellIndex + 1) * 73856093) ^ (seed * 19349663);
  const rand = () => {
    s = (s ^ (s << 13)) >>> 0;
    s = (s ^ (s >>> 17)) >>> 0;
    s = (s ^ (s << 5)) >>> 0;
    return (s % 10000) / 10000;
  };

  const r = c0[0] + (c1[0] - c0[0]) * frac + (rand() - 0.5) * 26;
  const g = c0[1] + (c1[1] - c0[1]) * frac + (rand() - 0.5) * 24;
  const b = c0[2] + (c1[2] - c0[2]) * frac + (rand() - 0.5) * 24;

  // Sky / upper frame gradient
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, rgbStr(r * 1.15, g * 1.14, b * 1.12));
  grad.addColorStop(0.55, rgbStr(r * 0.92, g * 0.9, b * 0.88));
  grad.addColorStop(1, rgbStr(r * 0.35, g * 0.34, b * 0.33));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Choose scene archetype deterministically (landscape, close-up, cockpit/corridor, horizon glow)
  const archetype = Math.floor(rand() * 4);
  if (archetype === 0) {
    // Horizon + warm/cool highlight strip
    const hy = y + h * (0.45 + rand() * 0.25);
    ctx.fillStyle = rgbStr(r * 0.3, g * 0.28, b * 0.28);
    ctx.fillRect(x, hy, w, y + h - hy);
    ctx.fillStyle = rgbStr(Math.min(255, r * 1.6 + 35), Math.min(255, g * 1.5 + 30), Math.min(255, b * 1.4 + 25), 0.45);
    ctx.fillRect(x + w * rand() * 0.4, hy - h * 0.14, w * (0.3 + rand() * 0.4), h * 0.14);
  } else if (archetype === 1) {
    // Close-up portrait silhouette
    const cx = x + w * (0.3 + rand() * 0.4);
    const cy = y + h * 0.52;
    ctx.fillStyle = rgbStr(r * 1.35 + 20, g * 1.25 + 15, b * 1.15 + 10, 0.75);
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.14, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgbStr(r * 0.25, g * 0.25, b * 0.27);
    ctx.fillRect(cx - w * 0.22, y + h * 0.72, w * 0.44, h * 0.28);
  } else if (archetype === 2) {
    // Architectural / spacecraft dark interior framing
    ctx.fillStyle = rgbStr(r * 0.22, g * 0.22, b * 0.24, 0.85);
    ctx.fillRect(x, y, w * 0.2, h);
    ctx.fillRect(x + w * 0.8, y, w * 0.2, h);
    ctx.fillStyle = rgbStr(r * 1.5 + 30, g * 1.45 + 25, b * 1.4 + 20, 0.6);
    ctx.fillRect(x + w * 0.32, y + h * 0.25, w * 0.36, h * 0.48);
  } else {
    // Deep space / wide light bloom
    const lx = x + w * (0.2 + rand() * 0.6);
    const ly = y + h * (0.25 + rand() * 0.5);
    const radial = ctx.createRadialGradient(lx, ly, 1, lx, ly, w * 0.42);
    radial.addColorStop(0, rgbStr(Math.min(255, r * 1.8 + 50), Math.min(255, g * 1.7 + 45), Math.min(255, b * 1.6 + 40), 0.9));
    radial.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = radial;
    ctx.fillRect(x, y, w, h);
  }
}

export default function MovieMosaicCreator() {
  const locale = useToolLocale();
  const c = COPY[locale] || COPY.en;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const imagesInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef(false);

  const initial = FILM_MOSAIC_PRESETS[0];

  const [presetId, setPresetId] = useState<string>(initial.id);
  const [titleText, setTitleText] = useState<string>(initial.title);
  const [yearText, setYearText] = useState<string>(initial.year);
  const [directedBy, setDirectedBy] = useState<string>(initial.directedBy);
  const [starring, setStarring] = useState<string>(initial.starring);
  const [writtenBy, setWrittenBy] = useState<string>(initial.writtenBy);
  const [duration, setDuration] = useState<string>(initial.duration);

  const [densityId, setDensityId] = useState<string>('20x28');
  const [orientation, setOrientation] = useState<PosterOrientation>('portrait');
  const [ratioId, setRatioId] = useState<UnifiedPosterRatioId>('2:3');
  const [customWidthIn, setCustomWidthIn] = useState<number>(40);
  const [customHeightIn, setCustomHeightIn] = useState<number>(60);
  const [tileGap, setTileGap] = useState<number>(1);
  const [showFrame, setShowFrame] = useState<boolean>(true);
  const [seed, setSeed] = useState<number>(1);

  const posterDims = useMemo(
    () => resolvePosterDimensions(ratioId, orientation, customWidthIn, customHeightIn),
    [ratioId, orientation, customWidthIn, customHeightIn]
  );

  const [themeId, setThemeId] = useState<string>(MOSAIC_THEMES[0].id);
  const [outerBg, setOuterBg] = useState<string>(MOSAIC_THEMES[0].outerBg);
  const [headerBg, setHeaderBg] = useState<string>(MOSAIC_THEMES[0].headerBg);
  const [titleColor, setTitleColor] = useState<string>(MOSAIC_THEMES[0].titleColor);
  const [labelColor, setLabelColor] = useState<string>(MOSAIC_THEMES[0].labelColor);
  const [creditColor, setCreditColor] = useState<string>(MOSAIC_THEMES[0].creditColor);
  const [gridBg, setGridBg] = useState<string>(MOSAIC_THEMES[0].gridBg);

  // Real extracted thumbnail frames (offscreen canvases or HTMLImages)
  const [capturedFrames, setCapturedFrames] = useState<HTMLCanvasElement[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0 });
  const [scanError, setScanError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<ImdbSearchHit[]>([]);
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const [fontFamily, setFontFamily] = useState<string>('Outfit');

  // Load all 191 unified Google Fonts cleanly in chunks
  useEffect(() => {
    ensureAllUnifiedFontsLoaded();
  }, []);

  useEffect(() => {
    ensureUnifiedFontLoaded(fontFamily);
  }, [fontFamily]);

  const density = useMemo(
    () => GRID_DENSITIES.find((d) => d.id === densityId) || GRID_DENSITIES[2],
    [densityId]
  );

  const activePreset = useMemo(
    () => FILM_MOSAIC_PRESETS.find((p) => p.id === presetId) || FILM_MOSAIC_PRESETS[0],
    [presetId]
  );

  const drawPosterContent = useCallback(
    (ctx: CanvasRenderingContext2D, W: number, H: number) => {
      // 1. White Outer Paper Border
      ctx.fillStyle = outerBg;
      ctx.fillRect(0, 0, W, H);

      const margin = Math.round(W * 0.022);
      const innerW = W - margin * 2;
      const headerH = Math.round(H * 0.195);
      const gapBetweenHeaderAndGrid = Math.round(H * 0.014);

      // 2. Editorial Header Block (matching image_c0efa5e3.png & image_1ae48372.png)
      ctx.fillStyle = headerBg;
      ctx.fillRect(margin, margin, innerW, headerH);

      const hPadX = Math.round(innerW * 0.022);
      const titleBaselineY = margin + Math.round(headerH * 0.34);

      // Year (top-right, light weight)
      const yearStr = (yearText || '').trim();
      ctx.fillStyle = titleColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      const yearSize = Math.round(W * 0.026);
      ctx.font = `500 ${yearSize}px "${fontFamily}", "DM Sans", sans-serif`;
      const yearWidth = yearStr ? ctx.measureText(yearStr).width : 0;
      if (yearStr) {
        ctx.fillText(yearStr, margin + innerW - hPadX, margin + Math.round(headerH * 0.23));
      }

      // Massive Film Title (top-left, bold geometric sans)
      const cleanTitle = (titleText || 'INTERSTELLAR').toUpperCase();
      const maxTitleW = innerW - hPadX * 2 - yearWidth - Math.round(W * 0.04);
      let titleSize = Math.round(W * 0.068);
      ctx.textAlign = 'left';
      while (titleSize > Math.round(W * 0.028)) {
        ctx.font = `600 ${titleSize}px "${fontFamily}", "Outfit", sans-serif`;
        if (ctx.measureText(cleanTitle).width <= maxTitleW) break;
        titleSize -= 2;
      }
      ctx.fillText(cleanTitle, margin + hPadX, titleBaselineY);

      // 4 Credit Columns with hairline top rule, bold white heading, and multi-line credits
      const ruleY = titleBaselineY + Math.round(headerH * 0.08);
      const contentW = innerW - hPadX * 2;
      const colW = contentW / 4;
      const ruleLen = colW * 0.72;
      const headingY = ruleY + Math.round(headerH * 0.14);
      const lineStartY = headingY + Math.round(headerH * 0.13);

      const labelSize = Math.max(11, Math.round(W * 0.0135));
      const valueSize = Math.max(9, Math.round(W * 0.0108));
      const lineHeight = Math.round(valueSize * 1.36);

      const cols = [
        { label: c.creditHeadings.directedBy, value: directedBy },
        { label: c.creditHeadings.starring, value: starring },
        { label: c.creditHeadings.writtenBy, value: writtenBy },
        { label: c.creditHeadings.duration, value: duration },
      ];

      cols.forEach((col, i) => {
        const cx = margin + hPadX + i * colW;

        // Hairline white divider per column
        ctx.strokeStyle = labelColor;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = Math.max(1, Math.round(W * 0.0008));
        ctx.beginPath();
        ctx.moveTo(cx, ruleY);
        ctx.lineTo(cx + ruleLen, ruleY);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Bold white label
        ctx.fillStyle = labelColor;
        ctx.font = `700 ${labelSize}px "${fontFamily}", "Outfit", sans-serif`;
        ctx.fillText(col.label, cx, headingY);

        // Credit lines
        ctx.fillStyle = creditColor;
        ctx.font = `500 ${valueSize}px "${fontFamily}", "DM Sans", sans-serif`;
        const lines = (col.value || '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 6);

        lines.forEach((ln, lineIdx) => {
          // Truncate gracefully if too wide
          let text = ln;
          while (text.length > 3 && ctx.measureText(text).width > colW * 0.9) {
            text = text.slice(0, -1);
          }
          ctx.fillText(text, cx, lineStartY + lineIdx * lineHeight);
        });
      });

      // 3. Dense Chronological Frame Mosaic Grid
      const gridTop = margin + headerH + gapBetweenHeaderAndGrid;
      const gridH = Math.max(200, H - gridTop - margin);
      const gridW = innerW;

      ctx.fillStyle = gridBg;
      ctx.fillRect(margin, gridTop, gridW, gridH);

      const { cols: numCols, rows: numRows } = density;
      const totalCells = numCols * numRows;
      const scaledGap = tileGap > 0 ? Math.max(1, Math.round((tileGap * W) / 1800)) : 0;

      const cellW = (gridW - scaledGap * (numCols - 1)) / numCols;
      const cellH = (gridH - scaledGap * (numRows - 1)) / numRows;

      const hasRealFrames = capturedFrames.length > 0;

      for (let r = 0; r < numRows; r++) {
        for (let colIdx = 0; colIdx < numCols; colIdx++) {
          const idx = r * numCols + colIdx;
          const x = margin + colIdx * (cellW + scaledGap);
          const y = gridTop + r * (cellH + scaledGap);
          const w = scaledGap === 0 ? Math.ceil(cellW + 0.5) : cellW;
          const h = scaledGap === 0 ? Math.ceil(cellH + 0.5) : cellH;

          if (hasRealFrames) {
            const frameIdx = Math.min(
              capturedFrames.length - 1,
              Math.floor((idx / Math.max(1, totalCells)) * capturedFrames.length)
            );
            const srcFrame = capturedFrames[frameIdx];
            if (srcFrame) {
              // Cover-crop onto cell
              const srcAspect = srcFrame.width / Math.max(1, srcFrame.height);
              const dstAspect = w / Math.max(1, h);
              let sx = 0;
              let sy = 0;
              let sw = srcFrame.width;
              let sh = srcFrame.height;
              if (srcAspect > dstAspect) {
                sw = srcFrame.height * dstAspect;
                sx = (srcFrame.width - sw) / 2;
              } else {
                sh = srcFrame.width / dstAspect;
                sy = (srcFrame.height - sh) / 2;
              }
              ctx.drawImage(srcFrame, sx, sy, sw, sh, x, y, w, h);
            }
          } else {
            drawSimulatedCinemaCell(
              ctx,
              x,
              y,
              w,
              h,
              activePreset.stops,
              idx,
              totalCells,
              seed
            );
          }
        }
      }
    },
    [
      outerBg,
      headerBg,
      titleColor,
      labelColor,
      creditColor,
      gridBg,
      yearText,
      titleText,
      c.creditHeadings,
      directedBy,
      starring,
      writtenBy,
      duration,
      density,
      tileGap,
      capturedFrames,
      activePreset.stops,
      seed,
    ]
  );

  const renderPoster = useCallback(
    (canvas: HTMLCanvasElement, targetW: number, targetH: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = targetW;
      canvas.height = targetH;
      drawPosterContent(ctx, targetW, targetH);
    },
    [drawPosterContent]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const box = computePreviewBox(posterDims.aspectRatio, 2400, 2400);
    renderPoster(canvas, box.w, box.h);
  }, [posterDims.aspectRatio, renderPoster]);

  // Register 72 DPI JPEG Mockup Studio exporter
  useEffect(() => {
    return registerPosterMockupExporter(async () => {
      const off = document.createElement('canvas');
      renderPoster(off, posterDims.px72.w, posterDims.px72.h);
      const dataUrl = await exportCanvasSourceAsMockupJpeg72(off, posterDims, 0.92, outerBg);
      off.width = 0;
      off.height = 0;
      return dataUrl;
    });
  }, [posterDims, renderPoster, outerBg]);

  const applyPreset = (id: string) => {
    const preset = FILM_MOSAIC_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(preset.id);
    setTitleText(preset.title);
    setYearText(preset.year);
    setDirectedBy(preset.directedBy);
    setStarring(preset.starring);
    setWrittenBy(preset.writtenBy);
    setDuration(preset.duration);
  };

  const applyTheme = (theme: MosaicTheme) => {
    setThemeId(theme.id);
    setOuterBg(theme.outerBg);
    setHeaderBg(theme.headerBg);
    setTitleColor(theme.titleColor);
    setLabelColor(theme.labelColor);
    setCreditColor(theme.creditColor);
    setGridBg(theme.gridBg);
  };

  async function handleImdbSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchFeedback(null);
    try {
      const res = await fetch(`/api/tools/imdb/search?q=${encodeURIComponent(q)}`, {
        cache: 'no-store',
      });
      const json = (await res.json()) as { results?: ImdbSearchHit[] };
      const list = Array.isArray(json.results) ? json.results.slice(0, 6) : [];
      setSearchResults(list);
      if (list.length === 0) setSearchFeedback(c.searchEmpty);
    } catch {
      setSearchFeedback(c.searchEmpty);
    } finally {
      setSearching(false);
    }
  }

  function handleSelectMovie(hit: ImdbSearchHit) {
    setTitleText(hit.title.toUpperCase());
    setYearText(hit.year || '');
    if (hit.stars) {
      setStarring(
        hit.stars
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .join('\n')
      );
    }
    const matched = FILM_MOSAIC_PRESETS.find(
      (p) => p.title.toLowerCase() === hit.title.toLowerCase()
    );
    if (matched) applyPreset(matched.id);
    setSearchResults([]);
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanError(null);
    abortRef.current = false;
    setScanning(true);

    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Invalid video'));
        video.src = objectUrl;
      });

      const dur = video.duration;
      if (!Number.isFinite(dur) || dur <= 0.2) throw new Error('Invalid duration');

      // Format duration cleanly as e.g. "2h 14m" or "1m 42s"
      const hrs = Math.floor(dur / 3600);
      const mins = Math.floor((dur % 3600) / 60);
      const secs = Math.floor(dur % 60);
      if (hrs > 0) setDuration(`${hrs}h ${mins}m`);
      else if (mins > 0) setDuration(`${mins}m ${secs}s`);
      else setDuration(`${secs}s`);

      const guessedTitle = file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[._-]+/g, ' ')
        .replace(/\b(1080p|720p|2160p|4k|bluray|webrip|x264|x265|hevc)\b/gi, '')
        .trim();
      if (guessedTitle) setTitleText(guessedTitle.toUpperCase());

      // Capture exact number of grid cells (capped at 560 for responsive browser memory)
      const targetFrames = Math.min(560, density.cols * density.rows);
      setScanProgress({ current: 0, total: targetFrames });

      const frames: HTMLCanvasElement[] = [];
      const thumbW = 144;
      const thumbH = 81;

      for (let i = 0; i < targetFrames; i++) {
        if (abortRef.current) break;

        const targetTime = Math.min(
          dur - 0.05,
          Math.max(0.05, dur * (0.01 + (0.98 * i) / Math.max(1, targetFrames - 1)))
        );

        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked, { once: true });
          video.currentTime = targetTime;
        });

        const cellCanvas = document.createElement('canvas');
        cellCanvas.width = thumbW;
        cellCanvas.height = thumbH;
        const cCtx = cellCanvas.getContext('2d');
        if (cCtx) {
          cCtx.drawImage(video, 0, 0, thumbW, thumbH);
          frames.push(cellCanvas);
        }

        if (i % 6 === 0 || i === targetFrames - 1) {
          setScanProgress({ current: i + 1, total: targetFrames });
        }
      }

      if (!abortRef.current && frames.length > 0) {
        setCapturedFrames(frames);
      }
    } catch {
      setScanError(c.scanError);
    } finally {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
      setScanning(false);
    }
  }

  async function handleImagesUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).slice(0, 400);
    e.target.value = '';
    if (files.length === 0) return;

    const loaded: HTMLCanvasElement[] = [];
    for (const file of files) {
      const dataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
      if (!dataUrl) continue;
      const cell = await new Promise<HTMLCanvasElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const cv = document.createElement('canvas');
          cv.width = 160;
          cv.height = 90;
          const ctx = cv.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, 160, 90);
            resolve(cv);
          } else {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = dataUrl;
      });
      if (cell) loaded.push(cell);
    }

    if (loaded.length > 0) {
      setCapturedFrames(loaded);
    }
  }

  function buildMosaicFilename(dims: ResolvedPosterDimensions, ext: string): string {
    const slugName =
      (titleText || 'movie-mosaic')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'movie-mosaic';
    return `${slugName}-frame-mosaic-${dims.widthIn}x${dims.heightIn}in-300dpi.${ext}`;
  }

  async function handleExportPng(dims: ResolvedPosterDimensions = posterDims) {
    setExporting(true);
    setExportProgress(0);
    try {
      await exportProceduralPosterAs300DpiPng(
        dims,
        (ctx, totalW, totalH) => {
          drawPosterContent(ctx, totalW, totalH);
        },
        buildMosaicFilename(dims, 'png'),
        (pct) => setExportProgress(pct)
      );
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  }

  async function handleExportJpeg(dims: ResolvedPosterDimensions = posterDims) {
    setExporting(true);
    try {
      const renderW = Math.min(dims.px300.w, 10000);
      const renderH = Math.round(renderW / dims.aspectRatio);
      const off = document.createElement('canvas');
      renderPoster(off, renderW, renderH);
      await exportCanvasSourceAs300DpiJpeg(
        off,
        dims,
        buildMosaicFilename(dims, 'jpg'),
        0.94,
        outerBg
      );
      off.width = 0;
      off.height = 0;
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-112px)] flex-col bg-[#0E0F12] text-zinc-100 lg:flex-row">
      {/* Left Control Panel */}
      <aside className="w-full shrink-0 border-b border-zinc-800 bg-[#14151A] lg:max-h-[calc(100vh-112px)] lg:w-[370px] lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <LayoutGrid className="h-4 w-4 text-[#F1641E]" />
            <h2 className="text-sm font-bold tracking-tight text-white">{c.studioTitle}</h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">{c.studioSub}</p>
        </div>

        <div className="divide-y divide-zinc-800/80">
          {/* 1. Source & Frame Extraction */}
          <section className="space-y-3 px-5 py-4">
            <div className="text-xs font-semibold text-zinc-200">{c.sourceSection}</div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                {c.presetLabel}
              </label>
              <select
                value={presetId}
                onChange={(e) => applyPreset(e.target.value)}
                className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-3 py-2 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
              >
                {FILM_MOSAIC_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.year})
                  </option>
                ))}
              </select>
            </div>

            {/* IMDb Movie Lookup */}
            <form onSubmit={handleImdbSearch} className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={c.searchPlaceholder}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] py-2 pr-3 pl-8 text-xs text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-[#F1641E]"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="shrink-0 whitespace-nowrap rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-100 transition hover:border-[#F1641E]"
              >
                {searching ? c.searching : c.searchBtn}
              </button>
            </form>

            {searchFeedback && <p className="text-[11px] text-amber-400">{searchFeedback}</p>}

            {searchResults.length > 0 && (
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-zinc-800 bg-[#0E0F12] p-1.5">
                {searchResults.map((hit) => (
                  <button
                    key={hit.imdbId}
                    type="button"
                    onClick={() => handleSelectMovie(hit)}
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-xs transition hover:bg-zinc-800"
                  >
                    {hit.proxiedPosterUrl && (
                      <img
                        src={hit.proxiedPosterUrl}
                        alt={hit.title}
                        referrerPolicy="no-referrer"
                        className="h-9 w-6 shrink-0 rounded object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-zinc-100">
                        {hit.title} {hit.year ? `(${hit.year})` : ''}
                      </div>
                      {hit.stars && (
                        <div className="truncate text-[10px] text-zinc-400">{hit.stars}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <input
              ref={videoInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              onChange={handleVideoUpload}
              className="hidden"
            />
            <input
              ref={imagesInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              onChange={handleImagesUpload}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                disabled={scanning}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F1641E] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{c.extractVideoBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => imagesInputRef.current?.click()}
                disabled={scanning}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-xs font-semibold text-zinc-100 transition hover:border-[#F1641E]"
              >
                <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{c.extractImagesBtn}</span>
              </button>
            </div>
            <p className="text-[11px] leading-snug text-zinc-500">{c.sourceHint}</p>

            {scanning && (
              <div className="space-y-2 rounded-lg border border-zinc-800 bg-[#0E0F12] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-zinc-200">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F1641E]" />
                    {c.samplingFrames}
                  </span>
                  <span className="font-mono tabular-nums text-zinc-400">
                    {scanProgress.current}/{scanProgress.total}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full bg-[#F1641E] transition-all"
                    style={{
                      width: `${
                        scanProgress.total > 0
                          ? Math.round((scanProgress.current / scanProgress.total) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    abortRef.current = true;
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
                >
                  <X className="h-3 w-3" />
                  {c.cancelScan}
                </button>
              </div>
            )}

            {scanError && <p className="text-[11px] text-rose-400">{scanError}</p>}

            {capturedFrames.length > 0 ? (
              <button
                type="button"
                onClick={() => setCapturedFrames([])}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-700/80 bg-[#0E0F12] py-2 text-xs font-medium text-zinc-300 hover:border-zinc-500"
              >
                <X className="h-3.5 w-3.5" />
                {c.resetDemoBtn} ({capturedFrames.length})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSeed((s) => s + 1)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-700/80 bg-[#0E0F12] py-2 text-xs font-medium text-zinc-300 hover:border-zinc-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {c.shuffleSeedBtn}
              </button>
            )}
          </section>

          {/* 2. Mosaic Grid & Layout */}
          <section className="space-y-3 px-5 py-4">
            <div className="text-xs font-semibold text-zinc-200">{c.mosaicSection}</div>

            <PosterSizeControls
              locale={locale}
              theme="dark"
              compact
              orientation={orientation}
              ratioId={ratioId}
              customWidthIn={customWidthIn}
              customHeightIn={customHeightIn}
              onOrientationChange={setOrientation}
              onRatioChange={setRatioId}
              onCustomSizeChange={(w, h) => {
                setCustomWidthIn(w);
                setCustomHeightIn(h);
              }}
              onDownloadPng={handleExportPng}
              onDownloadJpeg={handleExportJpeg}
              exporting={exporting}
              exportProgress={exportProgress}
            />

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                {c.gridDensityLabel}
              </label>
              <select
                value={densityId}
                onChange={(e) => setDensityId(e.target.value)}
                className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
              >
                {GRID_DENSITIES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                <span>{c.tileGapLabel}</span>
                <span className="font-mono tabular-nums text-zinc-200">{tileGap}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                step={1}
                value={tileGap}
                onChange={(e) => setTileGap(Number(e.target.value))}
                className="w-full accent-[#F1641E]"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between text-xs text-zinc-300">
              <span>{c.frameShowToggle}</span>
              <input
                type="checkbox"
                checked={showFrame}
                onChange={(e) => setShowFrame(e.target.checked)}
                className="h-4 w-4 accent-[#F1641E]"
              />
            </label>
          </section>

          {/* 3. Editorial Header Typography */}
          <section className="space-y-2.5 px-5 py-4">
            <div className="text-xs font-semibold text-zinc-200">{c.headerSection}</div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  {c.movieTitle}
                </label>
                <input
                  type="text"
                  value={titleText}
                  onChange={(e) => setTitleText(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  {c.releaseYear}
                </label>
                <input
                  type="text"
                  value={yearText}
                  onChange={(e) => setYearText(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 font-mono text-xs tabular-nums text-zinc-100 outline-none focus:border-[#F1641E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                  {c.directedBy}
                </label>
                <input
                  type="text"
                  value={directedBy}
                  onChange={(e) => setDirectedBy(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                  {c.duration}
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                  {c.starring}
                </label>
                <textarea
                  rows={4}
                  value={starring}
                  onChange={(e) => setStarring(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                  {c.writtenBy}
                </label>
                <textarea
                  rows={4}
                  value={writtenBy}
                  onChange={(e) => setWrittenBy(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                  {locale === 'tr' ? 'Yazı Tipi (191)' : locale === 'id' ? 'Font (191)' : 'Font Family (191)'}
                </label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                >
                  {UNIFIED_FONT_NAMES.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 4. Palette & Header Block Colors */}
          <section className="space-y-3 px-5 py-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
              <Palette className="h-3.5 w-3.5 text-[#F1641E]" />
              {c.themeSection}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {MOSAIC_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTheme(t)}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition ${
                    themeId === t.id
                      ? 'border-[#F1641E] bg-[#F1641E]/10 text-white'
                      : 'border-zinc-800 bg-[#0E0F12] text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-sm border border-zinc-600"
                    style={{ backgroundColor: t.headerBg }}
                  />
                  <span className="truncate">{t.label[locale] || t.label.en}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#0E0F12] px-2.5 py-1.5 text-[11px] text-zinc-300">
                <input
                  type="color"
                  value={headerBg}
                  onChange={(e) => {
                    setThemeId('custom');
                    setHeaderBg(e.target.value);
                  }}
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="truncate">{c.headerColorLabel}</span>
              </label>

              <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#0E0F12] px-2.5 py-1.5 text-[11px] text-zinc-300">
                <input
                  type="color"
                  value={outerBg}
                  onChange={(e) => {
                    setThemeId('custom');
                    setOuterBg(e.target.value);
                  }}
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="truncate">{c.outerColorLabel}</span>
              </label>
            </div>
          </section>
        </div>
      </aside>

      {/* Main Gallery Preview Stage */}
      <main className="flex flex-1 flex-col bg-[#0B0C0F]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-[#121318] px-6 py-3">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Film className="h-3.5 w-3.5 text-[#F1641E]" />
            <span>{titleText || 'INTERSTELLAR'}</span>
            {yearText && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{yearText}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {density.cols * density.rows} frames
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {capturedFrames.length > 0 ? c.realFramesBadge : c.demoFramesBadge}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void handleExportPng()}
            disabled={exporting}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? c.exporting : c.exportBtn}</span>
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto p-6 sm:p-10">
          <div
            className={`transition-all ${
              showFrame
                ? 'bg-[#171717] p-3.5 shadow-[0_28px_70px_rgba(0,0,0,0.85)] ring-1 ring-white/10 sm:p-5'
                : 'shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
            }`}
          >
            <canvas
              ref={canvasRef}
              data-poster-width-in={posterDims.widthIn}
              data-poster-height-in={posterDims.heightIn}
              className="block max-h-[75vh] max-w-full object-contain"
              style={{ width: 'auto', height: 'auto' }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Film,
  ImagePlus,
  Loader2,
  Palette,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useToolLocale } from '@/lib/i18n/tool-i18n';
import type { AppLocale } from '@/lib/types';
import {
  FILM_BARCODE_PRESETS,
  generateFilmStripesFromStops,
  type FilmBarcodePreset,
} from './palettes';

type Orientation = 'vertical' | 'horizontal';
type AspectKey = '3:4' | '2:3' | '4:5' | '5:7' | 'a-series';
type StripeStyle = 'slit' | 'solid' | 'gapped';

interface PaperTheme {
  id: string;
  label: Record<AppLocale, string>;
  paper: string;
  ink: string;
  muted: string;
}

const PAPER_THEMES: PaperTheme[] = [
  {
    id: 'archival-cream',
    label: { en: 'Archival Cream', tr: 'Müze Kremi', id: 'Krem Arsip' },
    paper: '#F4F2EC',
    ink: '#181817',
    muted: '#5C5A54',
  },
  {
    id: 'gallery-white',
    label: { en: 'Gallery White', tr: 'Galeri Beyazı', id: 'Putih Galeri' },
    paper: '#FFFFFF',
    ink: '#141414',
    muted: '#626262',
  },
  {
    id: 'cinema-noir',
    label: { en: 'Cinema Noir', tr: 'Sinema Siyahı', id: 'Hitam Sinema' },
    paper: '#111215',
    ink: '#F2EFE9',
    muted: '#9E9A90',
  },
  {
    id: 'warm-kraft',
    label: { en: 'Warm Kraft', tr: 'Sıcak Kraft', id: 'Kraft Hangat' },
    paper: '#EAE2D3',
    ink: '#1E1B18',
    muted: '#696056',
  },
];

const PRINT_RATIOS: Record<
  AspectKey,
  { label: string; short: number; long: number; exportShort: number; exportLong: number }
> = {
  '3:4': { label: '3:4 (18×24" / 12×16")', short: 1800, long: 2400, exportShort: 2700, exportLong: 3600 },
  '2:3': { label: '2:3 (16×24" / 24×36")', short: 1600, long: 2400, exportShort: 2400, exportLong: 3600 },
  '4:5': { label: '4:5 (16×20" / 8×10")', short: 1920, long: 2400, exportShort: 2400, exportLong: 3000 },
  '5:7': { label: '5:7 (5×7" / 50×70 cm)', short: 1714, long: 2400, exportShort: 2500, exportLong: 3500 },
  'a-series': { label: { toString: () => 'ISO A2/A3/A4' } as unknown as string, short: 1697, long: 2400, exportShort: 2480, exportLong: 3508 },
};
PRINT_RATIOS['a-series'].label = 'ISO A-Series (A2 / A3 / A4)';

const FONTS = [
  { id: 'Playfair Display', label: 'Playfair Display (Editorial Serif)' },
  { id: 'Cormorant Garamond', label: 'Cormorant Garamond (Museum Serif)' },
  { id: 'Cinzel', label: 'Cinzel (Cinema Display)' },
  { id: 'Oswald', label: 'Oswald (Condensed Sans)' },
  { id: 'Space Mono', label: 'Space Mono (Technical Mono)' },
  { id: 'Montserrat', label: 'Montserrat (Modern Clean)' },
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
    shuffleBtn: string;
    sourceSection: string;
    presetLabel: string;
    customFilmOption: string;
    searchPlaceholder: string;
    searchBtn: string;
    searching: string;
    extractVideoBtn: string;
    extractVideoHint: string;
    extractImageBtn: string;
    cancelScan: string;
    videoSampling: string;
    layoutSection: string;
    orientationLabel: string;
    vertical: string;
    horizontal: string;
    ratioLabel: string;
    stripeCountLabel: string;
    stripeStyleLabel: string;
    styleSlit: string;
    styleSolid: string;
    styleGapped: string;
    saturationLabel: string;
    contrastLabel: string;
    frameToggle: string;
    sprocketToggle: string;
    textSection: string;
    movieTitle: string;
    movieYear: string;
    directedBy: string;
    writtenBy: string;
    starring: string;
    musicBy: string;
    showCreditsToggle: string;
    fontLabel: string;
    themeSection: string;
    paperColor: string;
    inkColor: string;
    creditHeadings: {
      directedBy: string;
      writtenBy: string;
      starring: string;
      musicBy: string;
    };
    scanError: string;
    searchEmpty: string;
  }
> = {
  en: {
    studioTitle: 'Movie Barcode Poster Studio',
    studioSub: 'Extract chronological frame colors from any video or film into gallery wall art.',
    exportBtn: 'Export High-Res PNG',
    exporting: 'Rendering...',
    shuffleBtn: 'Shuffle Scene Rhythm',
    sourceSection: 'Film Source & Color Extraction',
    presetLabel: 'Curated Cinema Palettes',
    customFilmOption: 'Custom Extracted Colors',
    searchPlaceholder: 'Search IMDb movie (e.g. Interstellar)...',
    searchBtn: 'Search',
    searching: 'Searching...',
    extractVideoBtn: 'Extract From Video File',
    extractVideoHint: '100% browser-based MP4/WebM/MOV frame sampling (no file upload).',
    extractImageBtn: 'Sample From Image',
    cancelScan: 'Cancel',
    videoSampling: 'Sampling frames',
    layoutSection: 'Orientation & Barcode Aesthetics',
    orientationLabel: 'Poster Orientation',
    vertical: 'Vertical',
    horizontal: 'Horizontal',
    ratioLabel: 'Print Ratio',
    stripeCountLabel: 'Color Stripes',
    stripeStyleLabel: 'Stripe Texture',
    styleSlit: 'Film Slit Depth',
    styleSolid: 'Solid Crisp Bars',
    styleGapped: 'Gapped Slats',
    saturationLabel: 'Color Vibrancy',
    contrastLabel: 'Contrast',
    frameToggle: 'Show Gallery Frame Preview',
    sprocketToggle: 'Film Sprocket Strip Header',
    textSection: 'Movie Typography & Credits',
    movieTitle: 'Movie Title',
    movieYear: 'Release Year',
    directedBy: 'Directed By',
    writtenBy: 'Written By',
    starring: 'Starring',
    musicBy: 'Music By',
    showCreditsToggle: 'Display 4-Column Credits Row',
    fontLabel: 'Display Font',
    themeSection: 'Paper & Ink Style',
    paperColor: 'Paper Background',
    inkColor: 'Text Ink',
    creditHeadings: {
      directedBy: 'DIRECTED BY',
      writtenBy: 'WRITTEN BY',
      starring: 'STARRING',
      musicBy: 'MUSIC BY',
    },
    scanError: 'Could not read video frames. Try another MP4/WebM file.',
    searchEmpty: 'No matching movies found.',
  },
  tr: {
    studioTitle: 'Film Barkodu (Movie Barcode) Stüdyosu',
    studioSub: 'Herhangi bir film veya videonun tüm sahnelerini kronolojik renk barkodu posterine dönüştürün.',
    exportBtn: 'Yüksek Çözünürlüklü PNG İndir',
    exporting: 'Hazırlanıyor...',
    shuffleBtn: 'Sahne Ritmini Yenile',
    sourceSection: 'Film Kaynağı & Renk Çıkarımı',
    presetLabel: 'Hazır Sinema Paletleri',
    customFilmOption: 'Videodan / Görselden Çıkarılan',
    searchPlaceholder: 'Film ara (ör. Interstellar, Dune)...',
    searchBtn: 'Ara',
    searching: 'Aranıyor...',
    extractVideoBtn: 'Video Dosyasından Oluştur',
    extractVideoHint: 'MP4/WebM/MOV kareleri tarayıcınızda anında işlenir (sunucuya yüklenmez).',
    extractImageBtn: 'Görselden Örnekle',
    cancelScan: 'İptal',
    videoSampling: 'Kareler örnekleniyor',
    layoutSection: 'Yönelim & Barkod Görünümü',
    orientationLabel: 'Poster Yönü',
    vertical: 'Dikey (Vertical)',
    horizontal: 'Yatay (Horizontal)',
    ratioLabel: 'Baskı Oranı',
    stripeCountLabel: 'Renk Şeridi Sayısı',
    stripeStyleLabel: 'Şerit Dokusu',
    styleSlit: 'Gerçek Kare Derinliği',
    styleSolid: 'Düz Keskin Şeritler',
    styleGapped: 'Aralıklı Çizgiler',
    saturationLabel: 'Renk Canlılığı',
    contrastLabel: 'Kontrast',
    frameToggle: 'Siyah Çerçeve Önizlemesi',
    sprocketToggle: 'Üst Film Şeridi Detayı',
    textSection: 'Başlık & Künye Bilgileri',
    movieTitle: 'Film Adı',
    movieYear: 'Yıl',
    directedBy: 'Yönetmen (Directed By)',
    writtenBy: 'Senaryo (Written By)',
    starring: 'Oyuncular (Starring)',
    musicBy: 'Müzik (Music By)',
    showCreditsToggle: 'Alt 4 Sütun Künyeyi Göster',
    fontLabel: 'Başlık Yazı Tipi',
    themeSection: 'Kağıt & Mürekkep Teması',
    paperColor: 'Kağıt Rengi',
    inkColor: 'Yazı Rengi',
    creditHeadings: {
      directedBy: 'DIRECTED BY',
      writtenBy: 'WRITTEN BY',
      starring: 'STARRING',
      musicBy: 'MUSIC BY',
    },
    scanError: 'Video kareleri okunamadı. Başka bir MP4/WebM dosyası deneyin.',
    searchEmpty: 'Eşleşen film bulunamadı.',
  },
  id: {
    studioTitle: 'Studio Poster Movie Barcode',
    studioSub: 'Ekstrak warna kronologis setiap adegan film atau video menjadi poster seni galeri.',
    exportBtn: 'Unduh PNG Resolusi Tinggi',
    exporting: 'Memproses...',
    shuffleBtn: 'Acak Ritme Adegan',
    sourceSection: 'Sumber Film & Ekstraksi Warna',
    presetLabel: 'Palet Sinema Kurasi',
    customFilmOption: 'Warna Ekstraksi Kustom',
    searchPlaceholder: 'Cari film IMDb (mis. Interstellar)...',
    searchBtn: 'Cari',
    searching: 'Mencari...',
    extractVideoBtn: 'Ekstrak dari File Video',
    extractVideoHint: 'Pengambilan frame MP4/WebM/MOV 100% di browser tanpa unggah server.',
    extractImageBtn: 'Sampel dari Gambar',
    cancelScan: 'Batal',
    videoSampling: 'Memindai frame',
    layoutSection: 'Orientasi & Estetika Barcode',
    orientationLabel: 'Orientasi Poster',
    vertical: 'Vertikal',
    horizontal: 'Horizontal',
    ratioLabel: 'Rasio Cetak',
    stripeCountLabel: 'Jumlah Garis Warna',
    stripeStyleLabel: 'Tekstur Garis',
    styleSlit: 'Gradasi Frame Film',
    styleSolid: 'Garis Solid Tajam',
    styleGapped: 'Garis Berjarak',
    saturationLabel: 'Saturasi Warna',
    contrastLabel: 'Kontras',
    frameToggle: 'Tampilkan Bingkai Galeri',
    sprocketToggle: 'Strip Lubang Film Atas',
    textSection: 'Tipografi & Kredit Film',
    movieTitle: 'Judul Film',
    movieYear: 'Tahun Rilis',
    directedBy: 'Sutradara',
    writtenBy: 'Penulis',
    starring: 'Pemeran',
    musicBy: 'Musik',
    showCreditsToggle: 'Tampilkan 4 Kolom Kredit',
    fontLabel: 'Font Judul',
    themeSection: 'Tema Kertas & Tinta',
    paperColor: 'Warna Kertas',
    inkColor: 'Warna Tinta',
    creditHeadings: {
      directedBy: 'DIRECTED BY',
      writtenBy: 'WRITTEN BY',
      starring: 'STARRING',
      musicBy: 'MUSIC BY',
    },
    scanError: 'Gagal membaca frame video. Coba file MP4/WebM lain.',
    searchEmpty: 'Tidak ada film yang cocok.',
  },
};

function adjustHexColor(hex: string, satFactor: number, contrastFactor: number): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return hex;

  let r = ((n >> 16) & 255) / 255;
  let g = ((n >> 8) & 255) / 255;
  let b = (n & 255) / 255;

  // Contrast around 0.5
  r = (r - 0.5) * contrastFactor + 0.5;
  g = (g - 0.5) * contrastFactor + 0.5;
  b = (b - 0.5) * contrastFactor + 0.5;

  // Saturation around luminance
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  r = lum + (r - lum) * satFactor;
  g = lum + (g - lum) * satFactor;
  b = lum + (b - lum) * satFactor;

  const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return (
    '#' +
    [toByte(r), toByte(g), toByte(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function sampleBandsFromCanvas(ctx: CanvasRenderingContext2D, w: number, h: number): string[] {
  const data = ctx.getImageData(0, 0, w, h).data;
  const bands = 5;
  const bandHeight = Math.max(1, Math.floor(h / bands));
  const out: string[] = [];

  for (let b = 0; b < bands; b++) {
    const yStart = b * bandHeight;
    const yEnd = b === bands - 1 ? h : (b + 1) * bandHeight;
    let r = 0;
    let g = 0;
    let bl = 0;
    let count = 0;
    for (let y = yStart; y < yEnd; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        r += data[idx];
        g += data[idx + 1];
        bl += data[idx + 2];
        count++;
      }
    }
    if (count > 0) {
      out.push(rgbToHex(r / count, g / count, bl / count));
    } else {
      out.push('#1a1a1a');
    }
  }
  return out;
}

export default function MovieBarcodeCreator() {
  const locale = useToolLocale();
  const c = COPY[locale] || COPY.en;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const abortScanRef = useRef(false);

  const initialPreset = FILM_BARCODE_PRESETS[0];

  const [presetId, setPresetId] = useState<string>(initialPreset.id);
  const [seed, setSeed] = useState<number>(1);
  const [customStripes, setCustomStripes] = useState<string[][] | null>(null);

  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [aspectKey, setAspectKey] = useState<AspectKey>('3:4');
  const [stripeCount, setStripeCount] = useState<number>(220);
  const [stripeStyle, setStripeStyle] = useState<StripeStyle>('slit');
  const [saturation, setSaturation] = useState<number>(1.05);
  const [contrast, setContrast] = useState<number>(1.05);
  const [showFrame, setShowFrame] = useState<boolean>(true);
  const [showSprockets, setShowSprockets] = useState<boolean>(false);

  const [titleText, setTitleText] = useState<string>(initialPreset.title);
  const [yearText, setYearText] = useState<string>(initialPreset.year);
  const [directedBy, setDirectedBy] = useState<string>(initialPreset.directedBy);
  const [writtenBy, setWrittenBy] = useState<string>(initialPreset.writtenBy);
  const [starring, setStarring] = useState<string>(initialPreset.starring);
  const [musicBy, setMusicBy] = useState<string>(initialPreset.musicBy);
  const [showCredits, setShowCredits] = useState<boolean>(true);
  const [fontFamily, setFontFamily] = useState<string>('Playfair Display');

  const [themeId, setThemeId] = useState<string>('archival-cream');
  const [paperColor, setPaperColor] = useState<string>('#F4F2EC');
  const [inkColor, setInkColor] = useState<string>('#181817');
  const [mutedColor, setMutedColor] = useState<string>('#5C5A54');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchingImdb, setSearchingImdb] = useState(false);
  const [searchResults, setSearchResults] = useState<ImdbSearchHit[]>([]);
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);

  const [scanningVideo, setScanningVideo] = useState(false);
  const [scanProgress, setScanProgress] = useState<{ current: number; total: number }>({
    current: 0,
    total: 0,
  });
  const [scanError, setScanError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Load editorial & cinema Google Fonts cleanly for canvas typography
  useEffect(() => {
    const id = 'podsypro-movie-barcode-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Cormorant+Garamond:wght@500;600;700&family=Montserrat:wght@400;600;700&family=Oswald:wght@400;500;700&family=Playfair+Display:wght@500;600;700&family=Space+Mono:wght@400;700&display=swap';
    document.head.appendChild(link);
  }, []);

  const activePreset = useMemo<FilmBarcodePreset | null>(
    () => FILM_BARCODE_PRESETS.find((p) => p.id === presetId) || null,
    [presetId]
  );

  const rawStripes = useMemo<string[][]>(() => {
    if (customStripes && customStripes.length > 0) {
      // Resample customStripes smoothly to requested stripeCount
      const out: string[][] = [];
      for (let i = 0; i < stripeCount; i++) {
        const srcIdx = Math.min(
          customStripes.length - 1,
          Math.floor((i / Math.max(1, stripeCount)) * customStripes.length)
        );
        out.push(customStripes[srcIdx]);
      }
      return out;
    }
    const stops = activePreset?.stops || FILM_BARCODE_PRESETS[0].stops;
    return generateFilmStripesFromStops(stops, stripeCount, seed);
  }, [customStripes, activePreset, stripeCount, seed]);

  const gradedStripes = useMemo<string[][]>(() => {
    if (Math.abs(saturation - 1) < 0.01 && Math.abs(contrast - 1) < 0.01) {
      return rawStripes;
    }
    return rawStripes.map((bands) =>
      bands.map((hex) => adjustHexColor(hex, saturation, contrast))
    );
  }, [rawStripes, saturation, contrast]);

  const renderPosterToCanvas = useCallback(
    (canvas: HTMLCanvasElement, targetWidth: number, targetHeight: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const W = targetWidth;
      const H = targetHeight;
      const isHoriz = orientation === 'horizontal';

      // 1. Archival Paper Background
      ctx.fillStyle = paperColor;
      ctx.fillRect(0, 0, W, H);

      // Subtle paper fiber grain overlay (deterministic tiny specks)
      ctx.save();
      ctx.globalAlpha = 0.025;
      ctx.fillStyle = inkColor;
      const step = Math.max(8, Math.round(W / 180));
      for (let gx = 0; gx < W; gx += step * 2) {
        for (let gy = 0; gy < H; gy += step * 2) {
          if (((gx * 13 + gy * 7) % 19) === 0) {
            ctx.fillRect(gx, gy, 1.5, 1.5);
          }
        }
      }
      ctx.restore();

      const padX = Math.round(W * (isHoriz ? 0.055 : 0.068));
      const padTop = Math.round(H * (isHoriz ? 0.068 : 0.056));
      const footerH = Math.round(H * (isHoriz ? (showCredits ? 0.21 : 0.12) : showCredits ? 0.175 : 0.1));

      // Optional Film Sprocket Header (educational/editorial touch from screenshot 1)
      let barcodeTop = padTop;
      if (showSprockets) {
        const sprocketH = Math.round(H * 0.048);
        ctx.fillStyle = '#141414';
        ctx.fillRect(padX, barcodeTop, W - padX * 2, sprocketH);

        const holeW = Math.max(6, Math.round(sprocketH * 0.24));
        const holeH = Math.max(4, Math.round(sprocketH * 0.17));
        const pitch = holeW * 1.9;
        ctx.fillStyle = paperColor;
        for (let sx = padX + holeW * 0.6; sx < W - padX - holeW; sx += pitch) {
          ctx.fillRect(sx, barcodeTop + Math.round(sprocketH * 0.14), holeW, holeH);
          ctx.fillRect(
            sx,
            barcodeTop + sprocketH - holeH - Math.round(sprocketH * 0.14),
            holeW,
            holeH
          );
        }

        // Miniature frame preview thumbnails inside sprocket strip
        const frameCount = 9;
        const innerPad = Math.round((W - padX * 2) / frameCount);
        const frameTop = barcodeTop + Math.round(sprocketH * 0.36);
        const frameHeight = Math.round(sprocketH * 0.28);
        for (let fi = 0; fi < frameCount; fi++) {
          const sampleIdx = Math.min(
            gradedStripes.length - 1,
            Math.floor(((fi + 0.5) / frameCount) * gradedStripes.length)
          );
          const col = gradedStripes[sampleIdx]?.[2] || '#4a4032';
          ctx.fillStyle = col;
          ctx.fillRect(padX + fi * innerPad + 6, frameTop, innerPad - 12, frameHeight);
        }
        barcodeTop += sprocketH + Math.round(H * 0.014);
      }

      const barcodeW = W - padX * 2;
      const barcodeH = Math.max(120, H - barcodeTop - footerH - Math.round(H * 0.032));

      // 2. Crisp Movie Color Barcode Stripes
      const count = Math.max(1, gradedStripes.length);
      const exactStep = barcodeW / count;
      const gap = stripeStyle === 'gapped' ? Math.max(1, exactStep * 0.16) : 0;

      for (let i = 0; i < count; i++) {
        const x = padX + i * exactStep;
        const drawW =
          stripeStyle === 'gapped'
            ? Math.max(1, exactStep - gap)
            : Math.ceil(exactStep + 0.6); // Slight 0.6px overlap eliminates subpixel hairline seams

        const bands = gradedStripes[i];
        if (stripeStyle === 'solid' || bands.length < 2) {
          ctx.fillStyle = bands[2] || bands[0] || '#1c1a16';
          ctx.fillRect(x, barcodeTop, drawW, barcodeH);
        } else {
          const grad = ctx.createLinearGradient(0, barcodeTop, 0, barcodeTop + barcodeH);
          const stopsCount = bands.length;
          for (let b = 0; b < stopsCount; b++) {
            grad.addColorStop(b / (stopsCount - 1), bands[b]);
          }
          ctx.fillStyle = grad;
          ctx.fillRect(x, barcodeTop, drawW, barcodeH);
        }
      }

      // Subtle inner museum border around barcode
      ctx.strokeStyle = inkColor;
      ctx.globalAlpha = 0.08;
      ctx.lineWidth = Math.max(1, W * 0.0008);
      ctx.strokeRect(padX, barcodeTop, barcodeW, barcodeH);
      ctx.globalAlpha = 1;

      // 3. Editorial Footer Typography (Matching Screenshot 2)
      const titleY = barcodeTop + barcodeH + Math.round(H * (isHoriz ? 0.072 : 0.056));
      const baseTitleSize = Math.round(W * (isHoriz ? 0.034 : 0.044));
      const cleanTitle = (titleText || 'ANY MOVIE').toUpperCase();

      ctx.fillStyle = inkColor;
      ctx.textBaseline = 'alphabetic';

      // Fit year on right
      const yearStr = (yearText || '').trim().toUpperCase();
      ctx.font = `500 ${Math.round(baseTitleSize * 0.88)}px "${fontFamily}", Georgia, serif`;
      ctx.textAlign = 'right';
      const yearWidth = yearStr ? ctx.measureText(yearStr).width : 0;
      if (yearStr) {
        ctx.fillText(yearStr, W - padX, titleY);
      }

      // Fit title on left without colliding with Year
      const maxTitleWidth = barcodeW - yearWidth - (yearStr ? Math.round(W * 0.035) : 0);
      let fittedTitleSize = baseTitleSize;
      ctx.textAlign = 'left';
      while (fittedTitleSize > Math.round(baseTitleSize * 0.48)) {
        ctx.font = `600 ${fittedTitleSize}px "${fontFamily}", Georgia, serif`;
        if (ctx.measureText(cleanTitle).width <= maxTitleWidth) break;
        fittedTitleSize -= 2;
      }
      ctx.fillText(cleanTitle, padX, titleY);

      if (showCredits) {
        // Subtle hairline divider under Title + Year
        const ruleY = titleY + Math.round(H * 0.015);
        ctx.strokeStyle = inkColor;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = Math.max(1, W * 0.0008);
        ctx.beginPath();
        ctx.moveTo(padX, ruleY);
        ctx.lineTo(W - padX, ruleY);
        ctx.stroke();
        ctx.globalAlpha = 1;

        const creditsY = ruleY + Math.round(H * (isHoriz ? 0.026 : 0.021));
        const labelSize = Math.max(10, Math.round(W * (isHoriz ? 0.0095 : 0.0115)));
        const valueSize = Math.max(11, Math.round(W * (isHoriz ? 0.011 : 0.013)));
        const colW = barcodeW / 4;

        const columns = [
          { label: c.creditHeadings.directedBy, value: directedBy },
          { label: c.creditHeadings.writtenBy, value: writtenBy },
          { label: c.creditHeadings.starring, value: starring },
          { label: c.creditHeadings.musicBy, value: musicBy },
        ];

        columns.forEach((col, idx) => {
          const cx = padX + idx * colW;
          const maxColW = colW - Math.round(W * 0.018);

          ctx.fillStyle = mutedColor;
          ctx.font = `600 ${labelSize}px "Montserrat", sans-serif`;
          ctx.fillText(col.label, cx, creditsY);

          ctx.fillStyle = inkColor;
          ctx.font = `600 ${valueSize}px "Montserrat", sans-serif`;

          // Wrap credit lines cleanly up to 3 lines
          const words = (col.value || '—').toUpperCase().split(/\s+/);
          let line = '';
          let lineY = creditsY + Math.round(valueSize * 1.45);
          let lineNum = 0;

          for (const word of words) {
            const test = line ? `${line} ${word}` : word;
            if (ctx.measureText(test).width > maxColW && line) {
              ctx.fillText(line, cx, lineY);
              line = word;
              lineY += Math.round(valueSize * 1.32);
              lineNum++;
              if (lineNum >= 2) break;
            } else {
              line = test;
            }
          }
          if (line && lineNum < 3) {
            ctx.fillText(line, cx, lineY);
          }
        });
      }
    },
    [
      orientation,
      paperColor,
      inkColor,
      mutedColor,
      showSprockets,
      gradedStripes,
      stripeStyle,
      showCredits,
      titleText,
      yearText,
      fontFamily,
      c.creditHeadings,
      directedBy,
      writtenBy,
      starring,
      musicBy,
    ]
  );

  // Re-render preview canvas cleanly whenever design state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = PRINT_RATIOS[aspectKey];
    const w = orientation === 'horizontal' ? ratio.long : ratio.short;
    const h = orientation === 'horizontal' ? ratio.short : ratio.long;
    renderPosterToCanvas(canvas, w, h);
  }, [aspectKey, orientation, renderPosterToCanvas]);

  const applyPreset = (id: string) => {
    const preset = FILM_BARCODE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(preset.id);
    setCustomStripes(null);
    setTitleText(preset.title);
    setYearText(preset.year);
    setDirectedBy(preset.directedBy);
    setWrittenBy(preset.writtenBy);
    setStarring(preset.starring);
    setMusicBy(preset.musicBy);
  };

  const selectTheme = (theme: PaperTheme) => {
    setThemeId(theme.id);
    setPaperColor(theme.paper);
    setInkColor(theme.ink);
    setMutedColor(theme.muted);
  };

  // IMDb movie search + automatic poster palette sampling
  async function handleImdbSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchingImdb(true);
    setSearchFeedback(null);
    try {
      const res = await fetch(`/api/tools/imdb/search?q=${encodeURIComponent(q)}`, {
        cache: 'no-store',
      });
      const json = (await res.json()) as { results?: ImdbSearchHit[] };
      const list = Array.isArray(json.results) ? json.results.slice(0, 6) : [];
      setSearchResults(list);
      if (list.length === 0) {
        setSearchFeedback(c.searchEmpty);
      }
    } catch {
      setSearchFeedback(c.searchEmpty);
    } finally {
      setSearchingImdb(false);
    }
  }

  async function sampleFromImageSrc(imgSrc: string, fillStripes: boolean) {
    return new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const sampleCount = 120;
          const off = document.createElement('canvas');
          off.width = sampleCount;
          off.height = 40;
          const ctx = off.getContext('2d');
          if (!ctx) {
            reject(new Error('No context'));
            return;
          }
          ctx.drawImage(img, 0, 0, sampleCount, 40);
          if (fillStripes) {
            const extracted: string[][] = [];
            for (let x = 0; x < sampleCount; x++) {
              const colCtx = document.createElement('canvas');
              colCtx.width = 1;
              colCtx.height = 40;
              const cCtx = colCtx.getContext('2d');
              if (cCtx) {
                cCtx.drawImage(off, x, 0, 1, 40, 0, 0, 1, 40);
                extracted.push(sampleBandsFromCanvas(cCtx, 1, 40));
              }
            }
            if (extracted.length > 0) {
              setPresetId('custom');
              setCustomStripes(extracted);
            }
          }
          resolve();
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = imgSrc;
    });
  }

  async function handleSelectImdbMovie(hit: ImdbSearchHit) {
    setTitleText(hit.title.toUpperCase());
    setYearText(hit.year || '');
    if (hit.stars) {
      setStarring(hit.stars.replace(/,/g, ' · ').toUpperCase());
    }
    setSearchResults([]);
    setSearchFeedback(null);

    // Check if matches curated cinema preset first
    const matchedPreset = FILM_BARCODE_PRESETS.find(
      (p) => p.title.toLowerCase() === hit.title.toLowerCase()
    );
    if (matchedPreset) {
      applyPreset(matchedPreset.id);
      return;
    }

    if (hit.proxiedPosterUrl) {
      try {
        await sampleFromImageSrc(hit.proxiedPosterUrl, true);
      } catch {
        // Keep current palette if poster sampling fails
      }
    }
  }

  // Real Browser Video Frame Extractor
  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanError(null);
    abortScanRef.current = false;
    setScanningVideo(true);

    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Unsupported video format'));
        video.src = objectUrl;
      });

      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0.2) {
        throw new Error('Invalid duration');
      }

      // Clean filename into default movie title if user hasn't customized
      const guessedTitle = file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[._-]+/g, ' ')
        .replace(/\b(1080p|720p|2160p|4k|bluray|webrip|x264|x265|hevc)\b/gi, '')
        .trim();
      if (guessedTitle) {
        setTitleText(guessedTitle.toUpperCase());
      }

      const samplesTotal = Math.min(260, Math.max(80, stripeCount));
      setScanProgress({ current: 0, total: samplesTotal });

      const sampleW = 48;
      const sampleH = 30;
      const off = document.createElement('canvas');
      off.width = sampleW;
      off.height = sampleH;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas unsupported');

      const extracted: string[][] = [];

      for (let i = 0; i < samplesTotal; i++) {
        if (abortScanRef.current) break;

        const targetTime = Math.min(
          duration - 0.05,
          Math.max(0.05, duration * (0.015 + (0.97 * i) / Math.max(1, samplesTotal - 1)))
        );

        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked, { once: true });
          video.currentTime = targetTime;
        });

        ctx.drawImage(video, 0, 0, sampleW, sampleH);
        extracted.push(sampleBandsFromCanvas(ctx, sampleW, sampleH));
        if (i % 5 === 0 || i === samplesTotal - 1) {
          setScanProgress({ current: i + 1, total: samplesTotal });
        }
      }

      if (!abortScanRef.current && extracted.length > 0) {
        setPresetId('custom');
        setCustomStripes(extracted);
      }
    } catch {
      setScanError(c.scanError);
    } finally {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
      setScanningVideo(false);
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        try {
          await sampleFromImageSrc(reader.result, true);
        } catch {
          setScanError(c.scanError);
        }
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleExportPng() {
    setExporting(true);
    try {
      const ratio = PRINT_RATIOS[aspectKey];
      const exportW = orientation === 'horizontal' ? ratio.exportLong : ratio.exportShort;
      const exportH = orientation === 'horizontal' ? ratio.exportShort : ratio.exportLong;

      const exportCanvas = document.createElement('canvas');
      renderPosterToCanvas(exportCanvas, exportW, exportH);

      const url = exportCanvas.toDataURL('image/png', 1.0);
      const a = document.createElement('a');
      const cleanName =
        (titleText || 'movie-barcode')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'movie-barcode';
      a.href = url;
      a.download = `${cleanName}-barcode-${orientation}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-112px)] flex-col bg-[#0E0F12] text-zinc-100 lg:flex-row">
      {/* Left Studio Control Sidebar */}
      <aside className="w-full shrink-0 border-b border-zinc-800 bg-[#14151A] lg:max-h-[calc(100vh-112px)] lg:w-[360px] lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Film className="h-4 w-4 text-[#F1641E]" />
            <h2 className="text-sm font-bold tracking-tight text-white">{c.studioTitle}</h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">{c.studioSub}</p>
        </div>

        <div className="divide-y divide-zinc-800/80">
          {/* 1. Source & Extraction */}
          <section className="space-y-3 px-5 py-4">
            <div className="text-xs font-semibold text-zinc-200">{c.sourceSection}</div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                {c.presetLabel}
              </label>
              <select
                value={presetId}
                onChange={(e) => {
                  if (e.target.value !== 'custom') applyPreset(e.target.value);
                }}
                className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-3 py-2 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
              >
                {presetId === 'custom' && <option value="custom">{c.customFilmOption}</option>}
                {FILM_BARCODE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.year})
                  </option>
                ))}
              </select>
            </div>

            {/* IMDb Lookup */}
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
                disabled={searchingImdb}
                className="shrink-0 whitespace-nowrap rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-100 transition hover:border-[#F1641E] disabled:opacity-60"
              >
                {searchingImdb ? c.searching : c.searchBtn}
              </button>
            </form>

            {searchFeedback && (
              <p className="text-[11px] text-amber-400">{searchFeedback}</p>
            )}

            {searchResults.length > 0 && (
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-zinc-800 bg-[#0E0F12] p-1.5">
                {searchResults.map((hit) => (
                  <button
                    key={hit.imdbId}
                    type="button"
                    onClick={() => void handleSelectImdbMovie(hit)}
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

            {/* Video & Image Sampling */}
            <input
              ref={videoInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              onChange={handleVideoUpload}
              className="hidden"
            />
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                disabled={scanningVideo}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F1641E] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{c.extractVideoBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={scanningVideo}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-xs font-semibold text-zinc-100 transition hover:border-[#F1641E]"
              >
                <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{c.extractImageBtn}</span>
              </button>
            </div>
            <p className="text-[11px] leading-snug text-zinc-500">{c.extractVideoHint}</p>

            {scanningVideo && (
              <div className="space-y-2 rounded-lg border border-zinc-800 bg-[#0E0F12] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-zinc-200">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F1641E]" />
                    {c.videoSampling}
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
                    abortScanRef.current = true;
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-white"
                >
                  <X className="h-3 w-3" />
                  {c.cancelScan}
                </button>
              </div>
            )}

            {scanError && <p className="text-[11px] text-rose-400">{scanError}</p>}

            {!customStripes && (
              <button
                type="button"
                onClick={() => setSeed((s) => s + 1)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-700/80 bg-[#0E0F12] py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {c.shuffleBtn}
              </button>
            )}
          </section>

          {/* 2. Orientation & Barcode Controls */}
          <section className="space-y-3 px-5 py-4">
            <div className="text-xs font-semibold text-zinc-200">{c.layoutSection}</div>

            <div>
              <span className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                {c.orientationLabel}
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0E0F12] p-1">
                <button
                  type="button"
                  onClick={() => setOrientation('vertical')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    orientation === 'vertical'
                      ? 'bg-zinc-800 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {c.vertical}
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('horizontal')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    orientation === 'horizontal'
                      ? 'bg-zinc-800 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {c.horizontal}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  {c.ratioLabel}
                </label>
                <select
                  value={aspectKey}
                  onChange={(e) => setAspectKey(e.target.value as AspectKey)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                >
                  {(Object.keys(PRINT_RATIOS) as AspectKey[]).map((key) => (
                    <option key={key} value={key}>
                      {PRINT_RATIOS[key].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  {c.stripeStyleLabel}
                </label>
                <select
                  value={stripeStyle}
                  onChange={(e) => setStripeStyle(e.target.value as StripeStyle)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                >
                  <option value="slit">{c.styleSlit}</option>
                  <option value="solid">{c.styleSolid}</option>
                  <option value="gapped">{c.styleGapped}</option>
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                <span>{c.stripeCountLabel}</span>
                <span className="font-mono tabular-nums text-zinc-200">{stripeCount}</span>
              </div>
              <input
                type="range"
                min={80}
                max={480}
                step={10}
                value={stripeCount}
                onChange={(e) => setStripeCount(Number(e.target.value))}
                className="w-full accent-[#F1641E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>{c.saturationLabel}</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    {Math.round(saturation * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.6}
                  step={0.05}
                  value={saturation}
                  onChange={(e) => setSaturation(Number(e.target.value))}
                  className="w-full accent-[#F1641E]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>{c.contrastLabel}</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    {Math.round(contrast * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.5}
                  step={0.05}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-[#F1641E]"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex cursor-pointer items-center justify-between text-xs text-zinc-300">
                <span>{c.frameToggle}</span>
                <input
                  type="checkbox"
                  checked={showFrame}
                  onChange={(e) => setShowFrame(e.target.checked)}
                  className="h-4 w-4 accent-[#F1641E]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-xs text-zinc-300">
                <span>{c.sprocketToggle}</span>
                <input
                  type="checkbox"
                  checked={showSprockets}
                  onChange={(e) => setShowSprockets(e.target.checked)}
                  className="h-4 w-4 accent-[#F1641E]"
                />
              </label>
            </div>
          </section>

          {/* 3. Movie Title & Credits */}
          <section className="space-y-2.5 px-5 py-4">
            <div className="text-xs font-semibold text-zinc-200">{c.textSection}</div>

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
                  {c.movieYear}
                </label>
                <input
                  type="text"
                  value={yearText}
                  onChange={(e) => setYearText(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 font-mono text-xs tabular-nums text-zinc-100 outline-none focus:border-[#F1641E]"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between pt-1 text-xs text-zinc-300">
              <span>{c.showCreditsToggle}</span>
              <input
                type="checkbox"
                checked={showCredits}
                onChange={(e) => setShowCredits(e.target.checked)}
                className="h-4 w-4 accent-[#F1641E]"
              />
            </label>

            {showCredits && (
              <div className="grid grid-cols-2 gap-2 pt-1">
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
                    {c.writtenBy}
                  </label>
                  <input
                    type="text"
                    value={writtenBy}
                    onChange={(e) => setWrittenBy(e.target.value)}
                    className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                    {c.starring}
                  </label>
                  <input
                    type="text"
                    value={starring}
                    onChange={(e) => setStarring(e.target.value)}
                    className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                    {c.musicBy}
                  </label>
                  <input
                    type="text"
                    value={musicBy}
                    onChange={(e) => setMusicBy(e.target.value)}
                    className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                {c.fontLabel}
              </label>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className="w-full rounded-lg border border-zinc-700/80 bg-[#0E0F12] px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-[#F1641E]"
              >
                {FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* 4. Paper & Ink Themes */}
          <section className="space-y-3 px-5 py-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
              <Palette className="h-3.5 w-3.5 text-[#F1641E]" />
              {c.themeSection}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {PAPER_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTheme(t)}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition ${
                    themeId === t.id
                      ? 'border-[#F1641E] bg-[#F1641E]/10 text-white'
                      : 'border-zinc-800 bg-[#0E0F12] text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-sm border border-zinc-600"
                    style={{ backgroundColor: t.paper }}
                  />
                  <span className="truncate">{t.label[locale] || t.label.en}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#0E0F12] px-2.5 py-1.5 text-[11px] text-zinc-300">
                <input
                  type="color"
                  value={paperColor}
                  onChange={(e) => {
                    setThemeId('custom');
                    setPaperColor(e.target.value);
                  }}
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="truncate">{c.paperColor}</span>
              </label>

              <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#0E0F12] px-2.5 py-1.5 text-[11px] text-zinc-300">
                <input
                  type="color"
                  value={inkColor}
                  onChange={(e) => {
                    setThemeId('custom');
                    setInkColor(e.target.value);
                  }}
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="truncate">{c.inkColor}</span>
              </label>
            </div>
          </section>
        </div>
      </aside>

      {/* Main Gallery Preview Stage */}
      <main className="flex flex-1 flex-col bg-[#0B0C0F]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-[#121318] px-6 py-3">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
            <span>{titleText || 'ANY MOVIE'}</span>
            {yearText && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{yearText}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{stripeCount} stripes</span>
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
              className="block max-h-[72vh] max-w-full object-contain"
              style={{ width: 'auto', height: 'auto' }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

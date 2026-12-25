import type {
  StudioBorderShadow,
  StudioContentState,
  StudioDocument,
  StudioFilters,
  StudioFrameStyle,
  StudioIconKind,
  StudioShapeKind,
  StudioSlot,
} from './studio-types';

export interface StudioPalettePreset {
  id: string;
  name: string;
  colors: [string, string, string, string, string];
  outerBg: string;
  paper: string;
  ink: string;
  accent: string;
}

export const STUDIO_PALETTE_PRESETS: StudioPalettePreset[] = [
  {
    id: 'editorial-cream',
    name: 'Editorial Cream',
    colors: ['#F7F4EE', '#EAE2D3', '#23201C', '#8B5E3C', '#C4A482'],
    outerBg: '#F4F1EA',
    paper: '#FFFDF8',
    ink: '#1E1B18',
    accent: '#9A5B36',
  },
  {
    id: 'midnight-gold',
    name: 'Midnight Gold',
    colors: ['#0F141E', '#1C2536', '#F4F1E8', '#D4A853', '#6E7D96'],
    outerBg: '#0E131D',
    paper: '#161D2B',
    ink: '#F4F1E8',
    accent: '#D4A853',
  },
  {
    id: 'podsy-studio',
    name: 'Studio Charcoal',
    colors: ['#141417', '#232329', '#F5F5F5', '#F1641E', '#A1A1AA'],
    outerBg: '#111114',
    paper: '#18181D',
    ink: '#F5F5F5',
    accent: '#F1641E',
  },
  {
    id: 'gallery-mono',
    name: 'Gallery Mono',
    colors: ['#FFFFFF', '#F4F4F5', '#111111', '#52525B', '#A1A1AA'],
    outerBg: '#F8F8F8',
    paper: '#FFFFFF',
    ink: '#111111',
    accent: '#18181B',
  },
  {
    id: 'sage-botanical',
    name: 'Sage Botanical',
    colors: ['#EEF1EC', '#D6DFD1', '#1F2B22', '#4D6B53', '#96AA94'],
    outerBg: '#EDF1EA',
    paper: '#F7F9F5',
    ink: '#1E2A21',
    accent: '#4C6B52',
  },
  {
    id: 'terracotta-sun',
    name: 'Terracotta Sun',
    colors: ['#FAF2EB', '#EEDAC9', '#2E2019', '#B85A3A', '#D69A72'],
    outerBg: '#F8EFE6',
    paper: '#FFF9F4',
    ink: '#2C1E17',
    accent: '#B85A3A',
  },
  {
    id: 'ocean-slate',
    name: 'Ocean Slate',
    colors: ['#EDF2F5', '#CDD9E2', '#172630', '#2E5C78', '#7FA1B5'],
    outerBg: '#EAF0F4',
    paper: '#F7FAFC',
    ink: '#162530',
    accent: '#2D5C78',
  },
  {
    id: 'vintage-noir',
    name: 'Vintage Cinema',
    colors: ['#161412', '#2E2924', '#EFE6D5', '#C23B2B', '#9D8A70'],
    outerBg: '#161311',
    paper: '#F2EAD9',
    ink: '#1B1815',
    accent: '#B63A2B',
  },
];

export const STUDIO_FILTER_PRESETS: {
  id: StudioFilters['colorFilter'];
  label: string;
  patch: Partial<StudioFilters>;
}[] = [
  { id: 'none', label: 'Original', patch: { colorFilter: 'none', brightness: 100, contrast: 100, saturation: 100, sepia: 0, grayscale: 0 } },
  { id: 'warm', label: 'Warm', patch: { colorFilter: 'warm', brightness: 103, contrast: 104, saturation: 112, sepia: 14, grayscale: 0 } },
  { id: 'cool', label: 'Cool', patch: { colorFilter: 'cool', brightness: 100, contrast: 106, saturation: 92, sepia: 0, grayscale: 0 } },
  { id: 'vintage', label: 'Vintage', patch: { colorFilter: 'vintage', brightness: 98, contrast: 96, saturation: 78, sepia: 32, grayscale: 0 } },
  { id: 'cine', label: 'Cinema', patch: { colorFilter: 'cine', brightness: 96, contrast: 118, saturation: 108, sepia: 8, grayscale: 0 } },
  { id: 'noir', label: 'Noir B&W', patch: { colorFilter: 'noir', brightness: 102, contrast: 126, saturation: 0, sepia: 0, grayscale: 100 } },
  { id: 'faded', label: 'Faded', patch: { colorFilter: 'faded', brightness: 106, contrast: 88, saturation: 74, sepia: 12, grayscale: 0 } },
  { id: 'vivid', label: 'Vivid', patch: { colorFilter: 'vivid', brightness: 104, contrast: 112, saturation: 138, sepia: 0, grayscale: 0 } },
];

export const STUDIO_FRAME_OPTIONS: {
  id: StudioFrameStyle;
  label: string;
  border: string;
  inner: string;
}[] = [
  { id: 'flat', label: 'Flat', border: 'transparent', inner: 'transparent' },
  { id: 'matte-black', label: 'Matte Black', border: '#18181b', inner: '#09090b' },
  { id: 'natural-oak', label: 'Oak', border: '#b68d60', inner: '#8a6642' },
  { id: 'gallery-white', label: 'White', border: '#f4f4f5', inner: '#d4d4d8' },
  { id: 'walnut', label: 'Walnut', border: '#5c3c24', inner: '#3d2616' },
  { id: 'brushed-gold', label: 'Gold', border: '#c4a14d', inner: '#927227' },
];

export const STUDIO_SHAPES: { id: StudioShapeKind; label: string }[] = [
  { id: 'rect', label: 'Rect' },
  { id: 'rounded-rect', label: 'Rounded' },
  { id: 'circle', label: 'Circle' },
  { id: 'ring', label: 'Ring' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'pill', label: 'Pill' },
];

export const STUDIO_ICONS: { id: StudioIconKind; label: string }[] = [
  { id: 'pin', label: 'Pin' },
  { id: 'heart', label: 'Heart' },
  { id: 'star', label: 'Star' },
  { id: 'music', label: 'Music' },
  { id: 'plane', label: 'Plane' },
  { id: 'film', label: 'Film' },
  { id: 'camera', label: 'Camera' },
  { id: 'compass', label: 'Compass' },
  { id: 'sparkle', label: 'Spark' },
  { id: 'vinyl', label: 'Vinyl' },
  { id: 'award', label: 'Award' },
  { id: 'wifi', label: 'WiFi' },
];

export interface StickerCatalogItem {
  id: string;
  emoji: string;
  label: string;
  category: 'celebration' | 'travel' | 'music' | 'love' | 'seasons' | 'everyday';
}

export const STUDIO_STICKERS: StickerCatalogItem[] = [
  { id: 'birthday', emoji: '🎂', label: 'Birthday', category: 'celebration' },
  { id: 'party', emoji: '🎉', label: 'Party', category: 'celebration' },
  { id: 'trophy', emoji: '🏆', label: 'Trophy', category: 'celebration' },
  { id: 'gift', emoji: '🎁', label: 'Gift', category: 'celebration' },
  { id: 'sparkler', emoji: '✨', label: 'Sparkle', category: 'celebration' },
  { id: 'ring', emoji: '💍', label: 'Ring', category: 'love' },
  { id: 'heart-red', emoji: '❤️', label: 'Heart', category: 'love' },
  { id: 'rose', emoji: '🌹', label: 'Rose', category: 'love' },
  { id: 'kiss', emoji: '💌', label: 'Letter', category: 'love' },
  { id: 'vinyl', emoji: '💿', label: 'Disc', category: 'music' },
  { id: 'note', emoji: '🎵', label: 'Music', category: 'music' },
  { id: 'mic', emoji: '🎤', label: 'Mic', category: 'music' },
  { id: 'headphones', emoji: '🎧', label: 'Audio', category: 'music' },
  { id: 'clapper', emoji: '🎬', label: 'Cinema', category: 'music' },
  { id: 'popcorn', emoji: '🍿', label: 'Movie', category: 'music' },
  { id: 'plane', emoji: '✈️', label: 'Flight', category: 'travel' },
  { id: 'globe', emoji: '🌍', label: 'World', category: 'travel' },
  { id: 'compass', emoji: '🧭', label: 'Compass', category: 'travel' },
  { id: 'camera', emoji: '📸', label: 'Photo', category: 'travel' },
  { id: 'mountain', emoji: '🏔️', label: 'Peak', category: 'travel' },
  { id: 'palm', emoji: '🌴', label: 'Beach', category: 'travel' },
  { id: 'sun', emoji: '☀️', label: 'Sun', category: 'seasons' },
  { id: 'moon', emoji: '🌙', label: 'Moon', category: 'seasons' },
  { id: 'snow', emoji: '❄️', label: 'Snow', category: 'seasons' },
  { id: 'leaf', emoji: '🍂', label: 'Autumn', category: 'seasons' },
  { id: 'flower', emoji: '🌸', label: 'Spring', category: 'seasons' },
  { id: 'coffee', emoji: '☕', label: 'Coffee', category: 'everyday' },
  { id: 'home', emoji: '🏡', label: 'Home', category: 'everyday' },
  { id: 'book', emoji: '📖', label: 'Book', category: 'everyday' },
  { id: 'star-gold', emoji: '⭐', label: 'Star', category: 'everyday' },
  { id: 'fire', emoji: '🔥', label: 'Hot', category: 'everyday' },
  { id: 'paw', emoji: '🐾', label: 'Pet', category: 'everyday' },
];

export const STUDIO_SHORTCUTS = [
  { keys: 'Ctrl / Cmd + Z', action: 'Undo' },
  { keys: 'Ctrl / Cmd + Shift + Z', action: 'Redo' },
  { keys: 'Ctrl / Cmd + D', action: 'Duplicate selected layer' },
  { keys: 'Delete / Backspace', action: 'Delete selected layer' },
  { keys: 'Arrow Keys', action: 'Nudge selected layer (Shift: 5x)' },
  { keys: 'Shift + Rotate', action: 'Snap rotation to 15° steps' },
  { keys: 'G', action: 'Toggle grid overlay' },
  { keys: 'R', action: 'Toggle inch rulers' },
  { keys: 'Shift + Click', action: 'Multi-select layers' },
  { keys: 'Double Click Text', action: 'Quick edit layer text' },
];

export const DEFAULT_FILTERS: StudioFilters = {
  colorFilter: 'none',
  filterIntensity: 100,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hue: 0,
  blur: 0,
  grayscale: 0,
  sepia: 0,
  invert: 0,
  analogSoftness: 0,
  analogTone: 0,
  inkBleed: 0,
  inkTone: '#1A1816',
  paperTexture: 'none',
  paperGrain: 0,
  edgeWear: 0,
  archivalTape: false,
  tapeColor: '#E5DCC5',
  glassLook: false,
  serratedEdge: false,
  sprocketHoles: false,
  vignette: 0,
  scratches: 0,
};

export const DEFAULT_BORDER_SHADOW: StudioBorderShadow = {
  borderWidth: 0,
  borderColor: '#1E1B18',
  borderStyle: 'solid',
  borderRadius: 0,
  shadowEnabled: false,
  shadowColor: '#000000',
  shadowOpacity: 28,
  shadowBlur: 18,
  shadowX: 0,
  shadowY: 8,
};

export function createEmptySlots(toolSlug: string): StudioSlot[] {
  return Array.from({ length: 8 }, (_, idx) => ({
    id: `slot-${idx + 1}`,
    label: `Slot ${idx + 1}`,
    imageUrl: null,
    title: `Print ${idx + 1}`,
    subtitle: 'Archival Edition',
    rating: 0,
    toolSlug,
  }));
}

export function createDefaultWaveformSamples(seed = 1): number[] {
  const arr: number[] = [];
  for (let i = 0; i < 96; i++) {
    const t = i / 96;
    const env = Math.sin(t * Math.PI);
    const wave =
      Math.abs(Math.sin(i * 0.42 + seed * 1.3)) * 0.55 +
      Math.abs(Math.cos(i * 0.91 + seed * 0.7)) * 0.35 +
      0.1;
    arr.push(Number(Math.min(1, Math.max(0.08, wave * (0.35 + env * 0.65))).toFixed(3)));
  }
  return arr;
}

export function createDefaultContentForTool(slug: string): StudioContentState {
  const s = slug.toLowerCase();
  const base: StudioContentState = {
    layoutMode: 'classic',
    themeId: 'editorial-cream',
    title: 'MIDNIGHT ECHO',
    subtitle: 'LIMITED ARCHIVAL EDITION',
    topLeft: 'COLLECTION 01',
    topRight: '2026',
    bottomText: 'DESIGNED IN PODSYPRO STUDIO',
    footerStamp: 'ARCHIVAL PRINT · EST. 2026',
    year: '2026',
    dateStr: 'OCTOBER 14, 2026',
    timeStr: '21:30',
    location: 'ISTANBUL, TURKEY',
    latitude: '41.0082° N',
    longitude: '28.9784° E',

    artist: 'ECHO COLLECTIVE',
    songTitle: 'Golden Hour Drive',
    albumTitle: 'NIGHT HORIZONS',
    lyrics:
      'Hold the light before it fades away across the quiet boulevard · Every chord remembers where we stood beneath the summer stars · Turn the record slow and let the midnight echo carry us home ·',
    spotifyUri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT',
    spotifyCodeSvgUrl: '',
    tracklist: [
      '01. Opening Lights  3:42',
      '02. Golden Hour Drive  4:15',
      '03. Quiet Boulevard  3:58',
      '04. Rain on Glass  4:27',
      '05. Horizon Lines  5:02',
      '06. Midnight Echo  4:44',
    ],
    vinylSizePct: 68,
    vinylLabelSizePct: 34,
    spiralMaxSize: 13,
    spiralStyle: 'normal',
    waveMode: 'bars',
    waveDensity: 64,
    waveThickness: 4,
    waveHeightPct: 72,
    waveWidthPct: 86,
    waveColors: ['#F1641E', '#D4A853', '#1E1B18'],
    waveSolid: false,
    waveGradAngle: 0,
    waveSamples: createDefaultWaveformSamples(2),
    playerVisible: true,
    playerHeart: true,
    playerProgress: 38,
    playerStart: '1:34',
    playerEnd: '4:15',
    qrUrl: 'https://podsy.pro',
    qrSize: 18,

    director: 'CHRISTOPHER NOLAN',
    writers: 'JONATHAN NOLAN · CHRISTOPHER NOLAN',
    starring: 'MATTHEW MCCONAUGHEY\nANNE HATHAWAY\nJESSICA CHASTAIN\nMICHAEL CAINE',
    musicBy: 'HANS ZIMMER',
    duration: '2h 49m',
    showCredits: true,
    stripeCount: 140,
    stripeTexture: 'slit',
    stripeColors: [
      '#8C724A', '#C9B082', '#544736', '#1A2433', '#0B0E14', '#7C9AB5', '#DAE3EB',
      '#223042', '#3B2F22', '#A67B48', '#151B26', '#69788A', '#D6B88C', '#0E1218',
    ],
    mosaicFrames: [],
    mosaicDensity: 14,
    mosaicGap: 2,
    shuffleSeed: 1,
    topMovies: Array.from({ length: 20 }, (_, i) => ({
      title: `Classic Film ${i + 1}`,
      year: String(1980 + i * 2),
      posterUrl: '',
      rating: i < 4 ? 5 : 0,
    })),
    imdbId: '',
    movieRating: 5,

    wifiName: 'CoastalSuite_5G',
    wifiPassword: 'welcome2026',
    hostName: 'Sarah & John',
    contactPhone: '+1 (555) 123-4567',
    checkoutTime: '11:00 AM',
    houseRules:
      'No smoking inside\nQuiet hours after 10 PM\nPlease lock the front door\nNo pets without notice\nLeave used towels in basket\nReport any damage promptly',

    storeName: 'COFFEE & VINYL CO.',
    receiptLabel: 'CUSTOMER COPY',
    orderNo: '0482',
    cashier: 'STUDIO DESK',
    receiptItems: [
      { name: 'Morning Espresso', value: '$4.50' },
      { name: 'Rainy Day Playlist', value: '$0.00' },
      { name: 'Slow Sunday Walk', value: '$12.00' },
      { name: 'Late Night Laughter', value: 'PRICELESS' },
      { name: 'Forever Memories', value: '∞' },
    ],
    showBarcode: true,
    barcodeValue: '880202648219',

    phonetics: '/sɪˈrɛn.ɪ.ti/',
    partOfSpeech: 'noun',
    definition1: 'The state of being calm, peaceful, and untroubled.',
    definition2: 'A quiet confidence carried through changing seasons.',
    definition3: 'Home found in ordinary moments shared together.',
    synonyms: 'calm · stillness · grace · harmony',
    quoteAuthor: 'STUDIO ARCHIVE',

    starDensity: 260,
    showConstellations: true,

    sideLabel: 'SIDE A · 90 MIN',

    salutation: 'Dearest Friend,',
    bodyText:
      'Every quiet morning reminds me of the conversations we shared across wooden tables while rain tapped gently at the glass. Keep these words close whenever the road stretches long ahead.',
    signoff: 'With warmth always,',
    signatureName: 'Yours Truly',

    polaroidPhotos: [
      { url: null, caption: 'SUMMER SUNSET' },
      { url: null, caption: 'WHERE WE LAUGHED' },
      { url: null, caption: 'FOREVER US' },
    ],

    patentSchematic: 'camera',
    patentNumber: 'US 1,842,901 A',
    inventor: 'ARTHUR H. COLLINS',
    issueDate: 'MAY 12, 1931',
    figureLabel: 'FIG. 1',

    pantoneBlocks: [
      { name: 'Terracotta', code: 'PMS 7522', hex: '#B85A3A' },
      { name: 'Warm Sand', code: 'PMS 7501', hex: '#DFC7A7' },
      { name: 'Deep Pine', code: 'PMS 5535', hex: '#2B4237' },
      { name: 'Studio Slate', code: 'PMS 432', hex: '#343D46' },
    ],

    newspaperTitle: 'THE DAILY CHRONICLE',
    priceBadge: 'PRICE 5¢',
    col1: 'On an unforgettable autumn evening, family and friends gathered beneath warm string lights to celebrate a milestone years in the making. Guests shared stories, music played well past midnight, and laughter filled every corner of the hall.',
    col2: 'Reporters on the scene confirmed that this moment will remain etched in memory for decades to come. Special commemorative editions have been archived to honor the beginning of a remarkable new chapter.',
    photoUrl: null,
    secondaryPhotos: [],

    childName: 'OLIVER',
    birthDate: 'BORN JUNE 18, 2024',
    statsText: '34 INCHES · 28 LBS · 16 TEETH',
    lovesText: 'Strawberries\nBedtime books\nYellow trucks\nPark swings',
    skillsText: 'Says 45 words\nCounts to 10\nGives big hugs\nRuns super fast',

    metFields: ['Title', 'Artist Display Name', 'Object Date', 'Medium'],
    metArtwork: {
      Title: 'Wheat Field with Cypresses',
      'Artist Display Name': 'Vincent van Gogh',
      'Object Date': '1889',
      Medium: 'Oil on canvas',
      Department: 'European Paintings',
      'Credit Line': 'Purchase, The Annenberg Foundation Gift, 1993',
    },
    metImageHeightPct: 68,
    dividerThickness: 2,

    calendarMode: 'monthly',
    calendarMonth: 0,
    calendarYear: 2027,
    calendarLang: 'en',
    visibleMonths: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    showMiniCalendar: true,
    showYearBadge: true,
    calendarGlass: true,
    specialDays: [
      { id: 'sd-1', month: 0, day: 1, label: 'New Year', emoji: '🎉', color: '#F1641E' },
      { id: 'sd-2', month: 1, day: 14, label: 'Valentine', emoji: '❤️', color: '#DC2626' },
    ],

    ticketDayOfWeek: 'FRIDAY',
    ticketDay: '24',
    ticketMonth: 'OCTOBER',
    ticketSerial: 'NO. 048291',
    ticketStamp: 'ADMIT ONE',
    ticketGate: 'SCREEN 04 · ROW G · SEAT 12',
    ticketTopWord: 'GRAND PREMIERE',
    ticketRibbon: 'LIMITED COLLECTOR STUB',
    ticketGroup: 'movie',
    ticketTemplateId: 'classic-cinema',

    brandBarVisible: false,
    brandBarText: 'ARCHIVAL PRINT EDITION · PODSYPRO',
    brandBarColor: '#1E1B18',
    brandBarBg: 'transparent',

    showLogo: true,
    showText: true,
    showDivider: true,
    iconKind: 'pin',
    textAlign: 'center',
    textCase: 'upper',
    fontSizeTitle: 48,
    fontSizeBody: 16,
    fontWeightTitle: 700,
    letterSpacing: 2,
    lineHeight: 1.35,
  };

  if (s === 'polaroid-poster') {
    base.layoutMode = 'tilted';
    base.title = 'SWEET MEMORIES';
    base.footerStamp = 'OUR UNFORGETTABLE JOURNEY';
    base.polaroidPhotos = [
      { url: null, caption: 'SUMMER SUNSET' },
      { url: null, caption: 'WHERE WE LAUGHED' },
      { url: null, caption: 'FOREVER US' },
    ];
  } else if (s === 'airbnb-poster') {
    base.title = 'Welcome';
    base.subtitle = 'THANK YOU FOR STAYING WITH US';
    base.location = '123 Ocean Drive, Seaside, CA';
  } else if (s === 'receipt-poster') {
    base.title = 'COFFEE & VINYL CO.';
    base.subtitle = 'THANK YOU FOR THE MEMORIES';
    base.footerStamp = 'PLEASE COME AGAIN SOON';
  } else if (s === 'typography-poster') {
    base.layoutMode = 'dictionary';
    base.title = 'SERENITY';
    base.subtitle = 'MINDFUL WALL PRINT';
  } else if (s === 'coordinates-poster') {
    base.title = 'WHERE WE MET';
    base.subtitle = 'FIRST COFFEE TOGETHER';
    base.footerStamp = '41.0082° N · 28.9784° E';
  } else if (s === 'starmap-poster') {
    base.title = 'THE NIGHT WE MET';
    base.subtitle = 'OCTOBER 14, 2026 · 21:30';
    base.footerStamp = 'ISTANBUL · 41.0082° N, 28.9784° E';
  } else if (s === 'cassette-poster') {
    base.title = 'SUMMER MIXTAPE';
    base.subtitle = 'LATE NIGHT DRIVES & MEMORIES';
    base.sideLabel = 'SIDE A · 90 MIN';
    base.year = '1994';
  } else if (s === 'typewriter-poster') {
    base.title = 'OCTOBER 14, 2026';
    base.subtitle = 'ISTANBUL';
  } else if (s === 'patent-poster') {
    base.title = 'CLASSIC FILM CAMERA';
    base.subtitle = 'OPTICAL SHUTTER ASSEMBLY';
    base.patentSchematic = 'camera';
  } else if (s === 'pantone-poster') {
    base.title = 'AUTUMN PALETTE';
    base.footerStamp = 'COLOR ARCHIVE · SERIES 04';
  } else if (s === 'newspaper-poster') {
    base.title = 'A DAY TO REMEMBER';
    base.subtitle = 'SPECIAL COMMEMORATIVE EDITION';
  } else if (s === 'heart-poster') {
    base.title = 'ALL MY LOVE';
    base.subtitle = 'EVERY MOMENT WITH YOU';
    base.dateStr = 'EST. 2024';
  } else if (s === 'toddler-poster') {
    base.title = 'OLIVER IS TWO!';
    base.subtitle = 'MILESTONE ARCHIVE';
  } else if (s === 'vinyl-poster') {
    base.title = 'GOLDEN HOUR DRIVE';
    base.subtitle = 'ECHO COLLECTIVE';
    base.artist = 'ECHO COLLECTIVE';
    base.songTitle = 'Golden Hour Drive';
  } else if (s === 'soundwave-poster') {
    base.title = 'FIRST HEARTBEAT';
    base.subtitle = 'JUNE 18, 2026';
    base.topLeft = 'SOUNDWAVE ART';
    base.topRight = '0:42';
  } else if (s === 'album-poster') {
    base.layoutMode = 'modern';
    base.title = 'NIGHT HORIZONS';
    base.artist = 'ECHO COLLECTIVE';
  } else if (s === 'spotify-poster') {
    base.title = 'Golden Hour Drive';
    base.artist = 'Echo Collective';
  } else if (s === 'met-poster') {
    base.title = 'Wheat Field with Cypresses';
    base.subtitle = 'Vincent van Gogh · 1889';
  } else if (s === 'movie-barcode') {
    base.title = 'INTERSTELLAR';
    base.year = '2014';
  } else if (s === 'movie-mosaic') {
    base.title = 'INTERSTELLAR';
    base.year = '2014';
    base.mosaicDensity = 12;
  } else if (s === 'top-100-movies') {
    base.title = 'TOP 100 FILMS';
    base.subtitle = 'MY CINEMA CHECKLIST';
  } else if (s === 'minimalist-calendar' || s === 'calendar-creator') {
    base.calendarMode = 'yearly';
    base.title = '2027';
    base.subtitle = 'MINIMALIST CALENDAR';
  } else if (s === 'aesthetic-calendar') {
    base.calendarMode = 'monthly';
    base.title = '2027';
    base.subtitle = 'AESTHETIC EDITION';
  } else if (s === 'concert-ticket') {
    base.ticketGroup = 'concert';
    base.title = 'MIDNIGHT ARENA TOUR';
    base.subtitle = 'LIVE IN CONCERT';
    base.ticketTopWord = 'VIP ACCESS';
    base.ticketStamp = 'BACKSTAGE';
    base.ticketGate = 'FLOOR · SEC A · ROW 03';
  } else if (s === 'flight-ticket') {
    base.ticketGroup = 'flight';
    base.title = 'IST → JFK';
    base.subtitle = 'BOARDING PASS';
    base.ticketTopWord = 'FIRST CLASS';
    base.ticketStamp = 'GATE B14';
    base.ticketGate = 'SEAT 02A · GROUP 1';
  } else if (s === 'travel-tag') {
    base.ticketGroup = 'travel';
    base.title = 'TOKYO · HND';
    base.subtitle = 'LUGGAGE TAG';
    base.ticketTopWord = 'PRIORITY';
    base.ticketStamp = 'CHECKED';
    base.ticketGate = 'FLIGHT JL 042 · INTL';
  } else if (s === 'special-ticket') {
    base.ticketGroup = 'special';
    base.title = 'EMMA & LIAM';
    base.subtitle = 'WEDDING CELEBRATION';
    base.ticketTopWord = 'SAVE THE DATE';
    base.ticketStamp = 'ADMIT TWO';
    base.ticketGate = 'GARDEN PAVILION · 18:00';
  } else if (s === 'movie-ticket') {
    base.ticketGroup = 'movie';
    base.title = 'INTERSTELLAR';
    base.subtitle = 'IMAX 70MM SCREENING';
    base.ticketTopWord = 'CINEMA PARADISO';
    base.ticketStamp = 'ADMIT ONE';
    base.ticketGate = 'HALL 04 · ROW G · SEAT 12';
  }

  return base;
}

export function createInitialStudioDocument(slug: string, displayName?: string): StudioDocument {
  const s = slug.toLowerCase();
  const isDarkDefault =
    s === 'starmap-poster' ||
    s === 'spotify-poster' ||
    s === 'movie-barcode' ||
    s === 'movie-mosaic' ||
    s === 'patent-poster';

  const paper =
    s === 'starmap-poster'
      ? '#0D1321'
      : s === 'patent-poster'
      ? '#153459'
      : s === 'spotify-poster'
      ? '#12151C'
      : s === 'typewriter-poster' || s === 'newspaper-poster'
      ? '#F2EAD9'
      : s === 'movie-mosaic'
      ? '#9BA4AA'
      : '#FFFDF8';

  const outerBg =
    s === 'starmap-poster'
      ? '#0A0F1A'
      : s === 'patent-poster'
      ? '#122C4D'
      : s === 'spotify-poster'
      ? '#0E1117'
      : s === 'movie-barcode'
      ? '#F5F0E6'
      : s === 'movie-mosaic'
      ? '#FFFFFF'
      : '#FAF9F6';

  const ink = isDarkDefault && s !== 'movie-barcode' && s !== 'movie-mosaic' ? '#F4F1E8' : '#1E1B18';
  const accent =
    s === 'patent-poster'
      ? '#9AD1FF'
      : s === 'spotify-poster'
      ? '#1DB954'
      : s === 'cassette-poster'
      ? '#E4572E'
      : s === 'heart-poster'
      ? '#B91C1C'
      : '#F1641E';

  const isLandscapeDefault = s === 'movie-barcode';

  return {
    id: `doc-${s}`,
    name: displayName || s.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
    toolSlug: s,
    updatedAt: Date.now(),
    orientation: isLandscapeDefault ? 'landscape' : 'portrait',
    ratioId: s === 'polaroid-poster' || s === 'airbnb-poster' ? '3:4' : s === 'movie-barcode' ? '2:3' : '2:3',
    customWidthIn: 40,
    customHeightIn: 60,
    bg: {
      mode: 'solid',
      color: outerBg,
      color2: isDarkDefault ? '#1E293B' : '#E9E2D4',
      angle: 135,
      imageUrl: null,
      blur: 0,
      opacity: 100,
    },
    colors: {
      outerBg,
      paper,
      body: s === 'cassette-poster' ? '#262626' : paper,
      label: s === 'cassette-poster' ? '#F6E8CE' : '#EAE2D3',
      ink,
      text: ink,
      accent,
      stripe: accent,
      gridLine: isDarkDefault ? 'rgba(255,255,255,0.22)' : 'rgba(30,27,24,0.16)',
      schema: s === 'patent-poster' ? '#E8F4FF' : ink,
      activeMonth: accent,
      badge: accent,
      logo: ink,
      wave: accent,
    },
    fonts: {
      title:
        s === 'typewriter-poster'
          ? 'Courier Prime'
          : s === 'airbnb-poster' || s === 'newspaper-poster' || s === 'met-poster'
          ? 'Playfair Display'
          : s === 'polaroid-poster'
          ? 'Caveat'
          : 'Oswald',
      body: s === 'typewriter-poster' || s === 'receipt-poster' ? 'IBM Plex Mono' : 'DM Sans',
      date: 'IBM Plex Mono',
      month: 'Playfair Display',
      label: 'Montserrat',
      script: 'Caveat',
      spiral: 'Cinzel',
    },
    filters: { ...DEFAULT_FILTERS },
    borderShadow: { ...DEFAULT_BORDER_SHADOW },
    view: {
      zoom: 1,
      showGrid: false,
      showRulers: false,
      showGuides: false,
      snapEnabled: true,
      paddingPx: 0,
      showFrame: false,
      galleryFrameView: false,
      frameStyle: 'matte-black',
      contentVerticalPct: 50,
      contentWidthPct: 100,
      contentOffsetX: 0,
      contentOffsetY: 0,
      contentScale: 100,
      contentFit: 'cover',
      artworkOpacity: 100,
      artworkZoom: 100,
      artworkPanX: 0,
      artworkPanY: 0,
      artworkCropX: 0,
      artworkCropY: 0,
      artworkCropW: 100,
      artworkCropH: 100,
      artworkRemoveBg: false,
    },
    layers: [],
    content: createDefaultContentForTool(s),
    slots: createEmptySlots(s),
    multiSlotMode: false,
    dominantColors: ['#F4F1EA', '#1E1B18', '#9A5B36', '#D4A853', '#6E7D96'],
  };
}

export function getLayoutsForTool(slug: string): { id: string; label: string }[] {
  const s = slug.toLowerCase();
  if (s === 'polaroid-poster') {
    return [
      { id: 'tilted', label: 'Sweet Trio (3 Tilted)' },
      { id: 'duo-clean', label: 'Minimalist Duo (2 Clean)' },
      { id: 'grid-4', label: 'Gallery Grid (4)' },
      { id: 'strip', label: 'Photo Booth Strip (3)' },
    ];
  }
  if (s === 'album-poster') {
    return [
      { id: 'modern', label: 'Modern' },
      { id: 'minimalist', label: 'Minimalist' },
      { id: 'boxes', label: 'Boxes' },
      { id: 'classic', label: 'Classic' },
      { id: 'vinyl', label: 'Vinyl Record' },
    ];
  }
  if (s === 'typography-poster') {
    return [
      { id: 'dictionary', label: 'Dictionary' },
      { id: 'manifesto', label: 'Bold Manifesto' },
      { id: 'quote', label: 'Minimal Quote' },
    ];
  }
  if (s === 'minimalist-calendar' || s === 'calendar-creator' || s === 'aesthetic-calendar') {
    return [
      { id: 'yearly', label: '12-Month Single Page' },
      { id: 'monthly', label: 'Monthly Planner' },
    ];
  }
  return [
    { id: 'classic', label: 'Classic' },
    { id: 'modern', label: 'Modern' },
    { id: 'minimal', label: 'Minimalist' },
    { id: 'editorial', label: 'Editorial' },
  ];
}

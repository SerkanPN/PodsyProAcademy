import type { PosterOrientation, UnifiedPosterRatioId } from '@/lib/tools/poster-dimensions';

export type StudioBlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'soft-light';

export type StudioBgMode = 'solid' | 'linear' | 'radial' | 'image';
export type StudioBorderStyle = 'solid' | 'dashed' | 'dotted' | 'double';
export type StudioTextCase = 'none' | 'upper' | 'lower' | 'title';
export type StudioTextAlign = 'left' | 'center' | 'right';
export type StudioImageFit = 'cover' | 'contain' | 'fill';
export type StudioFrameStyle =
  | 'flat'
  | 'matte-black'
  | 'natural-oak'
  | 'gallery-white'
  | 'walnut'
  | 'brushed-gold';

export type StudioShapeKind =
  | 'rect'
  | 'rounded-rect'
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'heart'
  | 'pill'
  | 'ring';

export type StudioIconKind =
  | 'pin'
  | 'heart'
  | 'star'
  | 'music'
  | 'plane'
  | 'film'
  | 'camera'
  | 'compass'
  | 'sparkle'
  | 'vinyl'
  | 'award'
  | 'wifi';

export type StudioLayerType =
  | 'text'
  | 'arc-text'
  | 'image'
  | 'shape'
  | 'divider'
  | 'emoji'
  | 'icon'
  | 'badge'
  | 'barcode'
  | 'qr'
  | 'stars'
  | 'brand-bar'
  | 'player-bar'
  | 'soundwave'
  | 'stripes';

export interface StudioLayer {
  id: string;
  name: string;
  type: StudioLayerType;
  visible: boolean;
  locked: boolean;
  groupId: string | null;

  /** Normalized percent position (0..100) relative to poster canvas */
  x: number;
  y: number;
  /** Normalized percent dimensions (1..100) */
  w: number;
  h: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  opacity: number;
  blendMode: StudioBlendMode;

  // Appearance / border / shadow
  fill: string;
  stroke: string;
  strokeWidth: number;
  borderStyle: StudioBorderStyle;
  borderRadius: number;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowOpacity: number;
  shadowBlur: number;
  shadowX: number;
  shadowY: number;

  // Typography
  text?: string;
  fontFamily?: string;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  fontSize?: number;
  maxFontSize?: number;
  letterSpacing?: number;
  lineHeight?: number;
  textAlign?: StudioTextAlign;
  textCase?: StudioTextCase;
  textColor?: string;
  arcCurve?: number;

  // Image
  imageUrl?: string;
  imageFit?: StudioImageFit;
  imageOffsetX?: number;
  imageOffsetY?: number;
  imageZoom?: number;
  removeBg?: boolean;
  removeBgTolerance?: number;
  cropX?: number;
  cropY?: number;
  cropW?: number;
  cropH?: number;

  // Decor / graphics
  shapeKind?: StudioShapeKind;
  iconKind?: StudioIconKind;
  dividerThickness?: number;
  qrValue?: string;
  barcodeValue?: string;
  barcodeCaption?: string;
  badgeSubtext?: string;
  rating?: number;
  accentColor?: string;
  waveDensity?: number;
  waveThickness?: number;
  waveHeightPct?: number;
  waveWidthPct?: number;
  waveColors?: string[];
  waveMode?: 'bars' | 'mirror' | 'line' | 'circle';
  stripeCount?: number;
  stripeTexture?: 'slit' | 'crisp' | 'gapped';
  stripeColors?: string[];
  playerProgress?: number;
  playerStart?: string;
  playerEnd?: string;
  playerTitle?: string;
  playerArtist?: string;
  playerLiked?: boolean;
}

export interface StudioColorRoles {
  outerBg: string;
  paper: string;
  body: string;
  label: string;
  ink: string;
  text: string;
  accent: string;
  stripe: string;
  gridLine: string;
  schema: string;
  activeMonth: string;
  badge: string;
  logo: string;
  wave: string;
}

export interface StudioFontRoles {
  title: string;
  body: string;
  date: string;
  month: string;
  label: string;
  script: string;
  spiral: string;
}

export interface StudioFilters {
  colorFilter: 'none' | 'warm' | 'cool' | 'vintage' | 'cine' | 'noir' | 'faded' | 'vivid';
  filterIntensity: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  blur: number;
  grayscale: number;
  sepia: number;
  invert: number;
  analogSoftness: number;
  analogTone: number;
  inkBleed: number;
  inkTone: string;
  paperTexture: 'none' | 'cotton' | 'newsprint' | 'parchment' | 'linen' | 'halftone';
  paperGrain: number;
  edgeWear: number;
  archivalTape: boolean;
  tapeColor: string;
  glassLook: boolean;
  serratedEdge: boolean;
  sprocketHoles: boolean;
  vignette: number;
  scratches: number;
}

export interface StudioBorderShadow {
  borderWidth: number;
  borderColor: string;
  borderStyle: StudioBorderStyle;
  borderRadius: number;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowOpacity: number;
  shadowBlur: number;
  shadowX: number;
  shadowY: number;
}

export interface StudioViewSettings {
  zoom: number;
  showGrid: boolean;
  showRulers: boolean;
  showGuides: boolean;
  snapEnabled: boolean;
  paddingPx: number;
  showFrame: boolean;
  galleryFrameView: boolean;
  frameStyle: StudioFrameStyle;
  contentVerticalPct: number;
  contentWidthPct: number;
  contentOffsetX: number;
  contentOffsetY: number;
  contentScale: number;
  contentFit: StudioImageFit;
  artworkOpacity: number;
  artworkZoom: number;
  artworkPanX: number;
  artworkPanY: number;
  artworkCropX: number;
  artworkCropY: number;
  artworkCropW: number;
  artworkCropH: number;
  artworkRemoveBg: boolean;
}

export interface StudioBackground {
  mode: StudioBgMode;
  color: string;
  color2: string;
  angle: number;
  imageUrl: string | null;
  blur: number;
  opacity: number;
}

export interface StudioSlot {
  id: string;
  label: string;
  imageUrl: string | null;
  title: string;
  subtitle: string;
  rating: number;
  toolSlug: string;
}

export interface SpecialDayItem {
  id: string;
  month: number;
  day: number;
  label: string;
  emoji: string;
  color: string;
}

/** Tool-specific content & data source state stored natively in the single studio document. */
export interface StudioContentState {
  layoutMode: string;
  themeId: string;
  title: string;
  subtitle: string;
  topLeft: string;
  topRight: string;
  bottomText: string;
  footerStamp: string;
  year: string;
  dateStr: string;
  timeStr: string;
  location: string;
  latitude: string;
  longitude: string;

  // Music
  artist: string;
  songTitle: string;
  albumTitle: string;
  lyrics: string;
  spotifyUri: string;
  spotifyCodeSvgUrl: string;
  tracklist: string[];
  vinylSizePct: number;
  vinylLabelSizePct: number;
  spiralMaxSize: number;
  spiralStyle: 'normal' | 'italic';
  waveMode: 'bars' | 'mirror' | 'line' | 'circle';
  waveDensity: number;
  waveThickness: number;
  waveHeightPct: number;
  waveWidthPct: number;
  waveColors: string[];
  waveSolid: boolean;
  waveGradAngle: number;
  waveSamples: number[];
  playerVisible: boolean;
  playerHeart: boolean;
  playerProgress: number;
  playerStart: string;
  playerEnd: string;
  qrUrl: string;
  qrSize: number;

  // Movies & Cinema
  director: string;
  writers: string;
  starring: string;
  musicBy: string;
  duration: string;
  showCredits: boolean;
  stripeCount: number;
  stripeTexture: 'slit' | 'crisp' | 'gapped';
  stripeColors: string[];
  mosaicFrames: string[];
  mosaicDensity: number;
  mosaicGap: number;
  shuffleSeed: number;
  topMovies: { title: string; year: string; posterUrl: string; rating: number }[];
  imdbId: string;
  movieRating: number;

  // Airbnb
  wifiName: string;
  wifiPassword: string;
  hostName: string;
  contactPhone: string;
  checkoutTime: string;
  houseRules: string;

  // Receipt
  storeName: string;
  receiptLabel: string;
  orderNo: string;
  cashier: string;
  receiptItems: { name: string; value: string }[];
  showBarcode: boolean;
  barcodeValue: string;

  // Typography / Dictionary
  phonetics: string;
  partOfSpeech: string;
  definition1: string;
  definition2: string;
  definition3: string;
  synonyms: string;
  quoteAuthor: string;

  // StarMap
  starDensity: number;
  showConstellations: boolean;

  // Cassette
  sideLabel: string;

  // Typewriter
  salutation: string;
  bodyText: string;
  signoff: string;
  signatureName: string;

  // Polaroid
  polaroidPhotos: { url: string | null; caption: string }[];

  // Patent
  patentSchematic: 'camera' | 'vinyl' | 'guitar' | 'airplane' | 'rocket' | 'bicycle' | 'compass';
  patentNumber: string;
  inventor: string;
  issueDate: string;
  figureLabel: string;

  // Pantone
  pantoneBlocks: { name: string; code: string; hex: string }[];

  // Newspaper
  newspaperTitle: string;
  priceBadge: string;
  col1: string;
  col2: string;
  photoUrl: string | null;
  secondaryPhotos: string[];

  // Toddler
  childName: string;
  birthDate: string;
  statsText: string;
  lovesText: string;
  skillsText: string;

  // Met Museum
  metFields: string[];
  metArtwork: Record<string, string> | null;
  metImageHeightPct: number;
  dividerThickness: number;

  // Calendar
  calendarMode: 'yearly' | 'monthly';
  calendarMonth: number;
  calendarYear: number;
  calendarLang: 'en' | 'tr' | 'id';
  visibleMonths: number[];
  showMiniCalendar: boolean;
  showYearBadge: boolean;
  calendarGlass: boolean;
  specialDays: SpecialDayItem[];

  // Ticket
  ticketDayOfWeek: string;
  ticketDay: string;
  ticketMonth: string;
  ticketSerial: string;
  ticketStamp: string;
  ticketGate: string;
  ticketTopWord: string;
  ticketRibbon: string;
  ticketGroup: 'movie' | 'concert' | 'flight' | 'travel' | 'special';
  ticketTemplateId: string;

  // Brand footer bar
  brandBarVisible: boolean;
  brandBarText: string;
  brandBarColor: string;
  brandBarBg: string;

  // General element visibility flags
  showLogo: boolean;
  showText: boolean;
  showDivider: boolean;
  iconKind: StudioIconKind;
  textAlign: StudioTextAlign;
  textCase: StudioTextCase;
  fontSizeTitle: number;
  fontSizeBody: number;
  fontWeightTitle: number;
  letterSpacing: number;
  lineHeight: number;
}

export interface StudioDocument {
  id: string;
  name: string;
  toolSlug: string;
  updatedAt: number;
  orientation: PosterOrientation;
  ratioId: UnifiedPosterRatioId;
  customWidthIn: number;
  customHeightIn: number;
  bg: StudioBackground;
  colors: StudioColorRoles;
  fonts: StudioFontRoles;
  filters: StudioFilters;
  borderShadow: StudioBorderShadow;
  view: StudioViewSettings;
  layers: StudioLayer[];
  content: StudioContentState;
  slots: StudioSlot[];
  multiSlotMode: boolean;
  dominantColors: string[];
}

export interface SavedStudioEntry {
  id: string;
  name: string;
  toolSlug: string;
  updatedAt: number;
  thumbnail: string;
  doc: StudioDocument;
}

export type StudioSectionId =
  | 'history'
  | 'templates'
  | 'canvas'
  | 'transform'
  | 'align'
  | 'layers'
  | 'typography'
  | 'colors'
  | 'border'
  | 'image'
  | 'filters'
  | 'decor'
  | 'slots'
  | 'content';

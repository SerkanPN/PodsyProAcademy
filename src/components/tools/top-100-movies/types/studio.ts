export type ProductGroup = 'A' | 'B' | 'C';

export type TemplateId =
  | 'dark-100'
  | 'cream-100'
  | 'couples-50'
  | 'horror-50'
  | 'scifi-50'
  | 'nostalgia-50'
  | 'top4-ticket'
  | 'top4-receipt'
  | 'top4-pantone'
  | 'top10-filmstrip'
  | 'review-log-a4'
  | 'movie-night-tickets-a4';

export type PrintRatioKey =
  | 'A1'
  | 'iso-a'
  | '1:1'
  | '5:6'
  | '17:20'
  | '11:13'
  | '9:11'
  | '4:5'
  | '11:14'
  | '7:9'
  | '10:13'
  | '611:805'
  | '3:4'
  | '11:15'
  | '13:18'
  | '5:7'
  | '7:10'
  | '27:40'
  | '2:3'
  | '11:17'
  | '5:8'
  | '9:16'
  | '21:9'
  | 'custom';

export type OrientationMode = 'portrait' | 'landscape' | 'square';

export type FrameMockupMode = 'flat' | 'matte-black' | 'natural-oak' | 'gallery-white';

export type SlotDisplayMode = 'blank' | 'custom-art';

export interface MovieItem {
  id: string;
  index: number;
  title: string;
  year: string;
  director: string;
  runtimeMin: number;
  quote: string;
  palette: [string, string, string];
  imdbId?: string;
}

export interface MovieNightPass {
  id: string;
  passType: string;
  admitLabel: string;
  code: string;
  film: string;
  date: string;
  snacks: string;
  notes: string;
  rating: number;
}

export interface TemplateTheme {
  bg: string;
  surface: string;
  border: string;
  slotBg: string;
  slotBorder: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  starStroke: string;
  starFill: string;
}

export interface EditablePosterTheme extends TemplateTheme {
  titleColor: string;
}

export type EditableColorKey = keyof EditablePosterTheme;
export type EyedropperTarget = EditableColorKey | 'brandFooterColor';
export type TextAlignOption = 'left' | 'center' | 'right';
export type TitlePlacementOption = 'top' | 'bottom';

export interface PosterThemePreset {
  id: string;
  name: string;
  theme: EditablePosterTheme;
}

export type PosterFontCategory = 'serif' | 'sans' | 'display' | 'mono';

export interface PosterFontOption {
  id: string;
  name: string;
  family: string;
  category: PosterFontCategory;
  pdfFamily: 'times' | 'helvetica' | 'courier';
}

export interface EtsyListingSpec {
  title: string;
  categoryPath: string;
  attributes: string;
  materials: string[];
  tags: string[];
  description: string;
}

export interface ProductTemplate {
  id: TemplateId;
  number: number;
  group: ProductGroup;
  name: string;
  shortName: string;
  subtitle: string;
  price: string;
  bundlePrice?: string;
  deliveryType: 'Instant Download' | 'Custom Digital (24-48h)';
  defaultOrientation: OrientationMode;
  defaultFormatLabel: string;
  templateFilename: string;
  counterLabel: string;
  slotCount: number;
  gridCols: number;
  gridRows: number;
  theme: TemplateTheme;
  etsy: EtsyListingSpec;
}

export interface UserSlotCustomization {
  title?: string;
  year?: string;
  director?: string;
  runtimeMin?: number;
  quote?: string;
  palette?: [string, string, string];
  imageDataUrl?: string;
  imdbId?: string;
  posterSource?: 'imdb' | 'upload';
  watchDate?: string;
  rating: number; // 0 to 5
}

export type WatchlistCountOption = 'auto' | 10 | 20 | 50 | 100;

export interface CustomHeaderSettings {
  customTitle: string;
  titleFont: string;
  titleFontSizePt: number;
  titleAlign: TextAlignOption;
  titlePlacement: TitlePlacementOption;
  titleOffsetX: number; // % of inner width (-40 to +40)
  titleOffsetY: number; // mm offset at A1 scale (-30 to +30)
  titleLetterSpacingEm: number; // tracking (-0.04 to 0.35 em)
  bodyFont: string;
  showWatchedFooter: boolean;
  // Bottom center brand watermark (musicposter.shop) - always on by default & fully editable
  brandFooterVisible: boolean;
  brandFooterText: string;
  brandFooterFont: string;
  brandFooterSizePt: number;
  brandFooterWeight: '400' | '600' | '700';
  brandFooterItalic: boolean;
  brandFooterUppercase: boolean;
  brandFooterTrackingEm: number;
  brandFooterColor: string; // '' = auto theme muted/accent
  brandFooterOpacity: number; // 0.2 to 1
  brandFooterAlign: TextAlignOption;
  brandFooterOffsetX: number; // % of inner width (-40 to +40)
  brandFooterOffsetY: number; // mm offset at A1 scale (-15 to +15)
  customSubtitle: string;
  coupleNames: string;
  footerQuote: string;
}

export interface ExportedPosterAsset {
  dataUrl: string;
  widthPx: number;
  heightPx: number;
  aspectRatio: number;
  sourceFormat: 'PNG' | 'PDF';
  templateId: TemplateId;
  templateName: string;
  ratioKey: PrintRatioKey;
  orientationMode: OrientationMode;
  createdAt: number;
}

export interface MockupAdjustment {
  offsetX: number;
  offsetY: number;
  scale: number;
  rotationDeg: number;
  fitMode: 'contain' | 'cover';
  matPaddingPct: number;
  matColor: string;
  paperBlend: number;
  overlayText: string;
  overlayColor: string;
  overlayBgColor: string;
  overlayFontSize: number;
  overlayX: number;
  overlayY: number;
  showOverlay: boolean;
}

export interface MockupScenePreset {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  imageSrc: string;
  category: 'Lifestyle Hands' | 'Living Room' | 'Home Cinema' | 'Gallery & Desk' | 'Flat-Lay';
  slot: {
    xPct: number;
    yPct: number;
    wPct: number;
    hPct: number;
  };
  foregroundPreserveMode?: 'hands-top-corners' | 'botanical-bottom-left' | 'none';
  defaultMatPct?: number;
}

export interface CompetitorShop {
  shop: string;
  analyzedSales: string;
  distinctProducts: number;
  topProduct: string;
  topProductSales: number;
  topSharePercent: number;
  formatFocus: string;
  priceBand: string;
  differentiator: string;
  customerValue: string;
  topListings: { rank: string; title: string; sales: number; share?: string }[];
}

export interface VisualPromptItem {
  id: number;
  category: 'Hero' | 'Product & Lifestyle' | 'Infographic';
  label: string;
  aspectRatio: string;
  prompt: string;
  altText: string;
}

export interface ImdbSearchResult {
  imdbId: string;
  title: string;
  year: string;
  stars: string;
  rank: number | null;
  posterUrl: string;
  proxiedPosterUrl: string;
}

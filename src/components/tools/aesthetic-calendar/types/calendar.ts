export type CalendarZoneStyle = 'blur' | 'solid' | 'overlay';

export type CalendarPosition = 
  | 'bottom-band' 
  | 'bottom-card' 
  | 'top-band' 
  | 'side-right' 
  | 'center-overlay';

export type LayoutMode = 
  | 'full-poster' // 100% full bleed photo poster with calendar overlay/band
  | 'framed-poster' // 90% photo with thin aesthetic gallery frame margin
  | 'split-bottom' // 75% photo on top, 25% bottom calendar band
  | 'split-side' // 70% photo, 30% side calendar band
  | 'minimal-hero'; // Large artistic photo with subtle floating calendar

export type WeekStartDay = 0 | 1; // 0 = Sunday, 1 = Monday

export type ImageFilter = 'none' | 'bw' | 'warm' | 'moody' | 'sepia' | 'vintage' | 'soft';

export interface SpecialDate {
  id: string;
  month: number; // 0-11
  day: number; // 1-31
  label: string;
  type: 'heart' | 'dot' | 'circle' | 'star';
  color?: string;
}

export interface PosterSize {
  id: string;
  name: string;
  category: 'ISO Metric' | 'Imperial Print' | 'Social & Digital';
  widthMm: number;
  heightMm: number;
  widthIn: number;
  heightIn: number;
  aspectRatio: number; // width / height
  description: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  nameTr: string;
  fontHeading: string;
  fontBody: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  cardBgColor?: string;
  filter: ImageFilter;
  layout: LayoutMode;
  borderStyle: 'none' | 'thin' | 'double' | 'rounded';
  badgeStyle: 'minimal' | 'serif' | 'clean';
}

export type CanvasLayerType = 'background' | 'color' | 'image' | 'text' | 'calendar';

export interface CanvasLayerBase {
  id: string;
  type: CanvasLayerType;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0 to 1
}

export interface BackgroundLayerItem extends CanvasLayerBase {
  type: 'background';
}

export interface CalendarLayerItem extends CanvasLayerBase {
  type: 'calendar';
}

export interface ImageLayer extends CanvasLayerBase {
  type: 'image';
  url: string;
  x: number; // 0 to 100 (% from left of canvas)
  y: number; // 0 to 100 (% from top of canvas)
  widthPct: number; // 10 to 100 (% width of canvas)
  scale: number; // 0.25 to 4.0 (zoom in/out)
  borderRadius: number; // 0 to 40 px
}

export interface ColorLayer extends CanvasLayerBase {
  type: 'color';
  fillType: 'solid' | 'gradient';
  color: string;
  gradientEnd: string;
  gradientAngle: number; // 0 to 360
  fullCanvas: boolean; // true = fills entire canvas background/overlay; false = movable card/shape
  x: number;
  y: number;
  widthPct: number;
  heightPct: number;
  borderRadius: number;
}

export interface TextLayer extends CanvasLayerBase {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSizePx: number; // responsive scaled px baseline (10 to 120)
  color: string;
  bgColor: string; // 'transparent' or hex
  fontWeight: 'normal' | 'bold';
  italic: boolean;
  uppercase: boolean;
  textAlign: 'left' | 'center' | 'right';
  letterSpacing: 'tight' | 'normal' | 'wide' | 'widest';
  shadowEnabled: boolean;
  x: number;
  y: number;
  widthPct: number;
  scale: number; // zoom / scale 0.25 to 4.0
  rotation: number; // -45 to 45 deg
  borderRadius: number;
}

export type CanvasLayer =
  | BackgroundLayerItem
  | CalendarLayerItem
  | ImageLayer
  | ColorLayer
  | TextLayer;

export interface PosterConfig {
  // Calendar Core
  year: number;
  locale: string;
  weekStart: WeekStartDay;
  selectedMonths: number[]; // Array of month indices 0-11
  monthCountPreset: 1 | 2 | 3 | 4 | 6 | 12 | 'custom';
  showWeekdays: boolean;
  showWeekNumbers: boolean;
  activeSingleMonth: number;
  
  // Size & Orientation
  sizeId: string;
  orientation: 'portrait' | 'landscape' | 'square';
  customWidthIn?: number;
  customHeightIn?: number;
  
  // Layout & Calendar Zone Style
  layout: LayoutMode;
  zoneStyle: CalendarZoneStyle; // 'blur' | 'solid' | 'overlay'
  calendarPosition: CalendarPosition; // 'bottom-band' | 'bottom-card' | 'top-band' | 'side-right' | 'center-overlay'
  calendarFreePos: boolean; // True when user drags calendar frame freely on canvas
  calendarX: number; // 0 to 100 (% of available horizontal slack across canvas)
  calendarY: number; // 0 to 100 (% of available vertical slack across canvas)
  calendarWidthPercent: number; // 28 to 100 (% of canvas width)
  calendarHeightMode: 'auto' | 'custom';
  calendarHeightPercent: number; // 18 to 100 (% of canvas height when custom)
  calendarAlignX: 'left' | 'center' | 'right';
  monthColumns: 'auto' | 1 | 2 | 3 | 4 | 6;
  blurIntensity: number; // 8 to 40 px
  zoneBgColor: string; // Background color for solid or tint for blur
  zoneOpacity: number; // 0.1 to 1.0
  monthGroupScale: number; // 0.6 to 1.8 - scales content within frame safely
  
  // Image & Styling (Base Artwork)
  imageUrl: string | null;
  imageFit: 'contain' | 'cover';
  backdropFill: 'blur-image' | 'solid-color';
  imageScale: number; // 0.3 to 4.0
  imageX: number; // -100 to 100 percentage pan
  imageY: number; // -100 to 100 percentage pan
  imageFilter: ImageFilter;
  imageBorder: boolean;
  framePadding: number; // in mm or percentage (0 to 30)
  borderRadius: number; // 0 to 24px

  // Unified Ordered Layer Stack (Background, Color, Image, Text, Calendar)
  layers: CanvasLayer[];
  activeLayerId: string | null;
  selectedLayerIds?: string[];
  
  // Granular Colors
  bgColor: string;
  textColor: string;
  monthTitleColor: string;
  weekdayHeaderColor: string;
  dayNumberColor: string;
  weekendColor: string;
  titleColor: string;
  accentColor: string;
  textShadowEnabled: boolean;
  
  fontHeading: string;
  fontBody: string;
  headingSizeMultiplier: number;
  daySizeMultiplier: number;
  letterSpacing: 'tight' | 'normal' | 'wide' | 'widest';
  
  // Custom Texts
  mainTitle: string;
  subtitle: string;
  footerQuote: string;
  showYearBadge: boolean;
  yearBadgeStyle?: 'pill' | 'minimal' | 'clean';
  
  // Special Dates
  specialDates: SpecialDate[];
}

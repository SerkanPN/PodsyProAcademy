import { PosterConfig, PosterSize, ThemePreset } from '../types/calendar';

export const POSTER_SIZES: PosterSize[] = [
  {
    id: 'ratio-1-1',
    name: '1:1 Ratio (40 × 40 in)',
    category: 'Social & Digital',
    widthMm: 1016,
    heightMm: 1016,
    widthIn: 40,
    heightIn: 40,
    aspectRatio: 1,
    description: '40 × 40 in'
  },
  {
    id: 'ratio-5-6',
    name: '5:6 Ratio (40 × 48 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1219,
    widthIn: 40,
    heightIn: 48,
    aspectRatio: 5 / 6,
    description: '40 × 48 in'
  },
  {
    id: 'ratio-9-11',
    name: '9:11 Ratio (40 × 48.9 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1242,
    widthIn: 40,
    heightIn: 48.89,
    aspectRatio: 9 / 11,
    description: '40 × 48.9 in'
  },
  {
    id: 'ratio-4-5',
    name: '4:5 Ratio (40 × 50 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1270,
    widthIn: 40,
    heightIn: 50,
    aspectRatio: 4 / 5,
    description: '40 × 50 in'
  },
  {
    id: 'ratio-11-14',
    name: '11:14 Ratio (40 × 50.9 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1293,
    widthIn: 40,
    heightIn: 50.91,
    aspectRatio: 11 / 14,
    description: '40 × 50.9 in'
  },
  {
    id: 'ratio-3-4',
    name: '3:4 Ratio (40 × 53.3 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1355,
    widthIn: 40,
    heightIn: 53.33,
    aspectRatio: 3 / 4,
    description: '40 × 53.3 in'
  },
  {
    id: 'ratio-11-15',
    name: '11:15 Ratio (40 × 54.5 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1385,
    widthIn: 40,
    heightIn: 54.55,
    aspectRatio: 11 / 15,
    description: '40 × 54.5 in'
  },
  {
    id: 'ratio-5-7',
    name: '5:7 Ratio (40 × 56 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1422,
    widthIn: 40,
    heightIn: 56,
    aspectRatio: 5 / 7,
    description: '40 × 56 in'
  },
  {
    id: 'ratio-a1',
    name: 'A1 · ISO Ratio (40 × 56.6 in)',
    category: 'ISO Metric',
    widthMm: 1016,
    heightMm: 1437,
    widthIn: 40,
    heightIn: 56.57,
    aspectRatio: 594 / 841,
    description: '40 × 56.6 in'
  },
  {
    id: 'ratio-7-10',
    name: '7:10 Ratio (40 × 57.1 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1451,
    widthIn: 40,
    heightIn: 57.14,
    aspectRatio: 7 / 10,
    description: '40 × 57.1 in'
  },
  {
    id: 'ratio-27-40',
    name: '27:40 Ratio (40 × 59.3 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1505,
    widthIn: 40,
    heightIn: 59.26,
    aspectRatio: 27 / 40,
    description: '40 × 59.3 in'
  },
  {
    id: 'ratio-2-3',
    name: '2:3 Ratio (40 × 60 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1524,
    widthIn: 40,
    heightIn: 60,
    aspectRatio: 2 / 3,
    description: '40 × 60 in'
  },
  {
    id: 'ratio-11-17',
    name: '11:17 Ratio (40 × 61.8 in)',
    category: 'Imperial Print',
    widthMm: 1016,
    heightMm: 1570,
    widthIn: 40,
    heightIn: 61.82,
    aspectRatio: 11 / 17,
    description: '40 × 61.8 in'
  },
  {
    id: 'ratio-9-16',
    name: '9:16 Ratio (40 × 71.1 in)',
    category: 'Social & Digital',
    widthMm: 1016,
    heightMm: 1806,
    widthIn: 40,
    heightIn: 71.11,
    aspectRatio: 9 / 16,
    description: '40 × 71.1 in'
  }
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'scandi-warm',
    name: 'Scandi Minimalist',
    nameTr: 'Scandi Minimalist (Frosted Glass)',
    fontHeading: "'Cormorant Garamond', serif",
    fontBody: "'Plus Jakarta Sans', sans-serif",
    bgColor: '#FAF7F2',
    textColor: '#2C2825',
    accentColor: '#B08968',
    cardBgColor: 'rgba(255, 255, 255, 0.75)',
    filter: 'warm',
    layout: 'full-poster',
    borderStyle: 'none',
    badgeStyle: 'serif'
  },
  {
    id: 'editorial-vogue',
    name: 'Editorial Vogue',
    nameTr: 'Editorial Vogue (Direct Overlay)',
    fontHeading: "'Playfair Display', serif",
    fontBody: "'Montserrat', sans-serif",
    bgColor: '#1A1817',
    textColor: '#FFFFFF',
    accentColor: '#E0A96D',
    cardBgColor: 'transparent',
    filter: 'bw',
    layout: 'full-poster',
    borderStyle: 'thin',
    badgeStyle: 'serif'
  },
  {
    id: 'botanical-sage',
    name: 'Botanical Sage',
    nameTr: 'Botanical Sage (Frosted Glass)',
    fontHeading: "'DM Serif Display', serif",
    fontBody: "'Plus Jakarta Sans', sans-serif",
    bgColor: '#EFF2EE',
    textColor: '#1D2A20',
    accentColor: '#4A6B56',
    cardBgColor: 'rgba(255, 255, 255, 0.8)',
    filter: 'soft',
    layout: 'full-poster',
    borderStyle: 'rounded',
    badgeStyle: 'clean'
  },
  {
    id: 'terracotta-sun',
    name: 'Terracotta Earth',
    nameTr: 'Terracotta Earth (Solid Panel)',
    fontHeading: "'Playfair Display', serif",
    fontBody: "'Outfit', sans-serif",
    bgColor: '#F9F5F0',
    textColor: '#3A2720',
    accentColor: '#C4623F',
    cardBgColor: '#F9F5F0',
    filter: 'warm',
    layout: 'split-bottom',
    borderStyle: 'none',
    badgeStyle: 'serif'
  },
  {
    id: 'dark-luxury',
    name: 'Midnight Gold',
    nameTr: 'Midnight Gold (Dark Glass)',
    fontHeading: "'Cinzel', serif",
    fontBody: "'Montserrat', sans-serif",
    bgColor: '#121214',
    textColor: '#F5F5F5',
    accentColor: '#D4AF37',
    cardBgColor: 'rgba(18, 18, 20, 0.75)',
    filter: 'moody',
    layout: 'full-poster',
    borderStyle: 'thin',
    badgeStyle: 'clean'
  },
  {
    id: 'gallery-frame',
    name: 'Gallery Mat',
    nameTr: 'Gallery Mat (Crisp White)',
    fontHeading: "'Plus Jakarta Sans', sans-serif",
    fontBody: "'Inter', sans-serif",
    bgColor: '#FFFFFF',
    textColor: '#111111',
    accentColor: '#555555',
    cardBgColor: 'rgba(255, 255, 255, 0.85)',
    filter: 'none',
    layout: 'framed-poster',
    borderStyle: 'thin',
    badgeStyle: 'clean'
  }
];

export const SAMPLE_IMAGES = [
  {
    id: 'architecture',
    name: 'Minimal Arch & Shadows',
    url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    description: 'Neutral beige architecture with warm geometric shadows'
  },
  {
    id: 'couple-wedding',
    name: 'Love & Wedding Moments',
    url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
    description: 'Romantic couple portrait in soft natural golden light'
  },
  {
    id: 'nature-lake',
    name: 'Misty Alpine Lake',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
    description: 'Peaceful misty lake surrounded by evergreen pine trees'
  },
  {
    id: 'floral-botany',
    name: 'Botanical Bloom',
    url: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1200&q=80',
    description: 'Soft warm aesthetic floral arrangement and delicate petals'
  },
  {
    id: 'vintage-interior',
    name: 'Cozy Sunlit Corner',
    url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80',
    description: 'Warm coffee, curated art books, and cozy interior vibes'
  }
];

export interface FontOption {
  id: string;
  name: string;
  value: string;
  category: 'Signature' | 'Vogue' | 'Retro' | 'Handdrawn' | 'Sans-Serif';
  tag: string;
}

export const AVAILABLE_FONTS: FontOption[] = [
  // Signature & Calligraphy (14)
  { id: 'alex-brush', name: 'Alex Brush', value: "'Alex Brush', cursive", category: 'Signature', tag: 'Flowing Signature' },
  { id: 'allura', name: 'Allura', value: "'Allura', cursive", category: 'Signature', tag: 'Delicate Script' },
  { id: 'great-vibes', name: 'Great Vibes', value: "'Great Vibes', cursive", category: 'Signature', tag: 'Luxury Calligraphy' },
  { id: 'herr-von', name: 'Herr Von Muellerhoff', value: "'Herr Von Muellerhoff', cursive", category: 'Signature', tag: 'Vintage Autograph' },
  { id: 'homemade-apple', name: 'Homemade Apple', value: "'Homemade Apple', cursive", category: 'Signature', tag: 'Authentic Signature' },
  { id: 'la-belle', name: 'La Belle Aurore', value: "'La Belle Aurore', cursive", category: 'Signature', tag: 'Poetic Ink' },
  { id: 'mr-de-haviland', name: 'Mr De Haviland', value: "'Mr De Haviland', cursive", category: 'Signature', tag: 'Slanted Pen' },
  { id: 'mrs-saint', name: 'Mrs Saint Delafield', value: "'Mrs Saint Delafield', cursive", category: 'Signature', tag: 'Editorial Signature' },
  { id: 'parisienne', name: 'Parisienne', value: "'Parisienne', cursive", category: 'Signature', tag: 'Parisian Script' },
  { id: 'pinyon-script', name: 'Pinyon Script', value: "'Pinyon Script', cursive", category: 'Signature', tag: 'Royal Flourish' },
  { id: 'reenie-beanie', name: 'Reenie Beanie', value: "'Reenie Beanie', cursive", category: 'Signature', tag: 'Artist Sign-Off' },
  { id: 'sacramento', name: 'Sacramento', value: "'Sacramento', cursive", category: 'Signature', tag: 'Monoline Script' },
  { id: 'satisfy', name: 'Satisfy', value: "'Satisfy', cursive", category: 'Signature', tag: 'Timeless Brush' },
  { id: 'tangerine', name: 'Tangerine', value: "'Tangerine', cursive", category: 'Signature', tag: 'Tall Calligraphy' },

  // Vogue & High-Fashion Editorial (13)
  { id: 'bodoni-moda', name: 'Bodoni Moda', value: "'Bodoni Moda', serif", category: 'Vogue', tag: 'High Fashion Magazine' },
  { id: 'playfair', name: 'Playfair Display', value: "'Playfair Display', serif", category: 'Vogue', tag: 'Luxury Editorial' },
  { id: 'playfair-sc', name: 'Playfair Display SC', value: "'Playfair Display SC', serif", category: 'Vogue', tag: 'Small Caps Vogue' },
  { id: 'cormorant', name: 'Cormorant Garamond', value: "'Cormorant Garamond', serif", category: 'Vogue', tag: 'Graceful Serif' },
  { id: 'cinzel', name: 'Cinzel', value: "'Cinzel', serif", category: 'Vogue', tag: 'Roman Classic' },
  { id: 'cinzel-dec', name: 'Cinzel Decorative', value: "'Cinzel Decorative', serif", category: 'Vogue', tag: 'Ornate Fashion' },
  { id: 'italiana', name: 'Italiana', value: "'Italiana', serif", category: 'Vogue', tag: 'Milan Runway' },
  { id: 'prata', name: 'Prata', value: "'Prata', serif", category: 'Vogue', tag: 'Sharp Contrast Serif' },
  { id: 'gilda', name: 'Gilda Display', value: "'Gilda Display', serif", category: 'Vogue', tag: 'Minimal Editorial' },
  { id: 'marcellus', name: 'Marcellus', value: "'Marcellus', serif", category: 'Vogue', tag: 'Chic Classic' },
  { id: 'fraunces', name: 'Fraunces', value: "'Fraunces', serif", category: 'Vogue', tag: 'Soft Expressive Serif' },
  { id: 'dm-serif', name: 'DM Serif Display', value: "'DM Serif Display', serif", category: 'Vogue', tag: 'Warm Punchy Serif' },
  { id: 'poiret', name: 'Poiret One', value: "'Poiret One', sans-serif", category: 'Vogue', tag: '1920s Art Deco Chic' },

  // Retro & Vintage Poster (14)
  { id: 'abril', name: 'Abril Fatface', value: "'Abril Fatface', serif", category: 'Retro', tag: 'Bold Retro Poster' },
  { id: 'shrikhand', name: 'Shrikhand', value: "'Shrikhand', cursive", category: 'Retro', tag: '70s Groovy Retro' },
  { id: 'righteous', name: 'Righteous', value: "'Righteous', sans-serif", category: 'Retro', tag: 'Mid-Century Modern' },
  { id: 'lobster', name: 'Lobster', value: "'Lobster', cursive", category: 'Retro', tag: '50s Diner Script' },
  { id: 'pacifico', name: 'Pacifico', value: "'Pacifico', cursive", category: 'Retro', tag: 'Surf Vintage Brush' },
  { id: 'oleo', name: 'Oleo Script', value: "'Oleo Script', cursive", category: 'Retro', tag: 'Swash Retro Sign' },
  { id: 'limelight', name: 'Limelight', value: "'Limelight', sans-serif", category: 'Retro', tag: 'Golden Era Cinema' },
  { id: 'monoton', name: 'Monoton', value: "'Monoton', sans-serif", category: 'Retro', tag: '80s Neon Inline' },
  { id: 'bungee', name: 'Bungee', value: "'Bungee', sans-serif", category: 'Retro', tag: 'Bold Urban Poster' },
  { id: 'alfa-slab', name: 'Alfa Slab One', value: "'Alfa Slab One', serif", category: 'Retro', tag: 'Heavy Vintage Slab' },
  { id: 'yeseva', name: 'Yeseva One', value: "'Yeseva One', serif", category: 'Retro', tag: 'Romantic Vintage' },
  { id: 'bebas', name: 'Bebas Neue', value: "'Bebas Neue', sans-serif", category: 'Retro', tag: 'Tall Condensed Poster' },
  { id: 'syne', name: 'Syne', value: "'Syne', sans-serif", category: 'Retro', tag: 'Avant-Garde Display' },
  { id: 'space-mono', name: 'Space Mono', value: "'Space Mono', monospace", category: 'Retro', tag: 'Typewriter Retro' },

  // Handdrawn & Sketchbook (13)
  { id: 'amatic', name: 'Amatic SC', value: "'Amatic SC', cursive", category: 'Handdrawn', tag: 'Sketchbook Caps' },
  { id: 'architects', name: 'Architects Daughter', value: "'Architects Daughter', cursive", category: 'Handdrawn', tag: 'Clean Hand Print' },
  { id: 'caveat', name: 'Caveat', value: "'Caveat', cursive", category: 'Handdrawn', tag: 'Natural Brush' },
  { id: 'covered', name: 'Covered By Your Grace', value: "'Covered By Your Grace', cursive", category: 'Handdrawn', tag: 'Felt Pen Note' },
  { id: 'dancing', name: 'Dancing Script', value: "'Dancing Script', cursive", category: 'Handdrawn', tag: 'Flowing Script' },
  { id: 'fredoka', name: 'Fredoka', value: "'Fredoka', sans-serif", category: 'Handdrawn', tag: 'Playful Rounded' },
  { id: 'gloria', name: 'Gloria Hallelujah', value: "'Gloria Hallelujah', cursive", category: 'Handdrawn', tag: 'Marker Handdrawn' },
  { id: 'indie', name: 'Indie Flower', value: "'Indie Flower', cursive", category: 'Handdrawn', tag: 'Airy Casual Hand' },
  { id: 'kalam', name: 'Kalam', value: "'Kalam', cursive", category: 'Handdrawn', tag: 'Felt-Tip Ink' },
  { id: 'patrick', name: 'Patrick Hand', value: "'Patrick Hand', cursive", category: 'Handdrawn', tag: 'Comic Sketch Pen' },
  { id: 'marker', name: 'Permanent Marker', value: "'Permanent Marker', cursive", category: 'Handdrawn', tag: 'Bold Sharpie' },
  { id: 'rock-salt', name: 'Rock Salt', value: "'Rock Salt', cursive", category: 'Handdrawn', tag: 'Dry Brush Street' },
  { id: 'shadows', name: 'Shadows Into Light', value: "'Shadows Into Light', cursive", category: 'Handdrawn', tag: 'Neat Journal Hand' },

  // Clean Sans-Serif (6)
  { id: 'jakarta', name: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif", category: 'Sans-Serif', tag: 'Modern Geometric' },
  { id: 'montserrat', name: 'Montserrat', value: "'Montserrat', sans-serif", category: 'Sans-Serif', tag: 'Architectural Clean' },
  { id: 'jost', name: 'Jost', value: "'Jost', sans-serif", category: 'Sans-Serif', tag: 'Futura Minimal' },
  { id: 'tenor', name: 'Tenor Sans', value: "'Tenor Sans', sans-serif", category: 'Sans-Serif', tag: 'Editorial Clean' },
  { id: 'outfit', name: 'Outfit', value: "'Outfit', sans-serif", category: 'Sans-Serif', tag: 'Contemporary Soft' },
  { id: 'inter', name: 'Inter', value: "'Inter', sans-serif", category: 'Sans-Serif', tag: 'Crisp Legibility' }
];

export const APP_NAME = 'PODSY PRO - 2027 Calendar Wizard';
export const PUBLISHER_NAME = 'musicposter.shop';

// Alphabetically sorted by English UI label; English ('en-US') is always the default
export const SUPPORTED_LOCALES = [
  { code: 'eu-ES', name: 'Basque', defaultStart: 1 as const },
  { code: 'ca-ES', name: 'Catalan', defaultStart: 1 as const },
  { code: 'zh-CN', name: 'Chinese', defaultStart: 1 as const },
  { code: 'nl-NL', name: 'Dutch', defaultStart: 1 as const },
  { code: 'en-US', name: 'English', defaultStart: 0 as const },
  { code: 'fr-FR', name: 'French', defaultStart: 1 as const },
  { code: 'de-DE', name: 'German', defaultStart: 1 as const },
  { code: 'el-GR', name: 'Greek', defaultStart: 1 as const },
  { code: 'hi-IN', name: 'Hindi', defaultStart: 0 as const },
  { code: 'id-ID', name: 'Indonesian', defaultStart: 1 as const },
  { code: 'it-IT', name: 'Italian', defaultStart: 1 as const },
  { code: 'ja-JP', name: 'Japanese', defaultStart: 0 as const },
  { code: 'ko-KR', name: 'Korean', defaultStart: 0 as const },
  { code: 'pt-PT', name: 'Portuguese', defaultStart: 1 as const },
  { code: 'ru-RU', name: 'Russian', defaultStart: 1 as const },
  { code: 'es-ES', name: 'Spanish', defaultStart: 1 as const },
  { code: 'tr-TR', name: 'Turkish', defaultStart: 1 as const }
];

export const DEFAULT_CONFIG: PosterConfig = {
  // Calendar strictly locked to 2027
  year: 2027,
  locale: 'en-US',
  weekStart: 0, // US Standard: Sunday first
  selectedMonths: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  monthCountPreset: 12,
  showWeekdays: true,
  showWeekNumbers: false,
  activeSingleMonth: 0, // January by default
  
  sizeId: 'ratio-3-4',
  orientation: 'portrait',
  
  // The Artwork is the Hero!
  layout: 'full-poster',
  zoneStyle: 'blur', // 'blur' (Frosted Glass) | 'solid' (Solid Panel) | 'overlay' (Direct on Artwork)
  calendarPosition: 'bottom-band',
  calendarFreePos: false,
  calendarX: 50,
  calendarY: 100,
  calendarWidthPercent: 100,
  calendarHeightMode: 'auto',
  calendarHeightPercent: 38,
  calendarAlignX: 'center',
  monthColumns: 'auto',
  blurIntensity: 24,
  zoneBgColor: 'rgba(0, 0, 0, 0.45)',
  zoneOpacity: 0.85,
  monthGroupScale: 1.0,
  textShadowEnabled: true,
  
  imageUrl: SAMPLE_IMAGES[0].url,
  imageFit: 'contain', // Artwork is NEVER cropped! Original aspect ratio preserved!
  backdropFill: 'blur-image', // Ambient blur fills empty canvas margins if aspect ratios differ
  imageScale: 1,
  imageX: 0,
  imageY: 0,
  imageFilter: 'none',
  imageBorder: false,
  framePadding: 16,
  borderRadius: 12,
  layers: [
    {
      id: 'layer-bg',
      type: 'background',
      name: 'Base Background Photo',
      visible: true,
      locked: false,
      opacity: 1,
    },
    {
      id: 'layer-calendar',
      type: 'calendar',
      name: '2027 Calendar & Months',
      visible: true,
      locked: false,
      opacity: 1,
    },
  ],
  activeLayerId: 'layer-calendar',
  selectedLayerIds: ['layer-calendar'],
  
  // Granular Colors (Full Freedom for the User!)
  bgColor: '#18181B',
  textColor: '#FFFFFF',
  monthTitleColor: '#F5F5F5',
  weekdayHeaderColor: '#E4E4E7',
  dayNumberColor: '#FFFFFF',
  weekendColor: '#FBBF24',
  titleColor: '#F5F5F5',
  accentColor: '#D4AF37',
  
  fontHeading: "'Cormorant Garamond', serif",
  fontBody: "'Plus Jakarta Sans', sans-serif",
  headingSizeMultiplier: 1.0,
  daySizeMultiplier: 1.0,
  letterSpacing: 'wide',
  
  mainTitle: 'OUR 2027 MEMORIES',
  subtitle: 'Moments to cherish · Everyday magic',
  footerQuote: 'Design your days with intention and joy',
  showYearBadge: true,
  yearBadgeStyle: 'pill',
  
  specialDates: [
    { id: '1', month: 0, day: 1, label: "New Year's Day", type: 'star', color: '#D4AF37' },
    { id: '2', month: 1, day: 14, label: "Valentine's Day", type: 'heart', color: '#F43F5E' },
    { id: '3', month: 6, day: 4, label: "Independence Day", type: 'star', color: '#38BDF8' }
  ]
};

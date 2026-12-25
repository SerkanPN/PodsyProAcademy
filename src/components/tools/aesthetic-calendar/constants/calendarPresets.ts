import { UNIFIED_POSTER_RATIOS, resolvePosterDimensions } from '@/lib/tools/poster-dimensions';
import { UNIFIED_POSTER_FONTS } from '@/lib/tools/unified-fonts';
import { PosterConfig, PosterSize, ThemePreset } from '../types/calendar';

export const POSTER_SIZES: PosterSize[] = UNIFIED_POSTER_RATIOS.map((preset) => {
  const d = resolvePosterDimensions(preset.id, 'portrait');
  const id =
    preset.id === 'iso-a'
      ? 'ratio-a1'
      : `ratio-${preset.id.replace(/:/g, '-')}`;
  return {
    id,
    name: `${preset.label} (${d.widthIn} × ${d.heightIn} in)`,
    category:
      preset.id === 'iso-a'
        ? 'ISO Metric'
        : preset.id === '1:1' || preset.id === '9:16' || preset.id === '21:9'
          ? 'Social & Digital'
          : 'Imperial Print',
    widthMm: Math.round(d.widthIn * 25.4),
    heightMm: Math.round(d.heightIn * 25.4),
    widthIn: d.widthIn,
    heightIn: d.heightIn,
    aspectRatio: preset.shortRatio / preset.longRatio,
    description: `${d.widthIn} × ${d.heightIn} in`,
  };
});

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

const _existingCalendarFontNames = new Set(
  AVAILABLE_FONTS.map((f) => f.name.toLowerCase())
);
for (const uf of UNIFIED_POSTER_FONTS) {
  if (_existingCalendarFontNames.has(uf.family.toLowerCase())) continue;
  _existingCalendarFontNames.add(uf.family.toLowerCase());
  const mappedCategory: FontOption['category'] =
    uf.category === 'Script'
      ? 'Signature'
      : uf.category === 'Serif'
        ? 'Vogue'
        : uf.category === 'Display' || uf.category === 'Mono'
          ? 'Retro'
          : 'Sans-Serif';
  AVAILABLE_FONTS.push({
    id: uf.family.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: uf.family,
    value: `'${uf.family}', ${uf.fallback}`,
    category: mappedCategory,
    tag: uf.category,
  });
}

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

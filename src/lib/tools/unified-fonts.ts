export type UnifiedFontCategory =
  | 'All'
  | 'Sans'
  | 'Serif'
  | 'Display'
  | 'Script'
  | 'Mono';

export interface UnifiedFontOption {
  family: string;
  category: Exclude<UnifiedFontCategory, 'All'>;
  weights: number[];
  fallback: string;
  italic?: boolean;
}

export const UNIFIED_FONT_CATEGORIES: UnifiedFontCategory[] = [
  'All',
  'Sans',
  'Serif',
  'Display',
  'Script',
  'Mono',
];

/**
 * Maximal unified font catalog merging every font used across all PodsyPro
 * poster generators plus curated print-grade Google Fonts across all 5 styles.
 */
export const UNIFIED_POSTER_FONTS: UnifiedFontOption[] = [
  // === SANS (46) ===
  { family: 'Inter', category: 'Sans', weights: [300, 400, 500, 600, 700, 800, 900], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Plus Jakarta Sans', category: 'Sans', weights: [400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'DM Sans', category: 'Sans', weights: [400, 500, 700], fallback: 'Helvetica, Arial, sans-serif', italic: true },
  { family: 'Montserrat', category: 'Sans', weights: [300, 400, 500, 600, 700, 800, 900], fallback: 'Helvetica, Arial, sans-serif', italic: true },
  { family: 'Roboto', category: 'Sans', weights: [300, 400, 500, 700, 900], fallback: 'Helvetica, Arial, sans-serif', italic: true },
  { family: 'Roboto Condensed', category: 'Sans', weights: [400, 600, 700], fallback: 'Arial Narrow, sans-serif' },
  { family: 'Open Sans', category: 'Sans', weights: [300, 400, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Lato', category: 'Sans', weights: [300, 400, 700, 900], fallback: 'Helvetica, Arial, sans-serif', italic: true },
  { family: 'Poppins', category: 'Sans', weights: [300, 400, 500, 600, 700, 800, 900], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Raleway', category: 'Sans', weights: [300, 400, 500, 600, 700, 800, 900], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Ubuntu', category: 'Sans', weights: [400, 500, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Nunito', category: 'Sans', weights: [400, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Nunito Sans', category: 'Sans', weights: [400, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Work Sans', category: 'Sans', weights: [300, 400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Manrope', category: 'Sans', weights: [400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Outfit', category: 'Sans', weights: [300, 400, 500, 600, 700, 800, 900], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Urbanist', category: 'Sans', weights: [400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Sora', category: 'Sans', weights: [400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Space Grotesk', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Bricolage Grotesque', category: 'Sans', weights: [400, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Instrument Sans', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Archivo', category: 'Sans', weights: [400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Archivo Narrow', category: 'Sans', weights: [400, 600, 700], fallback: 'Arial Narrow, sans-serif' },
  { family: 'Josefin Sans', category: 'Sans', weights: [300, 400, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Figtree', category: 'Sans', weights: [400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Barlow Condensed', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Arial Narrow, sans-serif' },
  { family: 'Barlow Semi Condensed', category: 'Sans', weights: [400, 600, 700], fallback: 'Arial Narrow, sans-serif' },
  { family: 'Chakra Petch', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Rajdhani', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Exo 2', category: 'Sans', weights: [400, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Kanit', category: 'Sans', weights: [400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'IBM Plex Sans', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Source Sans 3', category: 'Sans', weights: [400, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Fira Sans', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'PT Sans', category: 'Sans', weights: [400, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'PT Sans Narrow', category: 'Sans', weights: [400, 700], fallback: 'Arial Narrow, sans-serif' },
  { family: 'Jost', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Tenor Sans', category: 'Sans', weights: [400], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'League Spartan', category: 'Sans', weights: [400, 600, 700, 800, 900], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Lexend', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Quicksand', category: 'Sans', weights: [400, 500, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Comfortaa', category: 'Sans', weights: [400, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Rubik', category: 'Sans', weights: [400, 500, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Karla', category: 'Sans', weights: [400, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Cabin', category: 'Sans', weights: [400, 600, 700], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Mulish', category: 'Sans', weights: [400, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Heebo', category: 'Sans', weights: [400, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Varela Round', category: 'Sans', weights: [400], fallback: 'Helvetica, Arial, sans-serif' },

  // === SERIF (38) ===
  { family: 'Playfair Display', category: 'Serif', weights: [400, 500, 600, 700, 800, 900], fallback: 'Georgia, serif', italic: true },
  { family: 'Cormorant Garamond', category: 'Serif', weights: [400, 500, 600, 700], fallback: 'Georgia, serif', italic: true },
  { family: 'Bodoni Moda', category: 'Serif', weights: [400, 600, 700, 800, 900], fallback: 'Georgia, serif', italic: true },
  { family: 'Cinzel', category: 'Serif', weights: [400, 500, 600, 700, 800, 900], fallback: 'Georgia, serif' },
  { family: 'Fraunces', category: 'Serif', weights: [400, 600, 700, 800, 900], fallback: 'Georgia, serif', italic: true },
  { family: 'DM Serif Display', category: 'Serif', weights: [400], fallback: 'Georgia, serif', italic: true },
  { family: 'Instrument Serif', category: 'Serif', weights: [400], fallback: 'Georgia, serif', italic: true },
  { family: 'Abril Fatface', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Yeseva One', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Prata', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Rozha One', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Libre Baskerville', category: 'Serif', weights: [400, 700], fallback: 'Georgia, serif', italic: true },
  { family: 'Baskervville', category: 'Serif', weights: [400], fallback: 'Georgia, serif', italic: true },
  { family: 'Libre Caslon Display', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Italiana', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Oranienbaum', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Noto Serif Display', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'Lora', category: 'Serif', weights: [400, 500, 600, 700], fallback: 'Georgia, serif', italic: true },
  { family: 'Merriweather', category: 'Serif', weights: [400, 700, 900], fallback: 'Georgia, serif' },
  { family: 'Crimson Pro', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'Crimson Text', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'EB Garamond', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif', italic: true },
  { family: 'Spectral', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'Vollkorn', category: 'Serif', weights: [400, 600, 700, 800], fallback: 'Georgia, serif' },
  { family: 'Zilla Slab', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'Roboto Slab', category: 'Serif', weights: [400, 600, 700, 800], fallback: 'Georgia, serif' },
  { family: 'Source Serif 4', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'IBM Plex Serif', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'PT Serif', category: 'Serif', weights: [400, 700], fallback: 'Georgia, serif' },
  { family: 'Bitter', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'Arvo', category: 'Serif', weights: [400, 700], fallback: 'Georgia, serif' },
  { family: 'Domine', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'Bree Serif', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Crete Round', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Cardo', category: 'Serif', weights: [400, 700], fallback: 'Georgia, serif' },
  { family: 'Newsreader', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'Literata', category: 'Serif', weights: [400, 600, 700], fallback: 'Georgia, serif' },
  { family: 'Young Serif', category: 'Serif', weights: [400], fallback: 'Georgia, serif' },

  // === DISPLAY (65) ===
  { family: 'Bebas Neue', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Oswald', category: 'Display', weights: [400, 500, 600, 700], fallback: 'Impact, sans-serif' },
  { family: 'Anton', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Archivo Black', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Syne', category: 'Display', weights: [400, 600, 700, 800], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Unbounded', category: 'Display', weights: [400, 600, 700, 900], fallback: 'Helvetica, Arial, sans-serif' },
  { family: 'Dela Gothic One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Rubik Mono One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Gasoek One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Bowlby One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Bowlby One SC', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Bungee', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Bungee Inline', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Bungee Shade', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Bakbak One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Secular One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Russo One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Paytone One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Krona One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Climate Crisis', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Lalezar', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Passion One', category: 'Display', weights: [400, 700, 900], fallback: 'Impact, sans-serif' },
  { family: 'Black Ops One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Staatliches', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Squada One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Fugaz One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Alfa Slab One', category: 'Display', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Ultra', category: 'Display', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Titan One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Chango', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Monoton', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Shrikhand', category: 'Display', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Luckiest Guy', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Rampart One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Bagel Fat One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Rubik Bubbles', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Modak', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Righteous', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Racing Sans One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Calistoga', category: 'Display', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Oi', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Antonio', category: 'Display', weights: [400, 600, 700], fallback: 'sans-serif' },
  { family: 'Big Shoulders Display', category: 'Display', weights: [600, 700, 800, 900], fallback: 'Impact, sans-serif' },
  { family: 'Fjalla One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Teko', category: 'Display', weights: [400, 600, 700], fallback: 'Impact, sans-serif' },
  { family: 'Saira Condensed', category: 'Display', weights: [400, 600, 700], fallback: 'sans-serif' },
  { family: 'Saira Extra Condensed', category: 'Display', weights: [400, 600, 700], fallback: 'sans-serif' },
  { family: 'Pathway Gothic One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'League Gothic', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Orbitron', category: 'Display', weights: [400, 600, 700, 900], fallback: 'sans-serif' },
  { family: 'Audiowide', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Michroma', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Syncopate', category: 'Display', weights: [400, 700], fallback: 'sans-serif' },
  { family: 'Quantico', category: 'Display', weights: [400, 700], fallback: 'sans-serif' },
  { family: 'Limelight', category: 'Display', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Poiret One', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Cinzel Decorative', category: 'Display', weights: [400, 700, 900], fallback: 'Georgia, serif' },
  { family: 'Bangers', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Creepster', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Vampiro One', category: 'Display', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Carter One', category: 'Display', weights: [400], fallback: 'Impact, sans-serif' },
  { family: 'Patua One', category: 'Display', weights: [400], fallback: 'Georgia, serif' },
  { family: 'Chewy', category: 'Display', weights: [400], fallback: 'sans-serif' },
  { family: 'Fredoka', category: 'Display', weights: [400, 500, 600, 700], fallback: 'sans-serif' },
  { family: 'Lobster', category: 'Display', weights: [400], fallback: 'cursive' },

  // === SCRIPT & HANDWRITTEN (22) ===
  { family: 'Dancing Script', category: 'Script', weights: [400, 600, 700], fallback: 'cursive' },
  { family: 'Pacifico', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Caveat', category: 'Script', weights: [400, 600, 700], fallback: 'cursive' },
  { family: 'Great Vibes', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Sacramento', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Satisfy', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Allura', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Alex Brush', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Parisienne', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Pinyon Script', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Tangerine', category: 'Script', weights: [400, 700], fallback: 'cursive' },
  { family: 'Yellowtail', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Courgette', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Kalam', category: 'Script', weights: [400, 700], fallback: 'cursive' },
  { family: 'Permanent Marker', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Rock Salt', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Amatic SC', category: 'Script', weights: [400, 700], fallback: 'cursive' },
  { family: 'Shadows Into Light', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Indie Flower', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Patrick Hand', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Herr Von Muellerhoff', category: 'Script', weights: [400], fallback: 'cursive' },
  { family: 'Mr Dafoe', category: 'Script', weights: [400], fallback: 'cursive' },

  // === MONOSPACE & TYPEWRITER (18) ===
  { family: 'Courier Prime', category: 'Mono', weights: [400, 700], fallback: 'Courier New, monospace', italic: true },
  { family: 'JetBrains Mono', category: 'Mono', weights: [400, 500, 600, 700], fallback: 'Courier New, monospace' },
  { family: 'IBM Plex Mono', category: 'Mono', weights: [400, 500, 600, 700], fallback: 'Courier New, monospace' },
  { family: 'Space Mono', category: 'Mono', weights: [400, 700], fallback: 'Courier New, monospace', italic: true },
  { family: 'Roboto Mono', category: 'Mono', weights: [400, 600, 700], fallback: 'Courier New, monospace' },
  { family: 'Fira Code', category: 'Mono', weights: [400, 600, 700], fallback: 'Courier New, monospace' },
  { family: 'Source Code Pro', category: 'Mono', weights: [400, 600, 700], fallback: 'Courier New, monospace' },
  { family: 'Inconsolata', category: 'Mono', weights: [400, 600, 700], fallback: 'Courier New, monospace' },
  { family: 'Special Elite', category: 'Mono', weights: [400], fallback: 'Courier New, monospace' },
  { family: 'Cutive Mono', category: 'Mono', weights: [400], fallback: 'Courier New, monospace' },
  { family: 'Anonymous Pro', category: 'Mono', weights: [400, 700], fallback: 'Courier New, monospace' },
  { family: 'Azeret Mono', category: 'Mono', weights: [400, 600, 700], fallback: 'Courier New, monospace' },
  { family: 'Share Tech Mono', category: 'Mono', weights: [400], fallback: 'Courier New, monospace' },
  { family: 'Syne Mono', category: 'Mono', weights: [400], fallback: 'Courier New, monospace' },
  { family: 'Major Mono Display', category: 'Mono', weights: [400], fallback: 'Courier New, monospace' },
  { family: 'VT323', category: 'Mono', weights: [400], fallback: 'Courier New, monospace' },
  { family: 'Silkscreen', category: 'Mono', weights: [400, 700], fallback: 'Courier New, monospace' },
  { family: 'Press Start 2P', category: 'Mono', weights: [400], fallback: 'Courier New, monospace' },
];

export const UNIFIED_FONT_NAMES: string[] = UNIFIED_POSTER_FONTS.map((f) => f.family);

export function getUnifiedFontOption(family: string): UnifiedFontOption | undefined {
  const target = (family || '').trim().toLowerCase();
  return UNIFIED_POSTER_FONTS.find((f) => f.family.toLowerCase() === target);
}

export function getUnifiedFontCssStack(family: string): string {
  const found = getUnifiedFontOption(family);
  const clean = found ? found.family : (family || 'Inter').replace(/['"]/g, '').trim();
  return `'${clean}', ${found?.fallback ?? 'system-ui, sans-serif'}`;
}

export function filterUnifiedFonts(
  query: string,
  category: UnifiedFontCategory = 'All'
): UnifiedFontOption[] {
  const q = query.trim().toLowerCase();
  return UNIFIED_POSTER_FONTS.filter((f) => {
    if (category !== 'All' && f.category !== category) return false;
    if (!q) return true;
    return f.family.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
  });
}

function buildGoogleFontsCssUrl(fonts: UnifiedFontOption[]): string {
  const parts = fonts.map((f) => {
    const encoded = f.family.replace(/ /g, '+');
    if (f.weights.length === 1 && f.weights[0] === 400 && !f.italic) {
      return `family=${encoded}`;
    }
    const ws = f.weights.length > 0 ? f.weights : [400, 700];
    if (f.italic) {
      const pairs = [
        ...ws.map((w) => `0,${w}`),
        ...ws.slice(0, 2).map((w) => `1,${w}`),
      ];
      return `family=${encoded}:ital,wght@${pairs.join(';')}`;
    }
    return `family=${encoded}:wght@${ws.join(';')}`;
  });
  return `https://fonts.googleapis.com/css2?${parts.join('&')}&display=swap`;
}

const loadedUnifiedFonts = new Set<string>();
let catalogRequested = false;

export async function ensureUnifiedFontLoaded(
  family: string,
  weight: number = 400
): Promise<void> {
  if (typeof document === 'undefined') return;
  const clean = (family || '').replace(/['"]/g, '').trim();
  if (!clean) return;

  if (!loadedUnifiedFonts.has(clean.toLowerCase())) {
    const opt: UnifiedFontOption = getUnifiedFontOption(clean) ?? {
      family: clean,
      category: 'Sans',
      weights: [400, 600, 700],
      fallback: 'sans-serif',
    };
    const linkId = `podsy-ufont-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = buildGoogleFontsCssUrl([opt]);
      document.head.appendChild(link);
    }
    loadedUnifiedFonts.add(clean.toLowerCase());
  }

  try {
    if (document.fonts?.load) {
      await document.fonts.load(`${weight} 36px "${clean}"`);
    }
  } catch {
    // Graceful fallback when offline
  }
}

export function ensureUnifiedFontsBatchLoaded(families: string[]): void {
  if (typeof document === 'undefined') return;
  const missing: UnifiedFontOption[] = [];
  for (const fam of families) {
    const key = fam.trim().toLowerCase();
    if (!key || loadedUnifiedFonts.has(key)) continue;
    const opt = getUnifiedFontOption(fam);
    if (opt) {
      missing.push(opt);
      loadedUnifiedFonts.add(key);
    }
  }
  if (missing.length === 0) return;

  const chunkSize = 18;
  for (let i = 0; i < missing.length; i += chunkSize) {
    const slice = missing.slice(i, i + chunkSize);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = buildGoogleFontsCssUrl(slice);
    document.head.appendChild(link);
  }
}

export function ensureAllUnifiedFontsLoaded(): void {
  if (typeof document === 'undefined' || catalogRequested) return;
  catalogRequested = true;
  ensureUnifiedFontsBatchLoaded(UNIFIED_FONT_NAMES);
}

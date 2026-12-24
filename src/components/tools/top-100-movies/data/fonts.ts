import { UNIFIED_POSTER_FONTS } from '@/lib/tools/unified-fonts';
import { PosterFontOption } from '../types/studio';

export const POSTER_FONTS: PosterFontOption[] = [
  // Serif & Classic Cinema (16)
  { id: 'playfair-display', name: 'Playfair Display', family: '"Playfair Display", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'cormorant-garamond', name: 'Cormorant Garamond', family: '"Cormorant Garamond", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'cinzel', name: 'Cinzel', family: '"Cinzel", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'bodoni-moda', name: 'Bodoni Moda', family: '"Bodoni Moda", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'libre-baskerville', name: 'Libre Baskerville', family: '"Libre Baskerville", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'lora', name: 'Lora', family: '"Lora", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'merriweather', name: 'Merriweather', family: '"Merriweather", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'dm-serif-display', name: 'DM Serif Display', family: '"DM Serif Display", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'fraunces', name: 'Fraunces', family: '"Fraunces", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'crimson-pro', name: 'Crimson Pro', family: '"Crimson Pro", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'eb-garamond', name: 'EB Garamond', family: '"EB Garamond", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'spectral', name: 'Spectral', family: '"Spectral", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'abril-fatface', name: 'Abril Fatface', family: '"Abril Fatface", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'yeseva-one', name: 'Yeseva One', family: '"Yeseva One", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'prata', name: 'Prata', family: '"Prata", Georgia, serif', category: 'serif', pdfFamily: 'times' },
  { id: 'rozha-one', name: 'Rozha One', family: '"Rozha One", Georgia, serif', category: 'serif', pdfFamily: 'times' },

  // Modern Sans & Swiss Gallery (16)
  { id: 'plus-jakarta-sans', name: 'Plus Jakarta Sans', family: '"Plus Jakarta Sans", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'montserrat', name: 'Montserrat', family: '"Montserrat", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'dm-sans', name: 'DM Sans', family: '"DM Sans", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'manrope', name: 'Manrope', family: '"Manrope", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'outfit', name: 'Outfit', family: '"Outfit", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'poppins', name: 'Poppins', family: '"Poppins", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'raleway', name: 'Raleway', family: '"Raleway", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'work-sans', name: 'Work Sans', family: '"Work Sans", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'nunito-sans', name: 'Nunito Sans', family: '"Nunito Sans", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'urbanist', name: 'Urbanist', family: '"Urbanist", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'sora', name: 'Sora', family: '"Sora", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'syne', name: 'Syne', family: '"Syne", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'archivo', name: 'Archivo', family: '"Archivo", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'bricolage-grotesque', name: 'Bricolage Grotesque', family: '"Bricolage Grotesque", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'josefin-sans', name: 'Josefin Sans', family: '"Josefin Sans", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },
  { id: 'figtree', name: 'Figtree', family: '"Figtree", Helvetica, Arial, sans-serif', category: 'sans', pdfFamily: 'helvetica' },

  // Cinema Display & Marquee (12)
  { id: 'oswald', name: 'Oswald', family: '"Oswald", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'bebas-neue', name: 'Bebas Neue', family: '"Bebas Neue", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'anton', name: 'Anton', family: '"Anton", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'barlow-condensed', name: 'Barlow Condensed', family: '"Barlow Condensed", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'fjalla-one', name: 'Fjalla One', family: '"Fjalla One", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'archivo-black', name: 'Archivo Black', family: '"Archivo Black", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'teko', name: 'Teko', family: '"Teko", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'big-shoulders-display', name: 'Big Shoulders Display', family: '"Big Shoulders Display", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'righteous', name: 'Righteous', family: '"Righteous", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'limelight', name: 'Limelight', family: '"Limelight", Georgia, serif', category: 'display', pdfFamily: 'times' },
  { id: 'poiret-one', name: 'Poiret One', family: '"Poiret One", Helvetica, Arial, sans-serif', category: 'display', pdfFamily: 'helvetica' },
  { id: 'cinzel-decorative', name: 'Cinzel Decorative', family: '"Cinzel Decorative", Georgia, serif', category: 'display', pdfFamily: 'times' },

  // Monospace & Archive Typewriter (6)
  { id: 'jetbrains-mono', name: 'JetBrains Mono', family: '"JetBrains Mono", "Courier New", monospace', category: 'mono', pdfFamily: 'courier' },
  { id: 'ibm-plex-mono', name: 'IBM Plex Mono', family: '"IBM Plex Mono", "Courier New", monospace', category: 'mono', pdfFamily: 'courier' },
  { id: 'space-mono', name: 'Space Mono', family: '"Space Mono", "Courier New", monospace', category: 'mono', pdfFamily: 'courier' },
  { id: 'courier-prime', name: 'Courier Prime', family: '"Courier Prime", "Courier New", monospace', category: 'mono', pdfFamily: 'courier' },
  { id: 'special-elite', name: 'Special Elite', family: '"Special Elite", "Courier New", monospace', category: 'mono', pdfFamily: 'courier' },
  { id: 'vt323', name: 'VT323', family: '"VT323", "Courier New", monospace', category: 'mono', pdfFamily: 'courier' },
];

const existingMovieFontNames = new Set(POSTER_FONTS.map((f) => f.name.toLowerCase()));
for (const uf of UNIFIED_POSTER_FONTS) {
  if (existingMovieFontNames.has(uf.family.toLowerCase())) continue;
  const cat: PosterFontOption['category'] =
    uf.category === 'Serif'
      ? 'serif'
      : uf.category === 'Mono'
        ? 'mono'
        : uf.category === 'Display' || uf.category === 'Script'
          ? 'display'
          : 'sans';
  POSTER_FONTS.push({
    id: uf.family.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: uf.family,
    family: `"${uf.family}", ${uf.fallback}`,
    category: cat,
    pdfFamily: cat === 'serif' ? 'times' : cat === 'mono' ? 'courier' : 'helvetica',
  });
  existingMovieFontNames.add(uf.family.toLowerCase());
}

export function getFontOption(fontName?: string): PosterFontOption {
  if (!fontName) return POSTER_FONTS[0];
  return (
    POSTER_FONTS.find((f) => f.name.toLowerCase() === fontName.toLowerCase()) ||
    POSTER_FONTS[0]
  );
}

export async function ensureCanvasFontsLoaded(fontNames: string[]): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const uniqueNames = Array.from(new Set(fontNames.filter(Boolean)));
  await Promise.all(
    uniqueNames.flatMap((name) => {
      const opt = getFontOption(name);
      return [
        document.fonts.load(`400 24px ${opt.family}`).catch(() => []),
        document.fonts.load(`700 24px ${opt.family}`).catch(() => []),
      ];
    })
  );
}

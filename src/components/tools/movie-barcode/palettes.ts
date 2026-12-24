export interface FilmBarcodePreset {
  id: string;
  title: string;
  year: string;
  directedBy: string;
  writtenBy: string;
  starring: string;
  musicBy: string;
  /** Chronological color stops from opening scene -> acts -> climax -> credits */
  stops: string[];
}

export const FILM_BARCODE_PRESETS: FilmBarcodePreset[] = [
  {
    id: 'dune-2021',
    title: 'DUNE',
    year: '2021',
    directedBy: 'DENIS VILLENEUVE',
    writtenBy: 'JON SPAIHTS · DENIS VILLENEUVE',
    starring: 'TIMOTHEE CHALAMET · REBECCA FERGUSON',
    musicBy: 'HANS ZIMMER',
    stops: [
      '#1C1A16',
      '#4A4032',
      '#8C7B63',
      '#2B363C',
      '#5C5343',
      '#B89C6D',
      '#D6B984',
      '#9E7D4F',
      '#3B2E22',
      '#141311',
      '#6E5E47',
      '#C9AE7E',
      '#2A241B',
      '#121210',
    ],
  },
  {
    id: 'blade-runner-2049',
    title: 'BLADE RUNNER 2049',
    year: '2017',
    directedBy: 'DENIS VILLENEUVE',
    writtenBy: 'HAMPTON FANCHER · MICHAEL GREEN',
    starring: 'RYAN GOSLING · HARRISON FORD · ANA DE ARMAS',
    musicBy: 'HANS ZIMMER · BENJAMIN WALLFISCH',
    stops: [
      '#101820',
      '#263945',
      '#4D6A73',
      '#1B252E',
      '#783E26',
      '#D97B29',
      '#E89838',
      '#A65322',
      '#1E262E',
      '#2D5C70',
      '#8A3B6E',
      '#161A20',
      '#B8D4DF',
      '#0E1216',
    ],
  },
  {
    id: 'interstellar',
    title: 'INTERSTELLAR',
    year: '2014',
    directedBy: 'CHRISTOPHER NOLAN',
    writtenBy: 'JONATHAN NOLAN · CHRISTOPHER NOLAN',
    starring: 'MATTHEW MCCONAUGHEY · ANNE HATHAWAY',
    musicBy: 'HANS ZIMMER',
    stops: [
      '#8C724A',
      '#C9B082',
      '#544736',
      '#1A2433',
      '#0B0E14',
      '#7C9AB5',
      '#DAE3EB',
      '#223042',
      '#D99F4C',
      '#12141A',
      '#3D2A20',
      '#9E8A72',
      '#181D26',
      '#090B0F',
    ],
  },
  {
    id: 'grand-budapest',
    title: 'THE GRAND BUDAPEST HOTEL',
    year: '2014',
    directedBy: 'WES ANDERSON',
    writtenBy: 'WES ANDERSON',
    starring: 'RALPH FIENNES · TONY REVOLORI',
    musicBy: 'ALEXANDRE DESPLAT',
    stops: [
      '#D99AA5',
      '#E8C5CF',
      '#7B3F5E',
      '#D6B28B',
      '#8A9FB5',
      '#C44C62',
      '#E6D3B8',
      '#4F354C',
      '#A67B68',
      '#D497A6',
      '#2D3442',
      '#6E4E5D',
      '#E0BFC6',
      '#291D24',
    ],
  },
  {
    id: 'oppenheimer',
    title: 'OPPENHEIMER',
    year: '2023',
    directedBy: 'CHRISTOPHER NOLAN',
    writtenBy: 'CHRISTOPHER NOLAN',
    starring: 'CILLIAN MURPHY · EMILY BLUNT · MATT DAMON',
    musicBy: 'LUDWIG GORANSSON',
    stops: [
      '#23211E',
      '#6B5642',
      '#C47D3B',
      '#3D3B38',
      '#8C8881',
      '#D9D5CE',
      '#B54E22',
      '#F2A84B',
      '#2A2420',
      '#595652',
      '#1C1B1A',
      '#9C8E7C',
      '#2E2C29',
      '#121211',
    ],
  },
  {
    id: 'la-la-land',
    title: 'LA LA LAND',
    year: '2016',
    directedBy: 'DAMIEN CHAZELLE',
    writtenBy: 'DAMIEN CHAZELLE',
    starring: 'RYAN GOSLING · EMMA STONE',
    musicBy: 'JUSTIN HURWITZ',
    stops: [
      '#2C3E8C',
      '#6B4A9E',
      '#D9863B',
      '#1A2454',
      '#E8BE38',
      '#4A2E7A',
      '#C94F6D',
      '#223470',
      '#F2D16B',
      '#1C2754',
      '#5A3987',
      '#D97B48',
      '#181D3B',
      '#0D1021',
    ],
  },
  {
    id: 'the-matrix',
    title: 'THE MATRIX',
    year: '1999',
    directedBy: 'LANA WACHOWSKI · LILLY WACHOWSKI',
    writtenBy: 'LANA WACHOWSKI · LILLY WACHOWSKI',
    starring: 'KEANU REEVES · LAURENCE FISHBURNE',
    musicBy: 'DON DAVIS',
    stops: [
      '#09120B',
      '#1B3621',
      '#325E3A',
      '#142419',
      '#4F8758',
      '#1B2E22',
      '#689E6F',
      '#0D1710',
      '#254A2C',
      '#101C13',
      '#3F7347',
      '#0B140D',
      '#2A5231',
      '#060A07',
    ],
  },
  {
    id: 'mad-max-fury-road',
    title: 'MAD MAX: FURY ROAD',
    year: '2015',
    directedBy: 'GEORGE MILLER',
    writtenBy: 'GEORGE MILLER · BRENDAN MCCARTHY',
    starring: 'TOM HARDY · CHARLIZE THERON',
    musicBy: 'JUNKIE XL',
    stops: [
      '#C97D38',
      '#E8A64D',
      '#78421B',
      '#3B5973',
      '#1B3654',
      '#D98632',
      '#F2C166',
      '#5C3216',
      '#294B6E',
      '#D46A28',
      '#402412',
      '#E3A146',
      '#332218',
      '#140E0A',
    ],
  },
  {
    id: 'inception',
    title: 'INCEPTION',
    year: '2010',
    directedBy: 'CHRISTOPHER NOLAN',
    writtenBy: 'CHRISTOPHER NOLAN',
    starring: 'LEONARDO DICAPRIO · JOSEPH GORDON-LEVITT',
    musicBy: 'HANS ZIMMER',
    stops: [
      '#1C2A36',
      '#3A4D5E',
      '#788B99',
      '#283440',
      '#A68A64',
      '#4A5E6E',
      '#C9D4DC',
      '#1D2833',
      '#5B6E7D',
      '#8C7250',
      '#2E3D4A',
      '#182028',
      '#647380',
      '#0E1217',
    ],
  },
  {
    id: 'her',
    title: 'HER',
    year: '2013',
    directedBy: 'SPIKE JONZE',
    writtenBy: 'SPIKE JONZE',
    starring: 'JOAQUIN PHOENIX · SCARLETT JOHANSSON',
    musicBy: 'ARCADE FIRE · OWEN PALLETT',
    stops: [
      '#B83B2E',
      '#D96B4C',
      '#E8B49A',
      '#7A362E',
      '#D49B6A',
      '#C44B3B',
      '#F0D2BA',
      '#8C4A3E',
      '#E07B5A',
      '#5A3936',
      '#C96852',
      '#EAE0D5',
      '#6E4C46',
      '#291D1B',
    ],
  },
  {
    id: 'parasite',
    title: 'PARASITE',
    year: '2019',
    directedBy: 'BONG JOON HO',
    writtenBy: 'BONG JOON HO · HAN JIN-WON',
    starring: 'SONG KANG-HO · LEE SUN-KYUN · CHO YEO-JEONG',
    musicBy: 'JUNG JAE-IL',
    stops: [
      '#3A4235',
      '#6E7A65',
      '#999E8C',
      '#4C5447',
      '#8C7B63',
      '#283630',
      '#1E2A26',
      '#5A6355',
      '#C4B89E',
      '#182224',
      '#46544E',
      '#788072',
      '#232B27',
      '#101412',
    ],
  },
  {
    id: 'space-odyssey',
    title: '2001: A SPACE ODYSSEY',
    year: '1968',
    directedBy: 'STANLEY KUBRICK',
    writtenBy: 'STANLEY KUBRICK · ARTHUR C. CLARKE',
    starring: 'KEIR DULLEA · GARY LOCKWOOD',
    musicBy: 'RICHARD STRAUSS · JOHANN STRAUSS II',
    stops: [
      '#54422B',
      '#8C6D46',
      '#D4D6D9',
      '#121417',
      '#B52E28',
      '#2B2E36',
      '#E8EAED',
      '#0A0B0D',
      '#8C2B4D',
      '#3B78C9',
      '#D99B2B',
      '#245940',
      '#D8DCE0',
      '#0D0E12',
    ],
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [40, 40, 40];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Expands a film's chronological color keyframes into crisp stripe RGB slices
 * with organic scene cuts and tonal pacing.
 */
export function generateFilmStripesFromStops(
  stops: string[],
  stripeCount: number,
  seed = 1
): string[][] {
  const safeStops = stops.length >= 2 ? stops : ['#2b2620', '#6e5c45', '#171614'];
  const rgbStops = safeStops.map(hexToRgb);
  const stripes: string[][] = [];

  // Deterministic PRNG for repeatable scene variation
  let s = Math.max(1, seed) * 2654435761;
  const rand = () => {
    s = (s ^ (s << 13)) >>> 0;
    s = (s ^ (s >>> 17)) >>> 0;
    s = (s ^ (s << 5)) >>> 0;
    return (s % 10000) / 10000;
  };

  let sceneDrift = 0;
  let sceneLightness = 1;
  let sceneCutRemaining = 0;

  for (let i = 0; i < stripeCount; i++) {
    if (sceneCutRemaining <= 0) {
      sceneCutRemaining = 2 + Math.floor(rand() * 9);
      sceneDrift = (rand() - 0.5) * 0.22;
      sceneLightness = 0.72 + rand() * 0.52;
    }
    sceneCutRemaining--;

    const t = Math.max(0, Math.min(1, i / Math.max(1, stripeCount - 1) + sceneDrift * 0.14));
    const scaled = t * (rgbStops.length - 1);
    const idx = Math.min(rgbStops.length - 2, Math.floor(scaled));
    const frac = scaled - idx;

    const c0 = rgbStops[idx];
    const c1 = rgbStops[idx + 1];

    const microJitter = (rand() - 0.5) * 16;
    const baseR = (c0[0] + (c1[0] - c0[0]) * frac) * sceneLightness + microJitter;
    const baseG = (c0[1] + (c1[1] - c0[1]) * frac) * sceneLightness + microJitter;
    const baseB = (c0[2] + (c1[2] - c0[2]) * frac) * sceneLightness + microJitter;

    // 5 vertical bands per stripe (top sky/ceiling -> midframe -> bottom shadows) for rich vertical slit depth
    const topBand = rgbToHex(baseR * 0.94, baseG * 0.94, baseB * 0.98);
    const upperMid = rgbToHex(baseR * 1.06, baseG * 1.05, baseB * 1.03);
    const center = rgbToHex(baseR * 1.1, baseG * 1.08, baseB * 1.05);
    const lowerMid = rgbToHex(baseR * 0.88, baseG * 0.86, baseB * 0.84);
    const bottom = rgbToHex(baseR * 0.68, baseG * 0.66, baseB * 0.64);

    stripes.push([topBand, upperMid, center, lowerMid, bottom]);
  }

  return stripes;
}

export interface TwoLineLayoutResult {
  lines: string[];
  fontSize: number;
  hasInlineYearOnLine2: boolean;
}

let sharedMeasureCtx: CanvasRenderingContext2D | null = null;

export function measureBrowserTextWidth(
  text: string,
  fontFamily: string,
  fontWeight: number | string,
  fontSizePx: number
): number {
  if (typeof document === 'undefined') {
    return text.length * fontSizePx * 0.54;
  }
  if (!sharedMeasureCtx) {
    const c = document.createElement('canvas');
    sharedMeasureCtx = c.getContext('2d');
  }
  if (!sharedMeasureCtx) {
    return text.length * fontSizePx * 0.54;
  }
  sharedMeasureCtx.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`;
  return sharedMeasureCtx.measureText(text).width;
}

function wrapWordsByMeasure(
  text: string,
  maxWidth: number,
  fontSize: number,
  measureWidth: (t: string, size: number) => number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (measureWidth(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function splitEvenlyIntoTwoLines(
  text: string,
  measureWidth: (t: string, size: number) => number,
  fontSize: number
): [string, string] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [text, ''];
  let bestIdx = 1;
  let bestMax = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const wMax = Math.max(measureWidth(l1, fontSize), measureWidth(l2, fontSize));
    if (wMax < bestMax) {
      bestMax = wMax;
      bestIdx = i;
    }
  }
  return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
}

/**
 * Enforces strictly at most 2 lines under every poster slot:
 * - If the film title fits on Line 1 alone -> Line 1 = Title, Line 2 = Year.
 * - If the film title wraps onto Line 2 -> Line 1 = Title start, Line 2 = Title end + (Year).
 * Never truncates with '...' and never opens a 3rd line.
 */
export function fitTwoLineMovieLabel(
  title: string,
  year: string,
  maxWidth: number,
  baseFontSize: number,
  measureWidth: (text: string, fontSize: number) => number
): TwoLineLayoutResult {
  const cleanTitle = title.trim();
  const cleanYear = year.trim();

  if (measureWidth(cleanTitle, baseFontSize) <= maxWidth * 0.96) {
    return {
      lines: cleanYear ? [cleanTitle, cleanYear] : [cleanTitle],
      fontSize: baseFontSize,
      hasInlineYearOnLine2: false,
    };
  }

  const combined = cleanYear ? `${cleanTitle} (${cleanYear})` : cleanTitle;
  let fontSize = baseFontSize;
  const minFontSize = baseFontSize * 0.44;
  let lines = wrapWordsByMeasure(combined, maxWidth * 0.97, fontSize, measureWidth);

  while (lines.length > 2 && fontSize > minFontSize) {
    fontSize *= 0.91;
    lines = wrapWordsByMeasure(combined, maxWidth * 0.97, fontSize, measureWidth);
  }

  if (lines.length > 2) {
    const [l1, l2] = splitEvenlyIntoTwoLines(combined, measureWidth, fontSize);
    lines = l2 ? [l1, l2] : [l1];
  }

  while (
    lines.some((ln) => measureWidth(ln, fontSize) > maxWidth * 0.98) &&
    fontSize > baseFontSize * 0.35
  ) {
    fontSize *= 0.93;
  }

  return {
    lines: lines.slice(0, 2),
    fontSize,
    hasInlineYearOnLine2: true,
  };
}

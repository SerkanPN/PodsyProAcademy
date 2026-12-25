import QRCode from 'qrcode';
import { getUnifiedFontCssStack } from '@/lib/tools/unified-fonts';
import type {
  StudioBorderStyle,
  StudioFilters,
  StudioIconKind,
  StudioImageFit,
  StudioShapeKind,
} from './studio-types';
import { clamp, hexToRgba, seededRand } from './studio-utils';

const qrCanvasCache = new Map<string, HTMLCanvasElement>();

export function getOrBuildQrCanvas(value: string, fg: string, bg: string): HTMLCanvasElement | null {
  const safeVal = (value || 'https://podsy.pro').trim();
  const key = `${safeVal}|${fg}|${bg}`;
  const cached = qrCanvasCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  QRCode.toCanvas(
    c,
    safeVal,
    { width: 256, margin: 1, color: { dark: fg || '#111111', light: bg || '#ffffff' } },
    () => {
      // Async draw completes quickly; subsequent renders hit cache immediately
    }
  );
  if (qrCanvasCache.size > 32) {
    const firstKey = qrCanvasCache.keys().next().value;
    if (firstKey) qrCanvasCache.delete(firstKey);
  }
  qrCanvasCache.set(key, c);
  return c;
}

export async function ensureQrCanvasReady(
  value: string,
  fg: string,
  bg: string
): Promise<HTMLCanvasElement> {
  const safeVal = (value || 'https://podsy.pro').trim();
  const key = `${safeVal}|${fg}|${bg}`;
  const cached = qrCanvasCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  await QRCode.toCanvas(c, safeVal, {
    width: 256,
    margin: 1,
    color: { dark: fg || '#111111', light: bg || '#ffffff' },
  });
  qrCanvasCache.set(key, c);
  return c;
}

export function fontSpec(
  family: string | undefined,
  sizePx: number,
  weight: number | string = 400,
  style: 'normal' | 'italic' = 'normal'
): string {
  const stack = getUnifiedFontCssStack(family || 'DM Sans');
  return `${style} ${weight} ${Math.max(1, sizePx).toFixed(1)}px ${stack}`;
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawFittedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  fit: StudioImageFit = 'cover',
  opts?: {
    panX?: number;
    panY?: number;
    zoom?: number;
    cropX?: number;
    cropY?: number;
    cropW?: number;
    cropH?: number;
  }
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const cropX = clamp(opts?.cropX ?? 0, 0, 95) / 100;
  const cropY = clamp(opts?.cropY ?? 0, 0, 95) / 100;
  const cropW = clamp(opts?.cropW ?? 100, 5, 100) / 100;
  const cropH = clamp(opts?.cropH ?? 100, 5, 100) / 100;

  const sx = iw * cropX;
  const sy = ih * cropY;
  const sw = Math.max(1, iw * Math.min(cropW, 1 - cropX));
  const sh = Math.max(1, ih * Math.min(cropH, 1 - cropY));

  const zoom = clamp((opts?.zoom ?? 100) / 100, 0.25, 4);
  const panX = ((opts?.panX ?? 0) / 100) * dw;
  const panY = ((opts?.panY ?? 0) / 100) * dh;

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  if (fit === 'fill') {
    const fw = dw * zoom;
    const fh = dh * zoom;
    ctx.drawImage(img, sx, sy, sw, sh, dx + (dw - fw) / 2 + panX, dy + (dh - fh) / 2 + panY, fw, fh);
  } else {
    const srcRatio = sw / sh;
    const dstRatio = dw / dh;
    let rw = dw;
    let rh = dh;
    if (fit === 'cover') {
      if (srcRatio > dstRatio) {
        rh = dh;
        rw = rh * srcRatio;
      } else {
        rw = dw;
        rh = rw / srcRatio;
      }
    } else {
      if (srcRatio > dstRatio) {
        rw = dw;
        rh = rw / srcRatio;
      } else {
        rh = dh;
        rw = rh * srcRatio;
      }
    }
    rw *= zoom;
    rh *= zoom;
    ctx.drawImage(img, sx, sy, sw, sh, dx + (dw - rw) / 2 + panX, dy + (dh - rh) / 2 + panY, rw, rh);
  }
  ctx.restore();
}

export function applyCanvasBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  width: number,
  color: string,
  style: StudioBorderStyle,
  radius: number
): void {
  if (width <= 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (style === 'dashed') ctx.setLineDash([width * 3, width * 2]);
  else if (style === 'dotted') ctx.setLineDash([width, width * 1.5]);
  else ctx.setLineDash([]);

  roundRectPath(ctx, x + width / 2, y + width / 2, w - width, h - width, radius);
  ctx.stroke();

  if (style === 'double' && w > width * 6 && h > width * 6) {
    ctx.lineWidth = Math.max(1, width * 0.45);
    const inset = width * 1.8;
    roundRectPath(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(0, radius - inset));
    ctx.stroke();
  }
  ctx.restore();
}

export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 12
): string[] {
  const paragraphs = (text || '').split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) return lines;
      }
    }
    lines.push(current);
    if (lines.length >= maxLines) return lines;
  }
  return lines;
}

export function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingPx: number,
  align: CanvasTextAlign = 'center'
): void {
  if (!text) return;
  if (!trackingPx || Math.abs(trackingPx) < 0.1) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + trackingPx * Math.max(0, chars.length - 1);
  let cursor = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + trackingPx;
  }
}

export function drawArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  curveDeg: number,
  font: string,
  color: string,
  trackingPx = 0
): void {
  if (!text) return;
  const chars = Array.from(text);
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const totalArc = (clamp(curveDeg, -360, 360) * Math.PI) / 180;
  if (Math.abs(totalArc) < 0.05) {
    drawTrackedText(ctx, text, cx, cy, trackingPx, 'center');
    ctx.restore();
    return;
  }

  const startAngle = -Math.PI / 2 - totalArc / 2;
  const step = totalArc / Math.max(1, chars.length - 1 || 1);
  for (let i = 0; i < chars.length; i++) {
    const a = startAngle + step * i;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

export function drawBarcodeGraphic(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color = '#111111',
  caption?: string
): void {
  const rand = seededRand(
    Array.from(value || '8802026').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
  );
  const barH = caption ? h * 0.78 : h;
  const barCount = Math.max(24, Math.min(72, Math.floor(w / 3.5)));
  const unitW = w / barCount;

  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < barCount; i++) {
    const isGuard = i < 2 || i >= barCount - 2 || i === Math.floor(barCount / 2);
    const draw = isGuard || rand() > 0.36;
    if (!draw) continue;
    const bw = Math.max(1, unitW * (isGuard ? 0.65 : 0.45 + rand() * 0.45));
    ctx.fillRect(x + i * unitW, y, bw, barH);
  }
  if (caption) {
    ctx.font = fontSpec('IBM Plex Mono', Math.max(8, h * 0.16), 500);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawTrackedText(ctx, caption, x + w / 2, y + barH + h * 0.04, Math.max(0.5, w * 0.008), 'center');
  }
  ctx.restore();
}

export function drawShapeGraphic(
  ctx: CanvasRenderingContext2D,
  kind: StudioShapeKind,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke: string,
  strokeWidth: number
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeWidth;

  if (kind === 'rect') {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
  } else if (kind === 'rounded-rect') {
    roundRectPath(ctx, x, y, w, h, Math.min(w, h) * 0.14);
  } else if (kind === 'pill') {
    roundRectPath(ctx, x, y, w, h, Math.min(w, h) / 2);
  } else if (kind === 'circle' || kind === 'ring') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (kind === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
  } else if (kind === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(x + w, cy);
    ctx.lineTo(cx, y + h);
    ctx.lineTo(x, cy);
    ctx.closePath();
  } else if (kind === 'star') {
    ctx.beginPath();
    const outerR = Math.min(w, h) / 2;
    const innerR = outerR * 0.44;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (kind === 'heart') {
    ctx.beginPath();
    const topY = y + h * 0.3;
    ctx.moveTo(cx, y + h * 0.92);
    ctx.bezierCurveTo(x + w * 0.04, y + h * 0.6, x + w * 0.04, y + h * 0.12, cx, topY);
    ctx.bezierCurveTo(x + w * 0.96, y + h * 0.12, x + w * 0.96, y + h * 0.6, cx, y + h * 0.92);
    ctx.closePath();
  }

  if (kind !== 'ring') ctx.fill();
  if (strokeWidth > 0 || kind === 'ring') {
    if (kind === 'ring' && strokeWidth <= 0) ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawVectorIcon(
  ctx: CanvasRenderingContext2D,
  kind: StudioIconKind,
  cx: number,
  cy: number,
  size: number,
  color: string
): void {
  const s = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'pin') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.25, s * 0.45, Math.PI, 0, false);
    ctx.quadraticCurveTo(s * 0.45, s * 0.25, 0, s * 0.85);
    ctx.quadraticCurveTo(-s * 0.45, s * 0.25, -s * 0.45, -s * 0.25);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, -s * 0.25, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'heart') {
    drawShapeGraphic(ctx, 'heart', -s, -s, s * 2, s * 2, color, color, 0);
  } else if (kind === 'star') {
    drawShapeGraphic(ctx, 'star', -s, -s, s * 2, s * 2, color, color, 0);
  } else if (kind === 'compass') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.6);
    ctx.lineTo(s * 0.22, 0);
    ctx.lineTo(0, s * 0.6);
    ctx.lineTo(-s * 0.22, 0);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'music') {
    ctx.beginPath();
    ctx.arc(-s * 0.35, s * 0.48, s * 0.22, 0, Math.PI * 2);
    ctx.arc(s * 0.42, s * 0.34, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, s * 0.45);
    ctx.lineTo(-s * 0.15, -s * 0.55);
    ctx.lineTo(s * 0.62, -s * 0.7);
    ctx.lineTo(s * 0.62, s * 0.32);
    ctx.stroke();
  } else if (kind === 'plane') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(s * 0.18, -s * 0.18);
    ctx.lineTo(s * 0.88, s * 0.25);
    ctx.lineTo(s * 0.88, s * 0.42);
    ctx.lineTo(s * 0.18, s * 0.18);
    ctx.lineTo(s * 0.15, s * 0.62);
    ctx.lineTo(s * 0.42, s * 0.82);
    ctx.lineTo(-s * 0.42, s * 0.82);
    ctx.lineTo(-s * 0.15, s * 0.62);
    ctx.lineTo(-s * 0.18, s * 0.18);
    ctx.lineTo(-s * 0.88, s * 0.42);
    ctx.lineTo(-s * 0.88, s * 0.25);
    ctx.lineTo(-s * 0.18, -s * 0.18);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'wifi') {
    for (const r of [0.85, 0.56, 0.28]) {
      ctx.beginPath();
      ctx.arc(0, s * 0.45, s * r, Math.PI * 1.22, Math.PI * 1.78);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, s * 0.5, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'vinyl') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, size * 0.04);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#F1641E';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'camera') {
    roundRectPath(ctx, -s * 0.85, -s * 0.48, s * 1.7, s * 1.15, s * 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, s * 0.08, s * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(-s * 0.3, -s * 0.72, s * 0.6, s * 0.24);
  } else if (kind === 'film') {
    roundRectPath(ctx, -s * 0.85, -s * 0.65, s * 1.7, s * 1.3, s * 0.12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, -s * 0.65);
    ctx.lineTo(-s * 0.45, s * 0.65);
    ctx.moveTo(s * 0.45, -s * 0.65);
    ctx.lineTo(s * 0.45, s * 0.65);
    ctx.stroke();
  } else if (kind === 'award') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.2, s * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.28, s * 0.25);
    ctx.lineTo(-s * 0.4, s * 0.88);
    ctx.lineTo(0, s * 0.66);
    ctx.lineTo(s * 0.4, s * 0.88);
    ctx.lineTo(s * 0.28, s * 0.25);
    ctx.stroke();
  } else {
    // sparkle
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.quadraticCurveTo(0, 0, s * 0.9, 0);
    ctx.quadraticCurveTo(0, 0, 0, s * 0.9);
    ctx.quadraticCurveTo(0, 0, -s * 0.9, 0);
    ctx.quadraticCurveTo(0, 0, 0, -s * 0.9);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWaveformGraphic(
  ctx: CanvasRenderingContext2D,
  samples: number[],
  x: number,
  y: number,
  w: number,
  h: number,
  opts: {
    mode: 'bars' | 'mirror' | 'line' | 'circle';
    density: number;
    thickness: number;
    colors: string[];
    solid: boolean;
    gradAngle: number;
  }
): void {
  const list = samples.length ? samples : [0.3, 0.7, 0.5, 0.9, 0.4, 0.8, 0.6, 0.3];
  const n = clamp(Math.round(opts.density), 16, 140);
  const cols = opts.colors.length ? opts.colors : ['#F1641E', '#1E1B18'];

  let fillStyle: string | CanvasGradient = cols[0];
  if (!opts.solid && cols.length > 1) {
    const rad = (opts.gradAngle * Math.PI) / 180;
    const gx = Math.cos(rad) * w * 0.5;
    const gy = Math.sin(rad) * h * 0.5;
    const g = ctx.createLinearGradient(x + w / 2 - gx, y + h / 2 - gy, x + w / 2 + gx, y + h / 2 + gy);
    cols.forEach((c, idx) => g.addColorStop(idx / Math.max(1, cols.length - 1), c));
    fillStyle = g;
  }

  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.strokeStyle = fillStyle;

  if (opts.mode === 'circle') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const baseR = Math.min(w, h) * 0.28;
    const maxLen = Math.min(w, h) * 0.2;
    ctx.lineWidth = Math.max(1.5, opts.thickness);
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const val = list[Math.floor((i / n) * list.length)] ?? 0.5;
      const r1 = baseR;
      const r2 = baseR + val * maxLen;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }
  } else if (opts.mode === 'line') {
    ctx.lineWidth = Math.max(2, opts.thickness);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const val = list[Math.floor((i / n) * list.length)] ?? 0.5;
      const px = x + (i / (n - 1)) * w;
      const py = y + h / 2 + Math.sin(i * 1.4) * (val * h * 0.45);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    const gap = w / n;
    const bw = clamp(opts.thickness * (gap / 8), 1.5, gap * 0.82);
    for (let i = 0; i < n; i++) {
      const val = list[Math.floor((i / n) * list.length)] ?? 0.5;
      const bh = Math.max(4, val * h * (opts.mode === 'mirror' ? 0.92 : 0.78));
      const bx = x + i * gap + (gap - bw) / 2;
      const by = opts.mode === 'mirror' ? y + (h - bh) / 2 : y + h - bh;
      roundRectPath(ctx, bx, by, bw, bh, bw / 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawPlayerBarGraphic(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: {
    color: string;
    accent: string;
    progress: number;
    start: string;
    end: string;
    showHeart: boolean;
    title?: string;
    artist?: string;
    fontFamily?: string;
  }
): void {
  const cy = y + h * 0.42;
  ctx.save();
  ctx.fillStyle = opts.color;
  ctx.strokeStyle = opts.color;

  if (opts.title) {
    ctx.font = fontSpec(opts.fontFamily || 'DM Sans', Math.max(12, h * 0.2), 700);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(opts.title, x, y);
    if (opts.artist) {
      ctx.globalAlpha = 0.7;
      ctx.font = fontSpec(opts.fontFamily || 'DM Sans', Math.max(10, h * 0.14), 500);
      ctx.fillText(opts.artist, x, y + h * 0.23);
      ctx.globalAlpha = 1;
    }
    if (opts.showHeart) {
      drawVectorIcon(ctx, 'heart', x + w - h * 0.14, y + h * 0.16, h * 0.22, opts.accent);
    }
  }

  // Progress track
  const barY = cy + h * 0.12;
  const trackH = Math.max(3, h * 0.045);
  ctx.globalAlpha = 0.25;
  roundRectPath(ctx, x, barY, w, trackH, trackH / 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const pct = clamp(opts.progress / 100, 0, 1);
  roundRectPath(ctx, x, barY, Math.max(trackH, w * pct), trackH, trackH / 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w * pct, barY + trackH / 2, trackH * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Timestamps
  ctx.font = fontSpec('IBM Plex Mono', Math.max(9, h * 0.11), 500);
  ctx.globalAlpha = 0.75;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(opts.start || '1:24', x, barY + trackH * 2);
  ctx.textAlign = 'right';
  ctx.fillText(opts.end || '3:48', x + w, barY + trackH * 2);
  ctx.globalAlpha = 1;

  // Controls
  const ctrlY = y + h * 0.86;
  const playR = Math.max(12, h * 0.15);
  ctx.beginPath();
  ctx.arc(x + w / 2, ctrlY, playR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0D0D0F';
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - playR * 0.24, ctrlY - playR * 0.36);
  ctx.lineTo(x + w / 2 + playR * 0.38, ctrlY);
  ctx.lineTo(x + w / 2 - playR * 0.24, ctrlY + playR * 0.36);
  ctx.closePath();
  ctx.fill();

  // Prev / Next triangles
  ctx.fillStyle = opts.color;
  const off = Math.min(w * 0.18, playR * 2.5);
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - off - playR * 0.2, ctrlY);
  ctx.lineTo(x + w / 2 - off + playR * 0.25, ctrlY - playR * 0.3);
  ctx.lineTo(x + w / 2 - off + playR * 0.25, ctrlY + playR * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w / 2 + off + playR * 0.2, ctrlY);
  ctx.lineTo(x + w / 2 + off - playR * 0.25, ctrlY - playR * 0.3);
  ctx.lineTo(x + w / 2 + off - playR * 0.25, ctrlY + playR * 0.3);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawPatentSchematic(
  ctx: CanvasRenderingContext2D,
  kind: 'camera' | 'vinyl' | 'guitar' | 'airplane' | 'rocket' | 'bicycle' | 'compass',
  cx: number,
  cy: number,
  size: number,
  color: string
): void {
  const s = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.008);

  if (kind === 'camera') {
    roundRectPath(ctx, -s * 0.85, -s * 0.42, s * 1.7, s * 0.96, s * 0.08);
    ctx.stroke();
    ctx.strokeRect(-s * 0.32, -s * 0.62, s * 0.64, s * 0.2);
    ctx.strokeRect(s * 0.45, -s * 0.54, s * 0.24, s * 0.12);
    for (const r of [0.36, 0.28, 0.19, 0.11]) {
      ctx.beginPath();
      ctx.arc(0, s * 0.06, s * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(-s * 0.98, s * 0.06);
    ctx.lineTo(s * 0.98, s * 0.06);
    ctx.moveTo(0, -s * 0.72);
    ctx.lineTo(0, s * 0.68);
    ctx.stroke();
  } else if (kind === 'vinyl') {
    for (let r = 0.22; r <= 0.85; r += 0.06) {
      ctx.beginPath();
      ctx.arc(0, 0, s * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(s * 0.72, -s * 0.56);
    ctx.lineTo(s * 0.5, s * 0.28);
    ctx.lineTo(s * 0.32, s * 0.42);
    ctx.stroke();
    ctx.strokeRect(s * 0.62, -s * 0.72, s * 0.24, s * 0.24);
  } else if (kind === 'guitar') {
    ctx.beginPath();
    ctx.arc(0, s * 0.38, s * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -s * 0.08, s * 0.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-s * 0.055, -s * 0.88, s * 0.11, s * 0.72);
    ctx.beginPath();
    ctx.arc(0, s * 0.12, s * 0.11, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'rocket') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.quadraticCurveTo(s * 0.32, -s * 0.35, s * 0.26, s * 0.5);
    ctx.lineTo(-s * 0.26, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.32, -s * 0.35, 0, -s * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.26, s * 0.15);
    ctx.lineTo(-s * 0.55, s * 0.62);
    ctx.lineTo(-s * 0.22, s * 0.48);
    ctx.moveTo(s * 0.26, s * 0.15);
    ctx.lineTo(s * 0.55, s * 0.62);
    ctx.lineTo(s * 0.22, s * 0.48);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -s * 0.22, s * 0.12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'airplane') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.lineTo(s * 0.11, -s * 0.2);
    ctx.lineTo(s * 0.9, s * 0.22);
    ctx.lineTo(s * 0.9, s * 0.34);
    ctx.lineTo(s * 0.11, s * 0.08);
    ctx.lineTo(s * 0.08, s * 0.64);
    ctx.lineTo(s * 0.38, s * 0.85);
    ctx.lineTo(-s * 0.38, s * 0.85);
    ctx.lineTo(-s * 0.08, s * 0.64);
    ctx.lineTo(-s * 0.11, s * 0.08);
    ctx.lineTo(-s * 0.9, s * 0.34);
    ctx.lineTo(-s * 0.9, s * 0.22);
    ctx.lineTo(-s * 0.11, -s * 0.2);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'bicycle') {
    ctx.beginPath();
    ctx.arc(-s * 0.54, s * 0.25, s * 0.34, 0, Math.PI * 2);
    ctx.arc(s * 0.54, s * 0.25, s * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.54, s * 0.25);
    ctx.lineTo(-s * 0.06, s * 0.25);
    ctx.lineTo(-s * 0.28, -s * 0.25);
    ctx.closePath();
    ctx.moveTo(-s * 0.28, -s * 0.25);
    ctx.lineTo(s * 0.32, -s * 0.25);
    ctx.lineTo(s * 0.54, s * 0.25);
    ctx.moveTo(-s * 0.06, s * 0.25);
    ctx.lineTo(s * 0.32, -s * 0.25);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
    ctx.arc(0, 0, s * 0.58, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.58, Math.sin(a) * s * 0.58);
      ctx.lineTo(Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.52);
    ctx.lineTo(s * 0.16, 0);
    ctx.lineTo(0, s * 0.52);
    ctx.lineTo(-s * 0.16, 0);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

export function applyPostFiltersAndTextures(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  filters: StudioFilters
): void {
  // Paper texture overlay
  if (filters.paperTexture !== 'none') {
    const rand = seededRand(42);
    ctx.save();
    if (filters.paperTexture === 'linen') {
      ctx.strokeStyle = 'rgba(0,0,0,0.035)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    } else if (filters.paperTexture === 'halftone') {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      const step = Math.max(8, Math.round(Math.min(w, h) / 70));
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, step * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      const tint =
        filters.paperTexture === 'parchment'
          ? 'rgba(182, 146, 86, 0.08)'
          : filters.paperTexture === 'newsprint'
          ? 'rgba(120, 114, 100, 0.06)'
          : 'rgba(255, 252, 245, 0.05)';
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);
      const specks = Math.min(2600, Math.round((w * h) / 380));
      for (let i = 0; i < specks; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)';
        ctx.fillRect(rand() * w, rand() * h, 1.5, 1.5);
      }
    }
    ctx.restore();
  }

  // Analog tone & ink bleed wash
  if (filters.analogTone > 0) {
    ctx.save();
    ctx.fillStyle = hexToRgba(filters.inkTone || '#3B2C1C', (filters.analogTone / 100) * 0.22);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Film grain
  if (filters.paperGrain > 0) {
    const rand = seededRand(99);
    const count = Math.min(6000, Math.round((w * h * (filters.paperGrain / 100)) / 110));
    ctx.save();
    for (let i = 0; i < count; i++) {
      const alpha = (0.04 + rand() * 0.12) * (filters.paperGrain / 100);
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      const s = 1 + rand() * 1.4;
      ctx.fillRect(rand() * w, rand() * h, s, s);
    }
    ctx.restore();
  }

  // Dust & scratches
  if (filters.scratches > 0) {
    const rand = seededRand(137);
    const count = Math.round((filters.scratches / 100) * 28);
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${0.25 * (filters.scratches / 100)})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < count; i++) {
      const sx = rand() * w;
      const sy = rand() * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rand() - 0.5) * 40, sy + rand() * 180);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Vignette
  if (filters.vignette > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.25,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(filters.vignette / 100) * 0.75})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Edge wear / distress border
  if (filters.edgeWear > 0) {
    const rand = seededRand(777);
    const thick = Math.max(4, Math.min(w, h) * 0.04 * (filters.edgeWear / 100));
    ctx.save();
    ctx.strokeStyle = `rgba(248, 244, 232, ${0.42 * (filters.edgeWear / 100)})`;
    ctx.lineWidth = thick * 0.4;
    for (let i = 0; i < 40; i++) {
      const side = i % 4;
      if (side === 0) ctx.strokeRect(rand() * w, 0, rand() * 26, thick * rand());
      if (side === 1) ctx.strokeRect(rand() * w, h - thick * rand(), rand() * 26, thick * rand());
      if (side === 2) ctx.strokeRect(0, rand() * h, thick * rand(), rand() * 26);
      if (side === 3) ctx.strokeRect(w - thick * rand(), rand() * h, thick * rand(), rand() * 26);
    }
    ctx.restore();
  }

  // Glass reflection sheen
  if (filters.glassLook) {
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.85);
    g.addColorStop(0, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.04)');
    g.addColorStop(0.55, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,0.08)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Sprocket film holes along left & right edges
  if (filters.sprocketHoles) {
    ctx.save();
    const stripW = Math.max(18, Math.round(w * 0.048));
    ctx.fillStyle = '#0D0D0F';
    ctx.fillRect(0, 0, stripW, h);
    ctx.fillRect(w - stripW, 0, stripW, h);
    const holeW = stripW * 0.56;
    const holeH = holeW * 1.3;
    const gap = holeH * 1.9;
    ctx.fillStyle = '#F5F5F5';
    for (let y = gap * 0.4; y < h - holeH * 0.5; y += gap) {
      roundRectPath(ctx, (stripW - holeW) / 2, y, holeW, holeH, 3);
      ctx.fill();
      roundRectPath(ctx, w - stripW + (stripW - holeW) / 2, y, holeW, holeH, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  // Serrated edge (top & bottom teeth)
  if (filters.serratedEdge) {
    ctx.save();
    const tooth = Math.max(10, Math.round(w / 32));
    ctx.fillStyle = '#0E0E10';
    for (let x = 0; x < w + tooth; x += tooth) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + tooth / 2, tooth * 0.55);
      ctx.lineTo(x + tooth, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + tooth / 2, h - tooth * 0.55);
      ctx.lineTo(x + tooth, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Archival tape corners
  if (filters.archivalTape) {
    ctx.save();
    const tw = Math.max(44, w * 0.16);
    const th = Math.max(16, h * 0.036);
    ctx.fillStyle = hexToRgba(filters.tapeColor || '#E5DCC5', 0.82);
    const corners: [number, number, number][] = [
      [tw * 0.28, th * 0.85, -0.58],
      [w - tw * 0.28, th * 0.85, 0.58],
    ];
    for (const [cx, cy, ang] of corners) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillRect(-tw / 2, -th / 2, tw, th);
      ctx.restore();
    }
    ctx.restore();
  }
}

export function buildCssFilterString(filters: StudioFilters): string {
  const parts: string[] = [];
  const br = filters.brightness ?? 100;
  const ct = filters.contrast ?? 100;
  const sa = filters.saturation ?? 100;
  const hu = filters.hue ?? 0;
  const bl = (filters.blur ?? 0) + (filters.analogSoftness ?? 0) * 0.04;
  const gs = filters.grayscale ?? 0;
  const sp = filters.sepia ?? 0;
  const iv = filters.invert ?? 0;

  if (br !== 100) parts.push(`brightness(${br}%)`);
  if (ct !== 100) parts.push(`contrast(${ct}%)`);
  if (sa !== 100) parts.push(`saturate(${sa}%)`);
  if (hu !== 0) parts.push(`hue-rotate(${hu}deg)`);
  if (bl > 0) parts.push(`blur(${bl.toFixed(1)}px)`);
  if (gs > 0) parts.push(`grayscale(${gs}%)`);
  if (sp > 0) parts.push(`sepia(${sp}%)`);
  if (iv > 0) parts.push(`invert(${iv}%)`);
  return parts.length ? parts.join(' ') : 'none';
}

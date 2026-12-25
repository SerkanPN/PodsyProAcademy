import type { ResolvedPosterDimensions } from '@/lib/tools/poster-dimensions';
import {
  exportCanvasSourceAs300DpiJpeg,
  exportCanvasSourceAsMockupJpeg72,
  exportProceduralPosterAs300DpiPng,
  renderSourceToJpegBlobDpi,
  triggerBlobDownload,
} from '@/lib/tools/poster-export';
import {
  ensureUnifiedFontLoaded,
  getUnifiedFontCssStack,
} from '@/lib/tools/unified-fonts';
import {
  applyTextTransformValue,
  buildPosterCssFilter,
  DEFAULT_BACKGROUND_SETTINGS,
  DEFAULT_POSTER_ADJUSTMENTS,
  type UnifiedBackgroundSettings,
  type UnifiedOverlayLayer,
  type UnifiedPosterAdjustments,
} from '@/lib/tools/unified-studio-types';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#000000').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawPolygonPath(
  ctx: CanvasRenderingContext2D,
  sides: number,
  radius: number,
  offsetAngle = -Math.PI / 2
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = offsetAngle + (i * Math.PI * 2) / sides;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  outerR: number,
  innerR: number,
  points = 5
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHeartPath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  ctx.bezierCurveTo(-w * 0.56, h * 0.08, -w * 0.52, -h * 0.48, 0, -h * 0.18);
  ctx.bezierCurveTo(w * 0.52, -h * 0.48, w * 0.56, h * 0.08, 0, h * 0.42);
  ctx.closePath();
}

function drawShapeLayer(
  ctx: CanvasRenderingContext2D,
  layer: UnifiedOverlayLayer,
  w: number,
  h: number,
  scaleUnit: number
): void {
  const kind = layer.shapeKind || 'rect';
  const fill = hexToRgba(layer.color, layer.bgOpacity > 0 ? layer.bgOpacity : 1);
  const strokeW = Math.max(0, layer.borderWidth * scaleUnit);
  ctx.fillStyle = fill;
  ctx.strokeStyle = layer.borderColor || layer.color;
  ctx.lineWidth = strokeW;

  if (kind === 'rect') {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    if (layer.bgOpacity > 0) ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }
  if (kind === 'rounded-rect' || kind === 'pill') {
    const rad = kind === 'pill' ? Math.min(w, h) / 2 : layer.borderRadius * scaleUnit * 2;
    drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, rad);
    if (layer.bgOpacity > 0) ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }
  if (kind === 'circle') {
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    if (layer.bgOpacity > 0) ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }
  if (kind === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
    ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }
  if (kind === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(0, h / 2);
    ctx.lineTo(-w / 2, 0);
    ctx.closePath();
    ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }
  if (kind === 'hexagon') {
    drawPolygonPath(ctx, 6, Math.min(w, h) / 2, 0);
    ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }
  if (kind === 'line' || kind === 'dashed-line') {
    ctx.strokeStyle = layer.color;
    ctx.lineWidth = Math.max(1.5 * scaleUnit, h * 0.35);
    if (kind === 'dashed-line') {
      ctx.setLineDash([Math.max(6 * scaleUnit, h * 1.4), Math.max(4 * scaleUnit, h * 0.9)]);
    }
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  if (kind === 'double-line') {
    ctx.strokeStyle = layer.color;
    const lw = Math.max(1.2 * scaleUnit, h * 0.16);
    const gap = Math.max(lw * 2.2, h * 0.3);
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -gap / 2);
    ctx.lineTo(w / 2, -gap / 2);
    ctx.moveTo(-w / 2, gap / 2);
    ctx.lineTo(w / 2, gap / 2);
    ctx.stroke();
    return;
  }
  if (kind === 'frame-border' || kind === 'double-frame') {
    const lw = Math.max(2 * scaleUnit, (layer.borderWidth || 3) * scaleUnit);
    ctx.strokeStyle = layer.color;
    ctx.lineWidth = lw;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    if (kind === 'double-frame') {
      ctx.lineWidth = lw * 0.45;
      const inset = lw * 2.8;
      ctx.strokeRect(-w / 2 + inset, -h / 2 + inset, w - inset * 2, h - inset * 2);
    }
    return;
  }
  if (kind === 'corner-ornament') {
    ctx.strokeStyle = layer.color;
    ctx.lineWidth = Math.max(2 * scaleUnit, h * 0.06);
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2);
    ctx.lineTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-w / 2 + w * 0.16, -h / 2 + h * 0.16, Math.min(w, h) * 0.08, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (kind === 'star') {
    drawStarPath(ctx, Math.min(w, h) / 2, Math.min(w, h) * 0.22, 5);
    ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }
  if (kind === 'sparkle') {
    drawStarPath(ctx, Math.min(w, h) / 2, Math.min(w, h) * 0.13, 4);
    ctx.fill();
    return;
  }
  if (kind === 'heart') {
    drawHeartPath(ctx, w, h);
    ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }
  if (kind === 'badge' || kind === 'wax-seal') {
    const outerR = Math.min(w, h) / 2;
    drawStarPath(ctx, outerR, outerR * (kind === 'wax-seal' ? 0.9 : 0.84), kind === 'wax-seal' ? 20 : 16);
    ctx.fill();
    ctx.strokeStyle = layer.borderColor || 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1.4 * scaleUnit, outerR * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.66, 0, Math.PI * 2);
    ctx.stroke();
    if (layer.caption) {
      ctx.fillStyle = layer.borderColor || '#FFFFFF';
      ctx.font = `700 ${Math.max(8, outerR * 0.22)}px ${getUnifiedFontCssStack('Inter')}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.caption.slice(0, 14), 0, 0);
    }
    return;
  }
  if (kind === 'stamp-oval') {
    ctx.strokeStyle = layer.color;
    ctx.lineWidth = Math.max(2 * scaleUnit, h * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.48, h * 0.46, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(1 * scaleUnit, h * 0.02);
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.42, h * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = layer.color;
    ctx.font = `700 ${Math.max(8, h * 0.24)}px ${getUnifiedFontCssStack('Oswald')}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((layer.caption || 'ARCHIVE EDITION').toUpperCase(), 0, 0);
    return;
  }
  if (kind === 'ribbon') {
    const notch = Math.min(w * 0.1, h * 0.55);
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(w / 2 - notch, 0);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.lineTo(-w / 2 + notch, 0);
    ctx.closePath();
    ctx.fill();
    if (layer.caption) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(8, h * 0.38)}px ${getUnifiedFontCssStack('Montserrat')}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.caption.toUpperCase(), 0, 0);
    }
    return;
  }
  if (kind === 'vinyl-mark') {
    const r = Math.min(w, h) / 2;
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(0.8 * scaleUnit, r * 0.02);
    for (const frac of [0.85, 0.72, 0.58]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#F1641E';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (kind === 'cassette-reel') {
    const r = Math.min(w, h) / 2;
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = layer.color;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (kind === 'film-strip') {
    ctx.fillStyle = layer.color;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#FFFFFF';
    const count = 14;
    const holeW = (w / count) * 0.5;
    const holeH = h * 0.2;
    for (let i = 0; i < count; i++) {
      const hx = -w / 2 + (w / count) * i + (w / count - holeW) / 2;
      ctx.fillRect(hx, -h / 2 + h * 0.1, holeW, holeH);
      ctx.fillRect(hx, h / 2 - h * 0.3, holeW, holeH);
    }
    return;
  }
  if (kind === 'barcode') {
    const bars = [2, 1, 3, 1, 2, 1, 1, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2];
    const captionH = layer.caption ? h * 0.24 : 0;
    const barH = h - captionH;
    const units = bars.reduce((acc, v, i) => acc + v + (i % 2 === 0 ? 1 : 0.8), 0);
    let cursor = -w / 2;
    const unitW = w / units;
    ctx.fillStyle = layer.color;
    bars.forEach((bw, idx) => {
      const barW = bw * unitW;
      ctx.fillRect(cursor, -h / 2, barW, barH);
      cursor += barW + (idx % 2 === 0 ? 1 : 0.8) * unitW;
    });
    if (layer.caption) {
      ctx.font = `600 ${Math.max(7, captionH * 0.78)}px ${getUnifiedFontCssStack('Space Mono')}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(layer.caption, 0, h / 2);
    }
  }
}

function drawTextWithTracking(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingPx: number,
  align: 'left' | 'center' | 'right',
  strokeWidthPx: number,
  strokeColor: string,
  underline: boolean,
  strikethrough: boolean,
  fontSize: number
): void {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW =
    widths.reduce((a, b) => a + b, 0) +
    trackingPx * Math.max(0, chars.length - 1);

  let startX = x;
  if (align === 'center') startX = x - totalW / 2;
  else if (align === 'right') startX = x - totalW;

  ctx.textAlign = 'left';
  if (!trackingPx || Math.abs(trackingPx) < 0.05) {
    if (strokeWidthPx > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidthPx;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, startX, y);
    }
    ctx.fillText(text, startX, y);
  } else {
    let cursor = startX;
    chars.forEach((ch, idx) => {
      if (strokeWidthPx > 0) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidthPx;
        ctx.lineJoin = 'round';
        ctx.strokeText(ch, cursor, y);
      }
      ctx.fillText(ch, cursor, y);
      cursor += widths[idx] + trackingPx;
    });
  }

  if (underline) {
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = Math.max(1.2, fontSize * 0.065);
    ctx.beginPath();
    ctx.moveTo(startX, y + fontSize * 0.44);
    ctx.lineTo(startX + totalW, y + fontSize * 0.44);
    ctx.stroke();
    ctx.restore();
  }
  if (strikethrough) {
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = Math.max(1.2, fontSize * 0.06);
    ctx.beginPath();
    ctx.moveTo(startX, y + fontSize * 0.03);
    ctx.lineTo(startX + totalW, y + fontSize * 0.03);
    ctx.stroke();
    ctx.restore();
  }
}

function drawArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  w: number,
  fontSize: number,
  curveDeg: number,
  strokeWidthPx: number,
  strokeColor: string,
  trackingPx: number
): void {
  const chars = Array.from(text);
  if (chars.length === 0) return;
  const totalRad = (Math.max(-180, Math.min(180, curveDeg || 40)) * Math.PI) / 180;
  if (Math.abs(totalRad) < 0.05) {
    drawTextWithTracking(ctx, text, 0, 0, trackingPx, 'center', strokeWidthPx, strokeColor, false, false, fontSize);
    return;
  }
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const textLen =
    widths.reduce((a, b) => a + b, 0) +
    trackingPx * Math.max(0, chars.length - 1);
  const radius = Math.max(fontSize * 1.4, Math.min(w * 2.2, textLen / Math.abs(totalRad)));
  const sign = totalRad >= 0 ? 1 : -1;
  const startAngle = -totalRad / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let accLen = 0;
  chars.forEach((ch, idx) => {
    const cw = widths[idx];
    const frac = (accLen + cw / 2) / Math.max(1, textLen);
    const angle = startAngle + frac * totalRad;
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(0, -sign * radius * 0.55);
    if (sign < 0) ctx.rotate(Math.PI);
    if (strokeWidthPx > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidthPx;
      ctx.lineJoin = 'round';
      ctx.strokeText(ch, 0, 0);
    }
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    accLen += cw + trackingPx;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) current = candidate;
      else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawPaperEffects(
  ctx: CanvasRenderingContext2D,
  totalW: number,
  totalH: number,
  adj: UnifiedPosterAdjustments
): void {
  const scaleUnit = totalW / 1000;

  // Texture tints & geometric paper overlays
  if (adj.texture === 'cream') {
    ctx.save();
    ctx.fillStyle = 'rgba(235, 222, 194, 0.24)';
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.restore();
  } else if (adj.texture === 'newsprint') {
    ctx.save();
    ctx.fillStyle = 'rgba(218, 206, 180, 0.34)';
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.restore();
  } else if (adj.texture === 'blueprint') {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 42, 74, 0.32)';
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = 'rgba(180, 220, 255, 0.16)';
    ctx.lineWidth = Math.max(1, 0.9 * scaleUnit);
    const step = Math.max(24, Math.round(totalW / 24));
    for (let x = 0; x <= totalW; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, totalH);
      ctx.stroke();
    }
    for (let y = 0; y <= totalH; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(totalW, y);
      ctx.stroke();
    }
    ctx.restore();
  } else if (adj.texture === 'canvas') {
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 110, 95, 0.08)';
    ctx.lineWidth = Math.max(1, scaleUnit * 0.8);
    const step = Math.max(5, Math.round(totalW / 140));
    for (let x = 0; x <= totalW; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, totalH);
      ctx.stroke();
    }
    for (let y = 0; y <= totalH; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(totalW, y);
      ctx.stroke();
    }
    ctx.restore();
  } else if (adj.texture === 'dots') {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 20, 22, 0.08)';
    const step = Math.max(10, Math.round(totalW / 60));
    const r = Math.max(1, step * 0.14);
    for (let y = step / 2; y < totalH; y += step) {
      for (let x = step / 2; x < totalW; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (adj.texture === 'matte') {
    ctx.save();
    ctx.fillStyle = 'rgba(244, 240, 232, 0.14)';
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.restore();
  }

  // Film grain speckles (deterministic seeded pattern)
  if (adj.grain > 0) {
    const rand = seededRand(4207);
    const dots = Math.min(18000, Math.round((adj.grain / 100) * 14000));
    ctx.save();
    for (let i = 0; i < dots; i++) {
      const gx = rand() * totalW;
      const gy = rand() * totalH;
      const bright = rand() > 0.5;
      const size = Math.max(1, (1 + rand() * 1.6) * scaleUnit);
      ctx.fillStyle = bright
        ? `rgba(255,255,255,${(adj.grain / 100) * 0.16})`
        : `rgba(0,0,0,${(adj.grain / 100) * 0.18})`;
      ctx.fillRect(gx, gy, size, size);
    }
    ctx.restore();
  }

  // Vintage dust & scratches
  if (adj.scratches > 0) {
    const rand = seededRand(9137);
    const count = Math.round((adj.scratches / 100) * 42);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 248, 235, ${(adj.scratches / 100) * 0.28})`;
    ctx.lineWidth = Math.max(0.8, 0.9 * scaleUnit);
    for (let i = 0; i < count; i++) {
      const sx = rand() * totalW;
      const sy = rand() * totalH;
      const len = (0.06 + rand() * 0.28) * totalH;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rand() - 0.5) * 18 * scaleUnit, sy + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Vignette
  if (adj.vignette > 0) {
    const rad = Math.hypot(totalW, totalH) * 0.62;
    const grad = ctx.createRadialGradient(
      totalW / 2,
      totalH / 2,
      Math.min(totalW, totalH) * 0.26,
      totalW / 2,
      totalH / 2,
      rad
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(adj.vignette / 100) * 0.72})`);
    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.restore();
  }
}

export async function renderCompositedPosterLayers(
  ctx: CanvasRenderingContext2D,
  totalW: number,
  totalH: number,
  baseImage: HTMLImageElement | null,
  bgImage: HTMLImageElement | null,
  layers: UnifiedOverlayLayer[],
  adjustments: UnifiedPosterAdjustments,
  background: UnifiedBackgroundSettings,
  preloadedImages: Map<string, HTMLImageElement>
): Promise<void> {
  // 1. Background Fill
  ctx.save();
  if (background.fillType === 'linear') {
    const rad = ((background.gradientAngle || 135) * Math.PI) / 180;
    const dx = Math.cos(rad) * totalW * 0.5;
    const dy = Math.sin(rad) * totalH * 0.5;
    const g = ctx.createLinearGradient(
      totalW / 2 - dx,
      totalH / 2 - dy,
      totalW / 2 + dx,
      totalH / 2 + dy
    );
    g.addColorStop(0, background.gradientColorA);
    g.addColorStop(1, background.gradientColorB);
    ctx.fillStyle = g;
  } else if (background.fillType === 'radial') {
    const g = ctx.createRadialGradient(
      totalW / 2,
      totalH / 2,
      0,
      totalW / 2,
      totalH / 2,
      Math.max(totalW, totalH) * 0.7
    );
    g.addColorStop(0, background.gradientColorA);
    g.addColorStop(1, background.gradientColorB);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle =
      background.fillType === 'solid' ? background.solidColor : '#FFFFFF';
  }
  ctx.fillRect(0, 0, totalW, totalH);

  // Optional background photo
  if (bgImage) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, background.imageOpacity));
    if (background.imageBlur > 0) {
      ctx.filter = `blur(${(background.imageBlur * totalW) / 600}px)`;
    }
    const ir = bgImage.naturalWidth / Math.max(1, bgImage.naturalHeight);
    const dr = totalW / Math.max(1, totalH);
    let dw = totalW;
    let dh = totalH;
    if (background.imageFit === 'cover') {
      if (ir > dr) dw = totalH * ir;
      else dh = totalW / ir;
    } else {
      if (ir > dr) dh = totalW / ir;
      else dw = totalH * ir;
    }
    dw *= background.imageZoom || 1;
    dh *= background.imageZoom || 1;
    const ox = (totalW - dw) / 2 + ((background.imagePanX || 0) / 100) * totalW;
    const oy = (totalH - dh) / 2 + ((background.imagePanY || 0) / 100) * totalH;
    ctx.drawImage(bgImage, ox, oy, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  }

  // Optional color overlay wash
  if (background.overlayOpacity > 0) {
    ctx.fillStyle = hexToRgba(background.overlayColor, background.overlayOpacity);
    ctx.fillRect(0, 0, totalW, totalH);
  }
  ctx.restore();

  // 2. Inner Mat / Passepartout inset region
  const matPxX = ((background.matWidthPct || 0) / 100) * totalW;
  const matPxY = ((background.matWidthPct || 0) / 100) * totalW;
  const innerX = matPxX;
  const innerY = matPxY;
  const innerW = Math.max(20, totalW - matPxX * 2);
  const innerH = Math.max(20, totalH - matPxY * 2);

  if (background.matWidthPct > 0) {
    ctx.save();
    ctx.fillStyle = background.matColor || '#F8F6F1';
    ctx.fillRect(0, 0, totalW, totalH);
    // Subtle inner bevel around artwork opening
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(innerX - 2, innerY - 2, innerW + 4, innerH + 4);
    ctx.fillStyle = background.fillType === 'solid' ? background.solidColor : '#FFFFFF';
    ctx.fillRect(innerX, innerY, innerW, innerH);
    ctx.restore();
  }

  // 3. Base Poster Artwork + Adjustments
  if (baseImage) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(innerX, innerY, innerW, innerH);
    ctx.clip();
    ctx.globalAlpha = Math.max(0, Math.min(1, background.posterOpacity ?? 1));
    const cssFilter = buildPosterCssFilter(adjustments);
    if (cssFilter !== 'none') ctx.filter = cssFilter;

    const ir = baseImage.naturalWidth / Math.max(1, baseImage.naturalHeight);
    const dr = innerW / Math.max(1, innerH);
    let dw = innerW;
    let dh = innerH;
    if (background.posterFit === 'cover') {
      if (ir > dr) dw = innerH * ir;
      else dh = innerW / ir;
    } else {
      if (ir > dr) dh = innerW / ir;
      else dw = innerH * ir;
    }
    const dx = innerX + (innerW - dw) / 2;
    const dy = innerY + (innerH - dh) / 2;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(baseImage, dx, dy, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  }

  // 4. Procedural Paper Texture, Film Grain, Scratches & Vignette
  drawPaperEffects(ctx, totalW, totalH, adjustments);

  // 5. Overlay Layers
  const scaleUnit = totalW / 1000;
  for (const layer of layers) {
    if (!layer.visible) continue;
    const cx = (layer.x / 100) * totalW;
    const cy = (layer.y / 100) * totalH;
    const w = (layer.w / 100) * totalW;
    const h = (layer.h / 100) * totalH;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    ctx.globalCompositeOperation = layer.blendMode || 'source-over';
    ctx.translate(cx, cy);
    if (layer.rotation) ctx.rotate((layer.rotation * Math.PI) / 180);
    if (layer.skewX || layer.skewY) {
      ctx.transform(
        1,
        Math.tan(((layer.skewY || 0) * Math.PI) / 180),
        Math.tan(((layer.skewX || 0) * Math.PI) / 180),
        1,
        0,
        0
      );
    }
    if (layer.flipX || layer.flipY) {
      ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
    }

    if (layer.shadow) {
      ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.38)';
      ctx.shadowBlur = (layer.shadowBlur || 12) * scaleUnit;
      ctx.shadowOffsetX = (layer.shadowX || 0) * scaleUnit;
      ctx.shadowOffsetY = (layer.shadowY ?? 4) * scaleUnit;
    }

    if (layer.type === 'shape') {
      drawShapeLayer(ctx, layer, w, h, scaleUnit);
    } else if (layer.type === 'qr' && layer.qrDataUrl) {
      const qrImg = preloadedImages.get(layer.qrDataUrl);
      if (layer.bgOpacity > 0) {
        drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, (layer.borderRadius || 6) * scaleUnit * 2);
        ctx.fillStyle = hexToRgba(layer.bgColor || '#FFFFFF', layer.bgOpacity);
        ctx.fill();
      }
      if (qrImg) {
        const pad = Math.min(w, h) * 0.08;
        ctx.drawImage(qrImg, -w / 2 + pad, -h / 2 + pad, w - pad * 2, h - pad * 2);
      }
    } else if (layer.type === 'image' && layer.imageUrl) {
      const img = preloadedImages.get(layer.imageUrl);
      if (img) {
        if (layer.borderRadius > 0) {
          drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, layer.borderRadius * scaleUnit * 2);
          ctx.clip();
        }
        if (layer.objectFit === 'cover') {
          const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
          const br = w / Math.max(1, h);
          let sx = 0;
          let sy = 0;
          let sw = img.naturalWidth;
          let sh = img.naturalHeight;
          if (ir > br) {
            sw = img.naturalHeight * br;
            sx = (img.naturalWidth - sw) / 2;
          } else {
            sh = img.naturalWidth / br;
            sy = (img.naturalHeight - sh) / 2;
          }
          ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
        } else {
          ctx.drawImage(img, -w / 2, -h / 2, w, h);
        }
        if (layer.borderWidth > 0) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = layer.borderColor || '#FFFFFF';
          ctx.lineWidth = layer.borderWidth * scaleUnit;
          ctx.strokeRect(-w / 2, -h / 2, w, h);
        }
      }
    } else if (layer.type === 'text') {
      const displayText = applyTextTransformValue(layer.text || '', layer.textTransform);
      const fontSize = Math.max(8, ((layer.fontSizePct || 4) / 100) * totalW);
      const pad = ((layer.paddingPct ?? 1.2) / 100) * totalW;

      if (layer.bgOpacity > 0 || layer.borderWidth > 0) {
        drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, (layer.borderRadius || 0) * scaleUnit * 2);
        if (layer.bgOpacity > 0) {
          ctx.fillStyle = hexToRgba(layer.bgColor || '#FFFFFF', layer.bgOpacity);
          ctx.fill();
        }
        if (layer.borderWidth > 0) {
          ctx.strokeStyle = layer.borderColor || layer.color;
          ctx.lineWidth = layer.borderWidth * scaleUnit;
          ctx.stroke();
        }
      }

      const fontStyle = layer.italic ? 'italic ' : '';
      const fontWeight = layer.fontWeight || 700;
      const fontStack = getUnifiedFontCssStack(layer.fontFamily || 'Playfair Display');
      ctx.font = `${fontStyle}${fontWeight} ${fontSize}px ${fontStack}`;
      ctx.fillStyle = layer.color || '#111111';
      ctx.textBaseline = 'middle';

      const trackingPx = (layer.letterSpacing || 0) * fontSize;
      const strokeW = (layer.strokeWidth || 0) * scaleUnit;

      if (layer.arcEnabled) {
        drawArcText(
          ctx,
          displayText,
          w,
          fontSize,
          layer.arcCurve ?? 42,
          strokeW,
          layer.strokeColor || '#FFFFFF',
          trackingPx
        );
      } else {
        const maxTextW = Math.max(20, w - pad * 2);
        const lines = wrapTextLines(ctx, displayText, maxTextW);
        const lineH = fontSize * (layer.lineHeight || 1.15);
        const totalTextH = lines.length * lineH;
        const align = layer.textAlign || 'center';
        const tx = align === 'left' ? -w / 2 + pad : align === 'right' ? w / 2 - pad : 0;
        lines.forEach((line, idx) => {
          const ly = -totalTextH / 2 + lineH * (idx + 0.5);
          drawTextWithTracking(
            ctx,
            line,
            tx,
            ly,
            trackingPx,
            align,
            strokeW,
            layer.strokeColor || '#FFFFFF',
            Boolean(layer.underline),
            Boolean(layer.strikethrough),
            fontSize
          );
        });
      }
    }

    ctx.restore();
  }
}

async function prepareAssets(
  baseDataUrl: string | null,
  bgImageUrl: string | null,
  layers: UnifiedOverlayLayer[]
): Promise<{
  baseImage: HTMLImageElement | null;
  bgImage: HTMLImageElement | null;
  preloadedImages: Map<string, HTMLImageElement>;
}> {
  const fontTasks = layers
    .filter((l) => l.visible && l.type === 'text' && l.fontFamily)
    .map((l) => ensureUnifiedFontLoaded(l.fontFamily!, l.fontWeight || 700));

  const imageMap = new Map<string, HTMLImageElement>();
  const imageTasks = layers
    .filter(
      (l) =>
        l.visible &&
        ((l.type === 'image' && l.imageUrl) || (l.type === 'qr' && l.qrDataUrl))
    )
    .map(async (l) => {
      const src = l.type === 'qr' ? l.qrDataUrl! : l.imageUrl!;
      try {
        const img = await loadImage(src);
        imageMap.set(src, img);
      } catch {
        // Skip broken overlay images gracefully
      }
    });

  let baseImage: HTMLImageElement | null = null;
  const baseTask = baseDataUrl
    ? loadImage(baseDataUrl)
        .then((img) => {
          baseImage = img;
        })
        .catch(() => {
          baseImage = null;
        })
    : Promise.resolve();

  let bgImage: HTMLImageElement | null = null;
  const bgTask = bgImageUrl
    ? loadImage(bgImageUrl)
        .then((img) => {
          bgImage = img;
        })
        .catch(() => {
          bgImage = null;
        })
    : Promise.resolve();

  await Promise.all([baseTask, bgTask, ...fontTasks, ...imageTasks]);
  return { baseImage, bgImage, preloadedImages: imageMap };
}

/** Builds a clean single-page PDF 1.4 binary wrapping JPEG bytes at exact physical inches. */
function buildSinglePagePdfFromJpeg(
  jpegBytes: Uint8Array,
  pixelW: number,
  pixelH: number,
  widthIn: number,
  heightIn: number
): Blob {
  const enc = new TextEncoder();
  const ptW = Number((widthIn * 72).toFixed(2));
  const ptH = Number((heightIn * 72).toFixed(2));
  const contentStream = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = enc.encode(contentStream);

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    cursor += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    cursor += b.length;
  };
  const startObj = (num: number) => {
    offsets[num] = cursor;
    pushStr(`${num} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n');
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${pixelW} /Height ${pixelH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  startObj(5);
  pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  const xrefOffset = cursor;
  pushStr(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks as unknown as BlobPart[], { type: 'application/pdf' });
}

export async function extractDominantColorsFromDataUrl(
  dataUrl: string,
  count = 6
): Promise<string[]> {
  try {
    const img = await loadImage(dataUrl);
    const canvas = document.createElement('canvas');
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    const buckets = new Map<string, number>();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 180) continue;
      // Quantize to 24-step buckets for crisp dominant swatches
      const r = Math.min(255, Math.round(data[i] / 24) * 24);
      const g = Math.min(255, Math.round(data[i + 1] / 24) * 24);
      const b = Math.min(255, Math.round(data[i + 2] / 24) * 24);
      const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
      buckets.set(hex, (buckets.get(hex) || 0) + 1);
    }

    canvas.width = 0;
    canvas.height = 0;
    return Array.from(buckets.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, count)
      .map(([hex]) => hex);
  } catch {
    return [];
  }
}

export async function compositePosterForExport(options: {
  baseDataUrl: string | null;
  layers: UnifiedOverlayLayer[];
  dims: ResolvedPosterDimensions;
  adjustments?: UnifiedPosterAdjustments;
  background?: UnifiedBackgroundSettings;
  format: 'mockup72' | 'png300' | 'jpg300' | 'pdf' | 'svg' | 'clipboard';
  filename?: string;
  onProgress?: (pct: number) => void;
}): Promise<string | void> {
  const {
    baseDataUrl,
    layers,
    dims,
    adjustments = DEFAULT_POSTER_ADJUSTMENTS,
    background = DEFAULT_BACKGROUND_SETTINGS,
    format,
    filename,
    onProgress,
  } = options;

  const { baseImage, bgImage, preloadedImages } = await prepareAssets(
    baseDataUrl,
    background.imageUrl,
    layers
  );

  if (format === 'mockup72') {
    const offscreen = document.createElement('canvas');
    offscreen.width = dims.px72.w;
    offscreen.height = dims.px72.h;
    const ctx = offscreen.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    await renderCompositedPosterLayers(
      ctx,
      offscreen.width,
      offscreen.height,
      baseImage,
      bgImage,
      layers,
      adjustments,
      background,
      preloadedImages
    );
    const dataUrl = await exportCanvasSourceAsMockupJpeg72(offscreen, dims, 0.92, '#ffffff');
    offscreen.width = 0;
    offscreen.height = 0;
    return dataUrl;
  }

  const outName = filename || `podsypro-poster-${dims.widthIn}x${dims.heightIn}in-300dpi`;

  if (format === 'png300') {
    await exportProceduralPosterAs300DpiPng(
      dims,
      async (ctx, totalW, totalH) => {
        await renderCompositedPosterLayers(
          ctx,
          totalW,
          totalH,
          baseImage,
          bgImage,
          layers,
          adjustments,
          background,
          preloadedImages
        );
      },
      outName,
      onProgress
    );
    return;
  }

  const maxEdge = format === 'clipboard' ? 2400 : 4800;
  const scale = Math.min(1, maxEdge / Math.max(dims.px300.w, dims.px300.h));
  const offW = Math.max(100, Math.round(dims.px300.w * scale));
  const offH = Math.max(100, Math.round(dims.px300.h * scale));
  const offscreen = document.createElement('canvas');
  offscreen.width = offW;
  offscreen.height = offH;
  const ctx = offscreen.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  await renderCompositedPosterLayers(
    ctx,
    offW,
    offH,
    baseImage,
    bgImage,
    layers,
    adjustments,
    background,
    preloadedImages
  );

  if (format === 'jpg300') {
    await exportCanvasSourceAs300DpiJpeg(offscreen, dims, outName, 0.94, '#ffffff');
  } else if (format === 'pdf') {
    const jpegBlob = await renderSourceToJpegBlobDpi(offscreen, offW, offH, 300, 0.92, '#ffffff');
    const bytes = new Uint8Array(await jpegBlob.arrayBuffer());
    const pdfBlob = buildSinglePagePdfFromJpeg(bytes, offW, offH, dims.widthIn, dims.heightIn);
    triggerBlobDownload(pdfBlob, outName.endsWith('.pdf') ? outName : `${outName}.pdf`);
  } else if (format === 'svg') {
    const dataUrl = offscreen.toDataURL('image/jpeg', 0.92);
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${dims.widthIn}in" height="${dims.heightIn}in" viewBox="0 0 ${offW} ${offH}">\n  <image href="${dataUrl}" width="${offW}" height="${offH}" />\n</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, outName.endsWith('.svg') ? outName : `${outName}.svg`);
  } else if (format === 'clipboard') {
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      offscreen.toBlob((b) => resolve(b), 'image/png')
    );
    if (pngBlob && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    }
  }

  offscreen.width = 0;
  offscreen.height = 0;
}

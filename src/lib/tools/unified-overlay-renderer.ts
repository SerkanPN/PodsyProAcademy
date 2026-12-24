import type { ResolvedPosterDimensions } from '@/lib/tools/poster-dimensions';
import {
  exportCanvasSourceAs300DpiJpeg,
  exportCanvasSourceAsMockupJpeg72,
  exportProceduralPosterAs300DpiPng,
} from '@/lib/tools/poster-export';
import {
  ensureUnifiedFontLoaded,
  getUnifiedFontCssStack,
} from '@/lib/tools/unified-fonts';
import {
  UNIFIED_POSTER_FILTER_CSS,
  type UnifiedOverlayLayer,
  type UnifiedPosterFilter,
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

function drawTextWithTracking(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingPx: number,
  align: 'left' | 'center' | 'right'
): void {
  if (!trackingPx || Math.abs(trackingPx) < 0.05) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const chars = Array.from(text);
  let totalW = 0;
  const widths = chars.map((ch) => {
    const cw = ctx.measureText(ch).width;
    totalW += cw;
    return cw;
  });
  totalW += trackingPx * Math.max(0, chars.length - 1);

  let cursor = x;
  if (align === 'center') cursor = x - totalW / 2;
  else if (align === 'right') cursor = x - totalW;

  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[idx] + trackingPx;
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
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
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
  const topY = -h * 0.18;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  ctx.bezierCurveTo(-w * 0.56, h * 0.08, -w * 0.52, -h * 0.48, 0, topY);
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

  if (kind === 'line') {
    ctx.strokeStyle = layer.color;
    ctx.lineWidth = Math.max(1.5 * scaleUnit, h * 0.35);
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.stroke();
    return;
  }

  if (kind === 'double-line') {
    ctx.strokeStyle = layer.color;
    const lw = Math.max(1.2 * scaleUnit, h * 0.16);
    ctx.lineWidth = lw;
    const gap = Math.max(lw * 2.2, h * 0.28);
    ctx.beginPath();
    ctx.moveTo(-w / 2, -gap / 2);
    ctx.lineTo(w / 2, -gap / 2);
    ctx.moveTo(-w / 2, gap / 2);
    ctx.lineTo(w / 2, gap / 2);
    ctx.stroke();
    return;
  }

  if (kind === 'star') {
    const outerR = Math.min(w, h) / 2;
    drawStarPath(ctx, 0, 0, outerR, outerR * 0.44, 5);
    ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }

  if (kind === 'heart') {
    drawHeartPath(ctx, w, h);
    ctx.fill();
    if (strokeW > 0) ctx.stroke();
    return;
  }

  if (kind === 'badge') {
    const outerR = Math.min(w, h) / 2;
    drawStarPath(ctx, 0, 0, outerR, outerR * 0.84, 16);
    ctx.fill();
    ctx.strokeStyle = layer.borderColor || '#FFFFFF';
    ctx.lineWidth = Math.max(1.5 * scaleUnit, outerR * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  if (kind === 'frame-border') {
    const lw = Math.max(2 * scaleUnit, (layer.borderWidth || 3) * scaleUnit);
    ctx.strokeStyle = layer.color;
    ctx.lineWidth = lw;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = lw * 0.4;
    const inset = lw * 2.5;
    ctx.strokeRect(-w / 2 + inset, -h / 2 + inset, w - inset * 2, h - inset * 2);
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

  if (kind === 'barcode') {
    ctx.fillStyle = layer.color;
    const seedBars = [2, 1, 3, 1, 2, 1, 1, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2];
    const units = seedBars.reduce((acc, v, i) => acc + v + (i % 2 === 0 ? 1 : 0.8), 0);
    let cursor = -w / 2;
    const unitW = w / units;
    seedBars.forEach((bw, idx) => {
      const barW = bw * unitW;
      ctx.fillRect(cursor, -h / 2, barW, h);
      cursor += barW + (idx % 2 === 0 ? 1 : 0.8) * unitW;
    });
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
  }
}

export async function renderCompositedPosterLayers(
  ctx: CanvasRenderingContext2D,
  totalW: number,
  totalH: number,
  baseImage: HTMLImageElement | null,
  layers: UnifiedOverlayLayer[],
  filter: UnifiedPosterFilter,
  preloadedImages: Map<string, HTMLImageElement>
): Promise<void> {
  // Base background
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, totalW, totalH);

  // Base artwork with filter
  if (baseImage) {
    const cssFilter = UNIFIED_POSTER_FILTER_CSS[filter] || 'none';
    if (cssFilter !== 'none') ctx.filter = cssFilter;

    // Cover-fit preserving aspect ratio without ugly stretching
    const imgRatio = baseImage.naturalWidth / Math.max(1, baseImage.naturalHeight);
    const dstRatio = totalW / Math.max(1, totalH);
    let dw = totalW;
    let dh = totalH;
    let dx = 0;
    let dy = 0;
    if (Math.abs(imgRatio - dstRatio) > 0.03) {
      if (imgRatio > dstRatio) {
        dw = totalW;
        dh = totalW / imgRatio;
        dy = (totalH - dh) / 2;
      } else {
        dh = totalH;
        dw = totalH * imgRatio;
        dx = (totalW - dw) / 2;
      }
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(baseImage, dx, dy, dw, dh);
    ctx.filter = 'none';
  }
  ctx.restore();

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
    if (layer.flipX || layer.flipY) ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);

    if (layer.shadow) {
      ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = (layer.shadowBlur || 12) * scaleUnit;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 4 * scaleUnit;
    }

    if (layer.type === 'shape') {
      drawShapeLayer(ctx, layer, w, h, scaleUnit);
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
      const rawText = layer.text || '';
      const displayText = layer.uppercase ? rawText.toUpperCase() : rawText;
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

      const maxTextW = Math.max(20, w - pad * 2);
      const lines = wrapTextLines(ctx, displayText, maxTextW);
      const lineH = fontSize * (layer.lineHeight || 1.15);
      const totalTextH = lines.length * lineH;
      const trackingPx = (layer.letterSpacing || 0) * fontSize;
      const align = layer.textAlign || 'center';
      const tx = align === 'left' ? -w / 2 + pad : align === 'right' ? w / 2 - pad : 0;

      lines.forEach((line, idx) => {
        const ly = -totalTextH / 2 + lineH * (idx + 0.5);
        drawTextWithTracking(ctx, line, tx, ly, trackingPx, align);
      });
    }

    ctx.restore();
  }
}

async function prepareAssets(
  baseDataUrl: string | null,
  layers: UnifiedOverlayLayer[]
): Promise<{
  baseImage: HTMLImageElement | null;
  preloadedImages: Map<string, HTMLImageElement>;
}> {
  const fontTasks = layers
    .filter((l) => l.visible && l.type === 'text' && l.fontFamily)
    .map((l) => ensureUnifiedFontLoaded(l.fontFamily!, l.fontWeight || 700));

  const imageMap = new Map<string, HTMLImageElement>();
  const imageTasks = layers
    .filter((l) => l.visible && l.type === 'image' && l.imageUrl)
    .map(async (l) => {
      try {
        const img = await loadImage(l.imageUrl!);
        imageMap.set(l.imageUrl!, img);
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

  await Promise.all([baseTask, ...fontTasks, ...imageTasks]);
  return { baseImage, preloadedImages: imageMap };
}

export async function compositePosterForExport(options: {
  baseDataUrl: string | null;
  layers: UnifiedOverlayLayer[];
  dims: ResolvedPosterDimensions;
  filter: UnifiedPosterFilter;
  format: 'mockup72' | 'png300' | 'jpg300';
  filename?: string;
  onProgress?: (pct: number) => void;
}): Promise<string | void> {
  const { baseDataUrl, layers, dims, filter, format, filename, onProgress } = options;
  const { baseImage, preloadedImages } = await prepareAssets(baseDataUrl, layers);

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
      layers,
      filter,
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
          layers,
          filter,
          preloadedImages
        );
      },
      outName,
      onProgress
    );
    return;
  }

  // 300 DPI JPEG — render up to max safe single-canvas edge (<= 6000px) then scale into 300 DPI JPEG
  const scale = Math.min(1, 6000 / Math.max(dims.px300.w, dims.px300.h));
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
    layers,
    filter,
    preloadedImages
  );
  await exportCanvasSourceAs300DpiJpeg(offscreen, dims, outName, 0.94, '#ffffff');
  offscreen.width = 0;
  offscreen.height = 0;
}

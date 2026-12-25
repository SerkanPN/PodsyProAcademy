import type { StudioDocument, StudioLayer } from './studio-types';
import { applyTextCase, clamp, hexToRgba, loadImageElement } from './studio-utils';
import {
  applyCanvasBorder,
  applyPostFiltersAndTextures,
  buildCssFilterString,
  drawArcText,
  drawBarcodeGraphic,
  drawFittedImage,
  drawPlayerBarGraphic,
  drawShapeGraphic,
  drawTrackedText,
  drawVectorIcon,
  drawWaveformGraphic,
  fontSpec,
  getOrBuildQrCanvas,
  roundRectPath,
  wrapLines,
} from './studio-draw-helpers';
import { renderNativeToolArtwork, type LoadedImageMap } from './native-generators';

const imageCache = new Map<string, HTMLImageElement | null>();

export async function preloadDocumentImages(doc: StudioDocument): Promise<LoadedImageMap> {
  const entries: [string, string | null | undefined][] = [
    ['bg', doc.bg.imageUrl],
    ['photo', doc.content.photoUrl],
    ['spotify-code', doc.content.spotifyCodeSvgUrl],
    ...doc.content.polaroidPhotos.slice(0, 6).map((p, i): [string, string | null] => [`polaroid-${i}`, p.url]),
    ...doc.content.mosaicFrames.slice(0, 36).map((u, i): [string, string] => [`mosaic-${i}`, u]),
    ...doc.content.topMovies.slice(0, 20).map((m, i): [string, string] => [`movie-${i}`, m.posterUrl]),
    ...doc.layers
      .filter((l) => l.type === 'image' && l.imageUrl)
      .map((l): [string, string | undefined] => [`layer-${l.id}`, l.imageUrl]),
    ...doc.slots.map((s, i): [string, string | null] => [`slot-${i}`, s.imageUrl]),
  ];

  const out: LoadedImageMap = {};
  await Promise.all(
    entries.map(async ([key, url]) => {
      if (!url) {
        out[key] = null;
        return;
      }
      if (imageCache.has(url)) {
        out[key] = imageCache.get(url) || null;
        return;
      }
      const loaded = await loadImageElement(url);
      if (imageCache.size > 120) {
        const first = imageCache.keys().next().value;
        if (first) imageCache.delete(first);
      }
      imageCache.set(url, loaded);
      out[key] = loaded;
    })
  );
  return out;
}

function drawUserLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  layer: StudioLayer,
  images: LoadedImageMap
): void {
  if (!layer.visible) return;
  const cx = (layer.x / 100) * w + (layer.offsetX || 0);
  const cy = (layer.y / 100) * h + (layer.offsetY || 0);
  const lw = (layer.w / 100) * w * (layer.scale / 100);
  const lh = (layer.h / 100) * h * (layer.scale / 100);

  ctx.save();
  ctx.globalAlpha = clamp((layer.opacity ?? 100) / 100, 0, 1);
  ctx.globalCompositeOperation = layer.blendMode || 'source-over';
  ctx.translate(cx, cy);
  ctx.rotate(((layer.rotation || 0) * Math.PI) / 180);
  ctx.scale(layer.flipH ? -1 : 1, layer.flipV ? -1 : 1);

  if (layer.shadowEnabled) {
    ctx.shadowColor = hexToRgba(layer.shadowColor || '#000000', (layer.shadowOpacity ?? 30) / 100);
    ctx.shadowBlur = layer.shadowBlur ?? 16;
    ctx.shadowOffsetX = layer.shadowX ?? 0;
    ctx.shadowOffsetY = layer.shadowY ?? 6;
  }

  const x = -lw / 2;
  const y = -lh / 2;

  if (layer.type === 'text') {
    const content = applyTextCase(layer.text || 'Text', layer.textCase || 'none');
    if (layer.fill && layer.fill !== 'transparent') {
      ctx.fillStyle = layer.fill;
      roundRectPath(ctx, x, y, lw, lh, layer.borderRadius || 0);
      ctx.fill();
    }
    ctx.shadowColor = 'transparent';
    const fontSize = Math.max(8, (layer.fontSize || 36) * (w / 600));
    ctx.font = fontSpec(
      layer.fontFamily || 'Oswald',
      Math.min(layer.maxFontSize ? layer.maxFontSize * (w / 600) : 9999, fontSize),
      layer.fontWeight || 700,
      layer.fontStyle || 'normal'
    );
    ctx.fillStyle = layer.textColor || '#1E1B18';
    ctx.textBaseline = 'middle';
    const align = layer.textAlign || 'center';
    const lines = wrapLines(ctx, content, lw * 0.96, 12);
    const lhPx = fontSize * (layer.lineHeight || 1.2);
    const startY = -(lines.length - 1) * (lhPx / 2);
    lines.forEach((ln, idx) => {
      const tx = align === 'left' ? x + lw * 0.02 : align === 'right' ? x + lw * 0.98 : 0;
      drawTrackedText(ctx, ln, tx, startY + idx * lhPx, (layer.letterSpacing || 0) * (w / 600), align);
    });
    if (layer.strokeWidth > 0) {
      applyCanvasBorder(ctx, x, y, lw, lh, layer.strokeWidth, layer.stroke, layer.borderStyle, layer.borderRadius);
    }
  } else if (layer.type === 'arc-text') {
    const content = applyTextCase(layer.text || 'CURVED TITLE', layer.textCase || 'upper');
    const fontSize = Math.max(8, (layer.fontSize || 28) * (w / 600));
    drawArcText(
      ctx,
      content,
      0,
      0,
      Math.min(lw, lh) * 0.45,
      layer.arcCurve ?? 140,
      fontSpec(layer.fontFamily || 'Cinzel', fontSize, layer.fontWeight || 700, layer.fontStyle || 'normal'),
      layer.textColor || '#1E1B18',
      (layer.letterSpacing || 0) * (w / 600)
    );
  } else if (layer.type === 'image') {
    const img = images[`layer-${layer.id}`];
    ctx.save();
    roundRectPath(ctx, x, y, lw, lh, layer.borderRadius || 0);
    ctx.clip();
    if (img) {
      drawFittedImage(ctx, img, x, y, lw, lh, layer.imageFit || 'cover', {
        panX: layer.imageOffsetX,
        panY: layer.imageOffsetY,
        zoom: layer.imageZoom,
        cropX: layer.cropX,
        cropY: layer.cropY,
        cropW: layer.cropW,
        cropH: layer.cropH,
      });
    } else {
      ctx.fillStyle = '#27272A';
      ctx.fillRect(x, y, lw, lh);
      drawVectorIcon(ctx, 'camera', 0, 0, Math.min(lw, lh) * 0.35, 'rgba(255,255,255,0.4)');
    }
    ctx.restore();
    if (layer.strokeWidth > 0) {
      applyCanvasBorder(ctx, x, y, lw, lh, layer.strokeWidth, layer.stroke, layer.borderStyle, layer.borderRadius);
    }
  } else if (layer.type === 'shape') {
    drawShapeGraphic(ctx, layer.shapeKind || 'rounded-rect', x, y, lw, lh, layer.fill || '#F1641E', layer.stroke || '#1E1B18', layer.strokeWidth || 0);
  } else if (layer.type === 'divider') {
    const thick = Math.max(1.5, (layer.dividerThickness || 3) * (w / 600));
    ctx.fillStyle = layer.fill || layer.textColor || '#1E1B18';
    ctx.fillRect(x, -thick / 2, lw, thick);
  } else if (layer.type === 'emoji') {
    ctx.font = `${Math.min(lw, lh) * 0.85}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(layer.text || '⭐', 0, 0);
  } else if (layer.type === 'icon') {
    drawVectorIcon(ctx, layer.iconKind || 'pin', 0, 0, Math.min(lw, lh) * 0.9, layer.fill || '#F1641E');
  } else if (layer.type === 'badge') {
    ctx.fillStyle = layer.fill || '#F1641E';
    roundRectPath(ctx, x, y, lw, lh, Math.min(lw, lh) * 0.2);
    ctx.fill();
    if (layer.strokeWidth > 0) {
      applyCanvasBorder(ctx, x, y, lw, lh, layer.strokeWidth, layer.stroke, layer.borderStyle, Math.min(lw, lh) * 0.2);
    }
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = layer.textColor || '#FFFFFF';
    ctx.font = fontSpec(layer.fontFamily || 'Montserrat', Math.max(9, lh * 0.34), 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, (layer.text || 'LIMITED EDITION').toUpperCase(), 0, layer.badgeSubtext ? -lh * 0.14 : 0, Math.max(0.5, lw * 0.008), 'center');
    if (layer.badgeSubtext) {
      ctx.font = fontSpec('IBM Plex Mono', Math.max(7, lh * 0.22), 600);
      ctx.fillText(layer.badgeSubtext.toUpperCase(), 0, lh * 0.22);
    }
  } else if (layer.type === 'barcode') {
    ctx.fillStyle = layer.fill || '#FFFFFF';
    ctx.fillRect(x, y, lw, lh);
    ctx.shadowColor = 'transparent';
    drawBarcodeGraphic(ctx, layer.barcodeValue || '880202648219', x + lw * 0.06, y + lh * 0.08, lw * 0.88, lh * 0.84, layer.textColor || '#111111', layer.barcodeCaption || layer.barcodeValue || '');
  } else if (layer.type === 'qr') {
    const qr = getOrBuildQrCanvas(layer.qrValue || 'https://podsy.pro', layer.textColor || '#111111', layer.fill || '#FFFFFF');
    if (qr) ctx.drawImage(qr, x, y, lw, lh);
  } else if (layer.type === 'stars') {
    const count = clamp(Math.round(layer.rating ?? 5), 0, 5);
    const starSize = Math.min(lw / 5.4, lh * 0.85);
    const gap = starSize * 1.12;
    const startX = -gap * 2;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < count ? layer.fill || '#F1641E' : hexToRgba(layer.fill || '#1E1B18', 0.22);
      ctx.font = `${starSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', startX + i * gap, 0);
    }
  } else if (layer.type === 'brand-bar') {
    ctx.fillStyle = layer.fill || '#18181B';
    ctx.fillRect(x, y, lw, lh);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = layer.textColor || '#FFFFFF';
    ctx.font = fontSpec(layer.fontFamily || 'IBM Plex Mono', Math.max(9, lh * 0.38), 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, (layer.text || 'ARCHIVAL PRINT · PODSYPRO').toUpperCase(), 0, 0, Math.max(1, lw * 0.008), 'center');
  } else if (layer.type === 'player-bar') {
    drawPlayerBarGraphic(ctx, x, y, lw, lh, {
      color: layer.textColor || '#FFFFFF',
      accent: layer.accentColor || '#1DB954',
      progress: layer.playerProgress ?? 40,
      start: layer.playerStart || '1:24',
      end: layer.playerEnd || '3:48',
      showHeart: true,
      title: layer.playerTitle,
      artist: layer.playerArtist,
      fontFamily: layer.fontFamily,
    });
  } else if (layer.type === 'soundwave') {
    drawWaveformGraphic(ctx, [0.25, 0.55, 0.8, 0.45, 0.95, 0.65, 0.35, 0.88, 0.6, 0.3, 0.72, 0.48], x, y, lw, lh, {
      mode: layer.waveMode || 'mirror',
      density: layer.waveDensity || 48,
      thickness: layer.waveThickness || 4,
      colors: layer.waveColors?.length ? layer.waveColors : [layer.fill || '#F1641E', layer.accentColor || '#1E1B18'],
      solid: false,
      gradAngle: 0,
    });
  } else if (layer.type === 'stripes') {
    const colors = layer.stripeColors?.length ? layer.stripeColors : ['#1C1A16', '#8C7B63', '#D6B984', '#F1641E', '#2B363C'];
    const n = Math.max(12, Math.min(120, layer.stripeCount || 48));
    const sw = lw / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colors[i % colors.length];
      const gap = layer.stripeTexture === 'gapped' ? sw * 0.16 : 0;
      ctx.fillRect(x + i * sw + gap / 2, y, sw - gap + 0.5, lh);
    }
  }

  ctx.restore();
}

/**
 * Draws the complete composite poster (or 8-slot Multi-Poster Collage grid)
 * cleanly onto `ctx` at exact target dimensions `w × h`.
 */
export function renderStudioPoster(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  doc: StudioDocument,
  images: LoadedImageMap
): void {
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // 1. Background Fill (Solid / Linear / Radial / Image)
  if (doc.bg.mode === 'linear') {
    const rad = ((doc.bg.angle ?? 135) * Math.PI) / 180;
    const dx = Math.cos(rad) * w * 0.5;
    const dy = Math.sin(rad) * h * 0.5;
    const g = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
    g.addColorStop(0, doc.bg.color || doc.colors.outerBg);
    g.addColorStop(1, doc.bg.color2 || doc.colors.accent);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (doc.bg.mode === 'radial') {
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.05, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, doc.bg.color || doc.colors.outerBg);
    g.addColorStop(1, doc.bg.color2 || '#0E0E10');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = doc.bg.color || doc.colors.outerBg || '#FAF9F6';
    ctx.fillRect(0, 0, w, h);
  }

  if (doc.bg.mode === 'image' && images['bg']) {
    ctx.save();
    if (doc.bg.blur > 0) ctx.filter = `blur(${doc.bg.blur}px)`;
    ctx.globalAlpha = clamp((doc.bg.opacity ?? 100) / 100, 0, 1);
    drawFittedImage(ctx, images['bg'], 0, 0, w, h, 'cover');
    ctx.restore();
  }

  // 2. Multi-Slot 8-Poster Collage Mode vs Single Poster Mode
  if (doc.multiSlotMode) {
    const pad = w * 0.05;
    const cols = w >= h ? 4 : 2;
    const rows = w >= h ? 2 : 4;
    const gap = Math.min(w, h) * 0.025;
    const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
    const ch = (h - pad * 2 - gap * (rows - 1)) / rows;

    doc.slots.slice(0, 8).forEach((slot, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const sx = pad + col * (cw + gap);
      const sy = pad + row * (ch + gap);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = doc.colors.paper || '#FFFFFF';
      roundRectPath(ctx, sx, sy, cw, ch, 6);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.clip();
      const sImg = images[`slot-${idx}`];
      if (sImg) {
        drawFittedImage(ctx, sImg, sx, sy, cw, ch * 0.82, 'cover');
      } else {
        ctx.fillStyle = hexToRgba(doc.colors.ink, 0.08);
        ctx.fillRect(sx, sy, cw, ch * 0.82);
        ctx.fillStyle = hexToRgba(doc.colors.ink, 0.45);
        ctx.font = fontSpec(doc.fonts.title, Math.min(cw, ch) * 0.14, 700);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`#${idx + 1}`, sx + cw / 2, sy + ch * 0.41);
      }
      ctx.fillStyle = doc.colors.ink;
      ctx.font = fontSpec(doc.fonts.label, Math.max(8, cw * 0.07), 700);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.title || `Slot ${idx + 1}`, sx + cw / 2, sy + ch * 0.91);
      ctx.restore();
    });
  } else {
    // 3. Base Native Tool Artwork rendered onto offscreen buffer for clean crop/pan/filter
    const artCanvas = document.createElement('canvas');
    artCanvas.width = Math.max(1, Math.round(w));
    artCanvas.height = Math.max(1, Math.round(h));
    const artCtx = artCanvas.getContext('2d');
    if (artCtx) {
      renderNativeToolArtwork(artCtx, artCanvas.width, artCanvas.height, doc, images);
    }

    const padPx = clamp(doc.view.paddingPx || 0, 0, Math.min(w, h) * 0.35) * (w / 600);
    const scale = clamp((doc.view.contentScale || 100) / 100, 0.2, 2);
    const widthPct = clamp((doc.view.contentWidthPct || 100) / 100, 0.2, 1);
    const dw = (w - padPx * 2) * widthPct * scale;
    const dh = (h - padPx * 2) * scale;
    const dx =
      (w - dw) / 2 + (doc.view.contentOffsetX || 0) * (w / 600);
    const dy =
      padPx +
      ((h - padPx * 2 - dh) * (doc.view.contentVerticalPct ?? 50)) / 100 +
      (doc.view.contentOffsetY || 0) * (h / 800);

    ctx.save();
    ctx.globalAlpha = clamp((doc.view.artworkOpacity ?? 100) / 100, 0, 1);
    const cssFilter = buildCssFilterString(doc.filters);
    if (cssFilter !== 'none') ctx.filter = cssFilter;

    if (doc.borderShadow.shadowEnabled) {
      ctx.shadowColor = hexToRgba(
        doc.borderShadow.shadowColor || '#000000',
        (doc.borderShadow.shadowOpacity ?? 28) / 100
      );
      ctx.shadowBlur = doc.borderShadow.shadowBlur ?? 18;
      ctx.shadowOffsetX = doc.borderShadow.shadowX ?? 0;
      ctx.shadowOffsetY = doc.borderShadow.shadowY ?? 8;
    }

    roundRectPath(ctx, dx, dy, dw, dh, (doc.borderShadow.borderRadius || 0) * (w / 600));
    ctx.clip();

    // Draw with artwork crop / pan / zoom
    const cx = clamp(doc.view.artworkCropX || 0, 0, 90) / 100;
    const cy = clamp(doc.view.artworkCropY || 0, 0, 90) / 100;
    const cw = clamp(doc.view.artworkCropW || 100, 10, 100) / 100;
    const ch = clamp(doc.view.artworkCropH || 100, 10, 100) / 100;
    const az = clamp((doc.view.artworkZoom || 100) / 100, 0.5, 3);
    const sx = artCanvas.width * cx;
    const sy = artCanvas.height * cy;
    const sw = Math.max(1, artCanvas.width * Math.min(cw, 1 - cx));
    const sh = Math.max(1, artCanvas.height * Math.min(ch, 1 - cy));
    const zw = dw * az;
    const zh = dh * az;
    const px = ((doc.view.artworkPanX || 0) / 100) * dw;
    const py = ((doc.view.artworkPanY || 0) / 100) * dh;

    ctx.drawImage(artCanvas, sx, sy, sw, sh, dx + (dw - zw) / 2 + px, dy + (dh - zh) / 2 + py, zw, zh);
    ctx.restore();

    // Release temp buffer
    artCanvas.width = 0;
    artCanvas.height = 0;

    // 4. Optional Brand Footer Bar
    if (doc.content.brandBarVisible) {
      const barH = Math.max(26, h * 0.055);
      ctx.fillStyle = doc.content.brandBarBg && doc.content.brandBarBg !== 'transparent' ? doc.content.brandBarBg : doc.colors.ink;
      ctx.fillRect(0, h - barH, w, barH);
      ctx.fillStyle = doc.content.brandBarColor || '#FFFFFF';
      ctx.font = fontSpec('IBM Plex Mono', barH * 0.36, 700);
      ctx.textBaseline = 'middle';
      drawTrackedText(ctx, (doc.content.brandBarText || 'ARCHIVAL PRINT').toUpperCase(), w / 2, h - barH / 2, Math.max(1, w * 0.004), 'center');
    }
  }

  // 5. Post-FX: Textures, Grain, Analog Tone, Vignette, Scratches, Edge Wear, Glass, Sprockets, Serrated, Tape
  applyPostFiltersAndTextures(ctx, w, h, doc.filters);

  // 6. Outer Poster Border
  if (doc.borderShadow.borderWidth > 0) {
    applyCanvasBorder(
      ctx,
      0,
      0,
      w,
      h,
      doc.borderShadow.borderWidth * (w / 600),
      doc.borderShadow.borderColor,
      doc.borderShadow.borderStyle,
      doc.borderShadow.borderRadius * (w / 600)
    );
  }

  // 7. Overlay User Layers (always on top, crisp, drag/resize/rotate enabled!)
  for (const layer of doc.layers) {
    drawUserLayer(ctx, w, h, layer, images);
  }

  ctx.restore();
}

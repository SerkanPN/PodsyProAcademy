import type { StudioDocument } from './studio-types';
import { applyTextCase, clamp, hexToRgba, seededRand } from './studio-utils';
import {
  drawBarcodeGraphic,
  drawFittedImage,
  drawPatentSchematic,
  drawPlayerBarGraphic,
  drawTrackedText,
  drawVectorIcon,
  drawWaveformGraphic,
  fontSpec,
  getOrBuildQrCanvas,
  roundRectPath,
  wrapLines,
} from './studio-draw-helpers';

export type LoadedImageMap = Record<string, HTMLImageElement | null>;

function monthNamesFor(lang: 'en' | 'tr' | 'id'): string[] {
  if (lang === 'tr') {
    return ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  }
  if (lang === 'id') {
    return ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  }
  return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
}

function dayShortFor(lang: 'en' | 'tr' | 'id'): string[] {
  if (lang === 'tr') return ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pa'];
  if (lang === 'id') return ['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'];
  return ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
}

/**
 * Renders the native base poster artwork for ALL 28 PodsyPro poster, calendar,
 * and ticket tools directly onto a 2D canvas — zero embeds, zero Fabric origin
 * shifts, zero async duplicate draws.
 */
export function renderNativeToolArtwork(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  doc: StudioDocument,
  images: LoadedImageMap
): void {
  const s = doc.toolSlug.toLowerCase();
  const c = doc.content;
  const col = doc.colors;
  const f = doc.fonts;
  const u = Math.min(w, h);
  const titleText = applyTextCase(c.title || 'TITLE', c.textCase);

  ctx.save();
  ctx.fillStyle = col.paper || '#FFFDF8';
  ctx.fillRect(0, 0, w, h);

  // =========================================================================
  // 1. POLAROID GALLERY (Fixes 3→6 async duplicate bug permanently!)
  // =========================================================================
  if (s === 'polaroid-poster') {
    ctx.fillStyle = col.outerBg;
    ctx.fillRect(0, 0, w, h);
    const photos = c.polaroidPhotos.slice(0, 4);
    const layout = c.layoutMode || 'tilted';

    const drawCard = (
      cx: number,
      cy: number,
      cw: number,
      angleDeg: number,
      img: HTMLImageElement | null,
      caption: string
    ) => {
      const ch = cw * 1.22;
      const pad = cw * 0.068;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = cw * 0.08;
      ctx.shadowOffsetY = cw * 0.032;
      ctx.fillStyle = col.paper || '#FFFFFF';
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, cw * 0.015);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      const px = -cw / 2 + pad;
      const py = -ch / 2 + pad;
      const pw = cw - pad * 2;
      const ph = pw;
      ctx.fillStyle = '#18181B';
      ctx.fillRect(px, py, pw, ph);
      if (img) {
        drawFittedImage(ctx, img, px, py, pw, ph, 'cover');
      } else {
        const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        grad.addColorStop(0, '#27272A');
        grad.addColorStop(1, '#111113');
        ctx.fillStyle = grad;
        ctx.fillRect(px, py, pw, ph);
        drawVectorIcon(ctx, 'camera', 0, py + ph / 2, pw * 0.18, 'rgba(255,255,255,0.22)');
      }

      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.script || f.title, cw * 0.095, 600);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(caption || 'MEMORY', 0, py + ph + (ch - pad - ph) / 2);
      ctx.restore();
    };

    if (layout === 'duo-clean') {
      const cw = Math.min(w * 0.42, h * 0.52);
      drawCard(w * 0.28, h * 0.45, cw, 0, images['polaroid-0'] || null, photos[0]?.caption || 'THEN');
      drawCard(w * 0.72, h * 0.45, cw, 0, images['polaroid-1'] || null, photos[1]?.caption || 'NOW');
    } else if (layout === 'grid-4') {
      const cw = Math.min(w * 0.38, h * 0.32);
      drawCard(w * 0.29, h * 0.28, cw, -2, images['polaroid-0'] || null, photos[0]?.caption || 'ONE');
      drawCard(w * 0.71, h * 0.28, cw, 2, images['polaroid-1'] || null, photos[1]?.caption || 'TWO');
      drawCard(w * 0.29, h * 0.65, cw, 1.5, images['polaroid-2'] || null, photos[2]?.caption || 'THREE');
      drawCard(w * 0.71, h * 0.65, cw, -1.5, images['polaroid-3'] || null, photos[3]?.caption || 'FOUR');
    } else if (layout === 'strip') {
      const cw = Math.min(w * 0.48, h * 0.22);
      drawCard(w * 0.5, h * 0.19, cw, 0, images['polaroid-0'] || null, photos[0]?.caption || 'ONE');
      drawCard(w * 0.5, h * 0.46, cw, 0, images['polaroid-1'] || null, photos[1]?.caption || 'TWO');
      drawCard(w * 0.5, h * 0.73, cw, 0, images['polaroid-2'] || null, photos[2]?.caption || 'THREE');
    } else {
      // Exact 3-frame Sweet Trio — NEVER duplicated
      const cw = Math.min(w * 0.43, h * 0.36);
      drawCard(w * 0.36, h * 0.24, cw, -6, images['polaroid-0'] || null, photos[0]?.caption || 'SUMMER SUNSET');
      drawCard(w * 0.65, h * 0.46, cw, 7, images['polaroid-1'] || null, photos[1]?.caption || 'WHERE WE LAUGHED');
      drawCard(w * 0.37, h * 0.69, cw, -4, images['polaroid-2'] || null, photos[2]?.caption || 'FOREVER US');
    }

    if (c.showText) {
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.label, u * 0.025, 700);
      ctx.textBaseline = 'bottom';
      drawTrackedText(ctx, (c.footerStamp || '').toUpperCase(), w / 2, h * 0.94, u * 0.004, 'center');
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 2. AIRBNB WELCOME SIGN (Crisp aligned columns & vector icons!)
  // =========================================================================
  if (s === 'airbnb-poster') {
    const pad = w * 0.085;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexToRgba(col.ink, 0.14);
    ctx.lineWidth = Math.max(1, u * 0.0025);
    ctx.strokeRect(pad * 0.55, pad * 0.55, w - pad * 1.1, h - pad * 1.1);

    ctx.fillStyle = col.accent;
    ctx.font = fontSpec(f.title, u * 0.12, 600);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(c.title || 'Welcome', w / 2, h * 0.1);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.label, u * 0.022, 600);
    drawTrackedText(ctx, (c.subtitle || '').toUpperCase(), w / 2, h * 0.23, u * 0.004, 'center');

    if (c.showDivider) {
      ctx.fillStyle = hexToRgba(col.ink, 0.2);
      ctx.fillRect(pad, h * 0.285, w - pad * 2, Math.max(1, u * 0.002));
    }

    const colGap = w * 0.06;
    const leftX = pad;
    const colW = (w - pad * 2 - colGap) / 2;
    const rightX = leftX + colW + colGap;

    let ly = h * 0.335;
    const section = (x: number, y: number, icon: 'wifi' | 'pin' | 'compass' | 'star', heading: string, lines: string[], width: number) => {
      drawVectorIcon(ctx, icon, x + u * 0.02, y + u * 0.015, u * 0.032, col.accent);
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.label, u * 0.025, 700);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTrackedText(ctx, heading, x + u * 0.05, y + u * 0.002, u * 0.002, 'left');
      ctx.fillStyle = hexToRgba(col.ink, 0.3);
      ctx.fillRect(x, y + u * 0.045, width, 1);

      let cy = y + u * 0.065;
      ctx.fillStyle = hexToRgba(col.ink, 0.85);
      ctx.font = fontSpec(f.body, u * 0.024, 400);
      for (const ln of lines) {
        const wrapped = wrapLines(ctx, ln, width, 3);
        for (const wl of wrapped) {
          ctx.fillText(wl, x, cy);
          cy += u * 0.036;
        }
      }
      return cy + u * 0.035;
    };

    ly = section(leftX, ly, 'wifi', 'WIFI', [`Network: ${c.wifiName}`, `Password: ${c.wifiPassword}`], colW);
    ly = section(leftX, ly, 'pin', 'LOCATION', [c.location], colW);
    ly = section(leftX, ly, 'compass', 'CONTACT', [`Host: ${c.hostName}`, `Ph: ${c.contactPhone}`], colW);
    section(leftX, ly, 'star', 'CHECK OUT', [`Time: ${c.checkoutTime}`], colW);

    const rules = (c.houseRules || '').split('\n').filter(Boolean);
    section(rightX, h * 0.335, 'star', 'HOUSE RULES', rules.map((r) => `• ${r}`), colW);

    if (c.qrUrl) {
      const qr = getOrBuildQrCanvas(c.qrUrl, col.ink, col.paper);
      const qSize = Math.min(colW * 0.45, h * 0.12);
      if (qr) {
        ctx.drawImage(qr, rightX, h * 0.78, qSize, qSize);
        ctx.fillStyle = hexToRgba(col.ink, 0.65);
        ctx.font = fontSpec(f.label, u * 0.017, 600);
        ctx.textAlign = 'left';
        ctx.fillText('SCAN FOR GUIDE', rightX, h * 0.78 + qSize + u * 0.012);
      }
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 3. RECEIPT POSTER
  // =========================================================================
  if (s === 'receipt-poster') {
    ctx.fillStyle = col.outerBg;
    ctx.fillRect(0, 0, w, h);
    const rw = Math.min(w * 0.76, h * 0.6);
    const rx = (w - rw) / 2;
    const ry = h * 0.08;
    const rh = h * 0.84;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.16)';
    ctx.shadowBlur = u * 0.04;
    ctx.shadowOffsetY = u * 0.015;
    ctx.fillStyle = col.paper;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();

    const p = rw * 0.09;
    let cy = ry + p * 1.1;
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, rw * 0.095, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText((c.storeName || c.title).toUpperCase(), w / 2, cy);
    cy += rw * 0.12;

    ctx.font = fontSpec(f.body, rw * 0.036, 500);
    ctx.fillStyle = hexToRgba(col.ink, 0.72);
    ctx.fillText((c.receiptLabel || 'CUSTOMER COPY').toUpperCase(), w / 2, cy);
    cy += rw * 0.075;

    ctx.textAlign = 'left';
    ctx.font = fontSpec('IBM Plex Mono', rw * 0.032, 400);
    ctx.fillText(`DATE: ${c.dateStr}`, rx + p, cy);
    ctx.textAlign = 'right';
    ctx.fillText(`ORDER #${c.orderNo}`, rx + rw - p, cy);
    cy += rw * 0.055;
    ctx.textAlign = 'left';
    ctx.fillText(`CASHIER: ${c.cashier}`, rx + p, cy);
    cy += rw * 0.065;

    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = hexToRgba(col.ink, 0.45);
    ctx.beginPath();
    ctx.moveTo(rx + p, cy);
    ctx.lineTo(rx + rw - p, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    cy += rw * 0.055;

    ctx.font = fontSpec('IBM Plex Mono', rw * 0.038, 500);
    ctx.fillStyle = col.ink;
    for (const item of c.receiptItems.slice(0, 12)) {
      ctx.textAlign = 'left';
      ctx.fillText(item.name, rx + p, cy);
      ctx.textAlign = 'right';
      ctx.fillText(item.value, rx + rw - p, cy);
      cy += rw * 0.075;
    }

    cy += rw * 0.03;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(rx + p, cy);
    ctx.lineTo(rx + rw - p, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    cy += rw * 0.065;

    ctx.fillStyle = col.accent;
    ctx.font = fontSpec(f.title, rw * 0.052, 700);
    ctx.textAlign = 'center';
    ctx.fillText((c.subtitle || 'THANK YOU').toUpperCase(), w / 2, cy);

    if (c.showBarcode) {
      drawBarcodeGraphic(ctx, c.barcodeValue, rx + p * 1.4, ry + rh - rw * 0.34, rw - p * 2.8, rw * 0.18, col.ink, c.barcodeValue);
    }
    ctx.fillStyle = hexToRgba(col.ink, 0.65);
    ctx.font = fontSpec('IBM Plex Mono', rw * 0.028, 500);
    ctx.fillText((c.footerStamp || '').toUpperCase(), w / 2, ry + rh - rw * 0.09);
    ctx.restore();
    return;
  }

  // =========================================================================
  // 4. TYPOGRAPHY / DICTIONARY POSTER
  // =========================================================================
  if (s === 'typography-poster') {
    const pad = w * 0.1;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    if (c.layoutMode === 'manifesto') {
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.title, u * 0.115, 800);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const lines = wrapLines(ctx, (c.definition1 || c.title).toUpperCase(), w - pad * 2, 8);
      let y = h * 0.18;
      for (const ln of lines) {
        ctx.fillText(ln, pad, y);
        y += u * 0.125;
      }
      ctx.fillStyle = col.accent;
      ctx.fillRect(pad, y + u * 0.02, w * 0.25, u * 0.012);
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.label, u * 0.028, 600);
      ctx.fillText((c.quoteAuthor || '').toUpperCase(), pad, y + u * 0.065);
    } else if (c.layoutMode === 'quote') {
      ctx.fillStyle = col.accent;
      ctx.font = fontSpec(f.title, u * 0.24, 700);
      ctx.textAlign = 'center';
      ctx.fillText('“', w / 2, h * 0.28);
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.title, u * 0.056, 600, 'italic');
      const lines = wrapLines(ctx, c.definition1 || c.title, w - pad * 2, 6);
      let y = h * 0.4;
      for (const ln of lines) {
        ctx.fillText(ln, w / 2, y);
        y += u * 0.075;
      }
      ctx.fillStyle = hexToRgba(col.ink, 0.65);
      ctx.font = fontSpec(f.label, u * 0.025, 600);
      drawTrackedText(ctx, `— ${(c.quoteAuthor || '').toUpperCase()}`, w / 2, h * 0.78, u * 0.004, 'center');
    } else {
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.title, u * 0.135, 700);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(c.title || 'Serenity', pad, h * 0.2);

      ctx.fillStyle = col.accent;
      ctx.font = fontSpec('IBM Plex Mono', u * 0.036, 400);
      ctx.fillText(`${c.phonetics}  ·  ${c.partOfSpeech}`, pad, h * 0.34);

      if (c.showDivider) {
        ctx.fillStyle = col.ink;
        ctx.fillRect(pad, h * 0.405, w - pad * 2, Math.max(2, u * 0.004));
      }

      let y = h * 0.45;
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.body, u * 0.032, 400);
      [c.definition1, c.definition2, c.definition3].filter(Boolean).forEach((d, idx) => {
        const lines = wrapLines(ctx, `${idx + 1}.  ${d}`, w - pad * 2, 3);
        for (const ln of lines) {
          ctx.fillText(ln, pad, y);
          y += u * 0.045;
        }
        y += u * 0.025;
      });

      ctx.fillStyle = hexToRgba(col.ink, 0.65);
      ctx.font = fontSpec(f.body, u * 0.026, 400, 'italic');
      ctx.fillText(`syn: ${c.synonyms}`, pad, h * 0.78);

      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.label, u * 0.022, 600);
      ctx.textAlign = 'center';
      drawTrackedText(ctx, (c.quoteAuthor || '').toUpperCase(), w / 2, h * 0.9, u * 0.004, 'center');
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 5. COORDINATES POSTER
  // =========================================================================
  if (s === 'coordinates-poster') {
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexToRgba(col.gridLine, 0.4);
    ctx.lineWidth = 1;
    const step = u * 0.08;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    drawVectorIcon(ctx, c.iconKind || 'pin', w / 2, h * 0.25, u * 0.14, col.accent);
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.label, u * 0.026, 700);
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, (c.location || '').toUpperCase(), w / 2, h * 0.37, u * 0.006, 'center');

    ctx.font = fontSpec(f.title, u * 0.082, 700);
    ctx.fillText(c.latitude || '41.0082° N', w / 2, h * 0.48);
    ctx.fillText(c.longitude || '28.9784° E', w / 2, h * 0.56);

    if (c.showDivider) {
      ctx.fillStyle = col.accent;
      ctx.fillRect(w * 0.4, h * 0.635, w * 0.2, Math.max(2, u * 0.004));
    }

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.048, 600);
    drawTrackedText(ctx, titleText, w / 2, h * 0.72, u * 0.005, 'center');
    ctx.fillStyle = hexToRgba(col.ink, 0.7);
    ctx.font = fontSpec(f.body, u * 0.028, 400);
    ctx.fillText(c.subtitle || '', w / 2, h * 0.78);
    ctx.font = fontSpec(f.label, u * 0.02, 600);
    drawTrackedText(ctx, (c.footerStamp || '').toUpperCase(), w / 2, h * 0.9, u * 0.004, 'center');
    ctx.restore();
    return;
  }

  // =========================================================================
  // 6. STAR MAP POSTER
  // =========================================================================
  if (s === 'starmap-poster') {
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);
    const r = Math.min(w * 0.39, h * 0.33);
    const cx = w / 2;
    const cy = h * 0.42;

    const skyGrad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    skyGrad.addColorStop(0, '#1B2845');
    skyGrad.addColorStop(1, '#080C16');
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = skyGrad;
    ctx.fill();
    ctx.clip();

    const rand = seededRand(
      Array.from(`${c.dateStr}${c.location}${c.timeStr}`).reduce((a, ch) => a * 31 + ch.charCodeAt(0), 17)
    );
    const pts: { x: number; y: number }[] = [];
    const starCount = Math.max(80, Math.min(600, c.starDensity || 260));
    for (let i = 0; i < starCount; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * r * 0.96;
      const sx = cx + Math.cos(a) * dist;
      const sy = cy + Math.sin(a) * dist;
      const sr = rand() > 0.9 ? 2.4 : rand() > 0.65 ? 1.5 : 0.9;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + rand() * 0.6})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      if (i < 24) pts.push({ x: sx, y: sy });
    }

    if (c.showConstellations) {
      ctx.strokeStyle = hexToRgba(col.accent, 0.65);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < pts.length - 1; i++) {
        if (Math.hypot(pts[i].x - pts[i + 1].x, pts[i].y - pts[i + 1].y) < r * 0.55) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Brass / Crisp rings
    ctx.strokeStyle = col.ink;
    ctx.lineWidth = Math.max(1.5, u * 0.004);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.035, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.056, 700);
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, titleText, w / 2, h * 0.77, u * 0.007, 'center');
    ctx.fillStyle = hexToRgba(col.ink, 0.75);
    ctx.font = fontSpec(f.label, u * 0.025, 500);
    drawTrackedText(ctx, (c.subtitle || `${c.dateStr} · ${c.timeStr}`).toUpperCase(), w / 2, h * 0.835, u * 0.004, 'center');
    ctx.font = fontSpec('IBM Plex Mono', u * 0.02, 500);
    drawTrackedText(ctx, (c.footerStamp || c.location).toUpperCase(), w / 2, h * 0.89, u * 0.003, 'center');
    ctx.restore();
    return;
  }

  // =========================================================================
  // 7. CASSETTE TAPE POSTER
  // =========================================================================
  if (s === 'cassette-poster') {
    ctx.fillStyle = col.outerBg;
    ctx.fillRect(0, 0, w, h);
    const tw = Math.min(w * 0.78, h * 0.88);
    const th = tw * 0.63;
    const tx = (w - tw) / 2;
    const ty = (h - th) * 0.44;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = tw * 0.06;
    ctx.shadowOffsetY = tw * 0.03;
    ctx.fillStyle = col.body || '#27272A';
    roundRectPath(ctx, tx, ty, tw, th, tw * 0.045);
    ctx.fill();
    ctx.restore();

    // Label sticker
    const lx = tx + tw * 0.07;
    const ly = ty + th * 0.08;
    const lw = tw * 0.86;
    const lh = th * 0.6;
    ctx.fillStyle = col.label || '#F6E8CE';
    roundRectPath(ctx, lx, ly, lw, lh, tw * 0.02);
    ctx.fill();

    // Stripes
    ctx.fillStyle = col.accent;
    ctx.fillRect(lx, ly + lh * 0.7, lw, lh * 0.14);
    ctx.fillStyle = hexToRgba(col.accent, 0.55);
    ctx.fillRect(lx, ly + lh * 0.86, lw, lh * 0.08);

    // Handwritten mixtape label
    ctx.fillStyle = '#1C1917';
    ctx.font = fontSpec(f.script || f.title, tw * 0.078, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.title || 'Summer Mixtape', w / 2, ly + lh * 0.24);

    ctx.font = fontSpec('IBM Plex Mono', tw * 0.024, 600);
    ctx.textAlign = 'left';
    ctx.fillText(c.sideLabel || 'SIDE A', lx + lw * 0.05, ly + lh * 0.52);
    ctx.textAlign = 'right';
    ctx.fillText(c.year || '1994', lx + lw * 0.95, ly + lh * 0.52);

    // Tape window & spools
    const wx = w / 2 - tw * 0.24;
    const wy = ly + lh * 0.38;
    const ww = tw * 0.48;
    const wh = th * 0.18;
    ctx.fillStyle = '#18181B';
    roundRectPath(ctx, wx, wy, ww, wh, wh * 0.25);
    ctx.fill();

    for (const sx of [wx + ww * 0.26, wx + ww * 0.74]) {
      ctx.fillStyle = '#F4F4F5';
      ctx.beginPath();
      ctx.arc(sx, wy + wh / 2, wh * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.arc(sx, wy + wh / 2, wh * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom trapezoid
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.moveTo(tx + tw * 0.18, ty + th);
    ctx.lineTo(tx + tw * 0.24, ty + th * 0.78);
    ctx.lineTo(tx + tw * 0.76, ty + th * 0.78);
    ctx.lineTo(tx + tw * 0.82, ty + th);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.055, 700);
    ctx.textAlign = 'center';
    drawTrackedText(ctx, titleText, w / 2, ty + th + h * 0.08, u * 0.006, 'center');
    ctx.font = fontSpec(f.label, u * 0.022, 600);
    drawTrackedText(ctx, (c.subtitle || '').toUpperCase(), w / 2, ty + th + h * 0.13, u * 0.004, 'center');
    ctx.restore();
    return;
  }

  // =========================================================================
  // 8. TYPEWRITER LETTER / POEM
  // =========================================================================
  if (s === 'typewriter-poster') {
    const pad = w * 0.12;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexToRgba(col.ink, 0.22);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad * 0.6, pad * 0.6, w - pad * 1.2, h - pad * 1.2);

    ctx.fillStyle = col.accent;
    ctx.font = fontSpec('Courier Prime', u * 0.025, 700);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(c.dateStr || c.title, w - pad, h * 0.14);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec('Courier Prime', u * 0.036, 700);
    ctx.textAlign = 'left';
    ctx.fillText(c.salutation || 'Dearest Friend,', pad, h * 0.24);

    ctx.font = fontSpec('Courier Prime', u * 0.03, 400);
    const lines = wrapLines(ctx, c.bodyText || '', w - pad * 2, 18);
    let y = h * 0.33;
    for (const ln of lines) {
      ctx.fillText(ln, pad, y);
      y += u * 0.052;
    }

    ctx.fillText(c.signoff || 'With warmth,', pad, Math.min(h * 0.78, y + u * 0.06));
    ctx.fillStyle = col.accent;
    ctx.font = fontSpec(f.script || 'Caveat', u * 0.068, 600);
    ctx.fillText(c.signatureName || 'Yours Truly', pad, Math.min(h * 0.83, y + u * 0.11));
    ctx.restore();
    return;
  }

  // =========================================================================
  // 9. PATENT BLUEPRINT POSTER
  // =========================================================================
  if (s === 'patent-poster') {
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);
    const step = u * 0.045;
    ctx.strokeStyle = col.gridLine || 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const pad = w * 0.07;
    ctx.strokeStyle = col.schema || col.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.048, 700);
    ctx.textBaseline = 'top';
    drawTrackedText(ctx, titleText, w / 2, pad + h * 0.04, u * 0.006, 'center');
    ctx.font = fontSpec('IBM Plex Mono', u * 0.022, 500);
    drawTrackedText(ctx, `${c.patentNumber}  ·  ${c.issueDate}`, w / 2, pad + h * 0.1, u * 0.003, 'center');

    drawPatentSchematic(ctx, c.patentSchematic || 'camera', w / 2, h * 0.51, Math.min(w, h) * 0.62, col.schema || col.ink);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec('IBM Plex Mono', u * 0.024, 600);
    ctx.textAlign = 'center';
    ctx.fillText(c.figureLabel || 'FIG. 1', w / 2, h * 0.79);
    ctx.font = fontSpec(f.label, u * 0.022, 600);
    drawTrackedText(ctx, `INVENTOR: ${c.inventor}`, w / 2, h * 0.855, u * 0.004, 'center');
    ctx.restore();
    return;
  }

  // =========================================================================
  // 10. PANTONE COLOR SWATCH POSTER
  // =========================================================================
  if (s === 'pantone-poster') {
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);
    const pad = w * 0.09;
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.06, 700);
    ctx.textBaseline = 'top';
    drawTrackedText(ctx, titleText, pad, h * 0.08, u * 0.004, 'left');

    const blocks = c.pantoneBlocks.slice(0, 6);
    const cols = blocks.length > 4 ? 3 : 2;
    const rows = Math.ceil(blocks.length / cols);
    const gap = w * 0.04;
    const cardW = (w - pad * 2 - gap * (cols - 1)) / cols;
    const areaH = h * 0.66;
    const cardH = (areaH - gap * (rows - 1)) / rows;

    blocks.forEach((b, i) => {
      const colIdx = i % cols;
      const rowIdx = Math.floor(i / cols);
      const bx = pad + colIdx * (cardW + gap);
      const by = h * 0.19 + rowIdx * (cardH + gap);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.09)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(bx, by, cardW, cardH);
      ctx.restore();

      ctx.fillStyle = b.hex;
      ctx.fillRect(bx + cardW * 0.04, by + cardW * 0.04, cardW * 0.92, cardH * 0.72);
      ctx.fillStyle = '#18181B';
      ctx.font = fontSpec(f.label, cardW * 0.09, 700);
      ctx.textAlign = 'left';
      ctx.fillText(b.code || b.hex, bx + cardW * 0.06, by + cardH * 0.8);
      ctx.fillStyle = '#52525B';
      ctx.font = fontSpec(f.body, cardW * 0.072, 400);
      ctx.fillText(b.name, bx + cardW * 0.06, by + cardH * 0.89);
    });

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.label, u * 0.022, 600);
    drawTrackedText(ctx, (c.footerStamp || '').toUpperCase(), w / 2, h * 0.91, u * 0.005, 'center');
    ctx.restore();
    return;
  }

  // =========================================================================
  // 11. VINTAGE NEWSPAPER FRONT PAGE
  // =========================================================================
  if (s === 'newspaper-poster') {
    const pad = w * 0.07;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec('Playfair Display', u * 0.068, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText((c.newspaperTitle || 'THE DAILY CHRONICLE').toUpperCase(), w / 2, h * 0.06);

    ctx.fillRect(pad, h * 0.14, w - pad * 2, 2);
    ctx.font = fontSpec('IBM Plex Mono', u * 0.02, 600);
    ctx.textAlign = 'left';
    ctx.fillText((c.dateStr || '').toUpperCase(), pad, h * 0.152);
    ctx.textAlign = 'right';
    ctx.fillText((c.priceBadge || 'PRICE 5¢').toUpperCase(), w - pad, h * 0.152);
    ctx.fillRect(pad, h * 0.185, w - pad * 2, 2);

    ctx.font = fontSpec(f.title, u * 0.068, 800);
    ctx.textAlign = 'center';
    ctx.fillText(titleText, w / 2, h * 0.215);

    const imgX = pad;
    const imgY = h * 0.31;
    const imgW = w - pad * 2;
    const imgH = h * 0.3;
    ctx.fillStyle = '#27272A';
    ctx.fillRect(imgX, imgY, imgW, imgH);
    const photo = images['photo'] || null;
    if (photo) {
      ctx.save();
      ctx.filter = 'grayscale(100%) contrast(118%)';
      drawFittedImage(ctx, photo, imgX, imgY, imgW, imgH, 'cover');
      ctx.restore();
    } else {
      drawVectorIcon(ctx, 'camera', w / 2, imgY + imgH / 2, imgH * 0.22, 'rgba(255,255,255,0.3)');
    }

    const colGap = w * 0.05;
    const colW = (w - pad * 2 - colGap) / 2;
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec('Source Serif 4', u * 0.022, 400);
    ctx.textAlign = 'left';
    const c1 = wrapLines(ctx, c.col1 || '', colW, 14);
    const c2 = wrapLines(ctx, c.col2 || '', colW, 14);
    let y1 = h * 0.64;
    for (const ln of c1) { ctx.fillText(ln, pad, y1); y1 += u * 0.032; }
    let y2 = h * 0.64;
    for (const ln of c2) { ctx.fillText(ln, pad + colW + colGap, y2); y2 += u * 0.032; }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 12. HEART WORD CLOUD POSTER
  // =========================================================================
  if (s === 'heart-poster') {
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h * 0.45;
    const hs = Math.min(w, h) * 0.36;

    // Heart clip path filled with repeated typographic vows/lyrics
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy + hs * 0.85);
    ctx.bezierCurveTo(cx - hs * 1.15, cy + hs * 0.2, cx - hs * 1.15, cy - hs * 0.9, cx, cy - hs * 0.32);
    ctx.bezierCurveTo(cx + hs * 1.15, cy - hs * 0.9, cx + hs * 1.15, cy + hs * 0.2, cx, cy + hs * 0.85);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = col.accent;
    ctx.font = fontSpec(f.title, u * 0.026, 700);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const phrase = `${(c.lyrics || 'FOREVER & ALWAYS · LOVE · TOGETHER · ').toUpperCase()} `;
    const longLine = phrase.repeat(12);
    for (let y = cy - hs; y < cy + hs; y += u * 0.03) {
      ctx.fillText(longLine, cx - hs * 1.1, y);
    }
    ctx.restore();

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.056, 700);
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, titleText, w / 2, h * 0.78, u * 0.006, 'center');
    ctx.fillStyle = hexToRgba(col.ink, 0.7);
    ctx.font = fontSpec(f.label, u * 0.024, 500);
    drawTrackedText(ctx, `${c.subtitle} · ${c.dateStr}`.toUpperCase(), w / 2, h * 0.84, u * 0.004, 'center');
    ctx.restore();
    return;
  }

  // =========================================================================
  // 13. TODDLER MILESTONE POSTER
  // =========================================================================
  if (s === 'toddler-poster') {
    const pad = w * 0.075;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = col.accent;
    ctx.font = fontSpec(f.title, u * 0.1, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(c.childName || c.title, w / 2, h * 0.06);
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.label, u * 0.024, 600);
    drawTrackedText(ctx, (c.birthDate || '').toUpperCase(), w / 2, h * 0.18, u * 0.004, 'center');

    // Photo center
    const pw = w * 0.42;
    const ph = pw;
    const px = (w - pw) / 2;
    const py = h * 0.24;
    ctx.save();
    roundRectPath(ctx, px, py, pw, ph, u * 0.03);
    ctx.fillStyle = hexToRgba(col.accent, 0.12);
    ctx.fill();
    ctx.clip();
    if (images['photo']) {
      drawFittedImage(ctx, images['photo'], px, py, pw, ph, 'cover');
    } else {
      drawVectorIcon(ctx, 'star', w / 2, py + ph / 2, pw * 0.28, col.accent);
    }
    ctx.restore();

    // Stats strip
    ctx.fillStyle = col.accent;
    roundRectPath(ctx, pad, h * 0.56, w - pad * 2, h * 0.07, u * 0.02);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(f.label, u * 0.026, 700);
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, (c.statsText || '').toUpperCase(), w / 2, h * 0.595, u * 0.004, 'center');

    const colW = (w - pad * 2 - w * 0.04) / 2;
    const drawCardBox = (x: number, heading: string, text: string) => {
      ctx.fillStyle = hexToRgba(col.ink, 0.05);
      roundRectPath(ctx, x, h * 0.66, colW, h * 0.24, u * 0.02);
      ctx.fill();
      ctx.fillStyle = col.accent;
      ctx.font = fontSpec(f.label, u * 0.024, 700);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(heading, x + u * 0.03, h * 0.68);
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.body, u * 0.024, 500);
      let y = h * 0.725;
      for (const ln of text.split('\n').filter(Boolean).slice(0, 6)) {
        ctx.fillText(`• ${ln}`, x + u * 0.03, y);
        y += u * 0.036;
      }
    };
    drawCardBox(pad, 'THINGS I LOVE', c.lovesText || '');
    drawCardBox(pad + colW + w * 0.04, 'I CAN DO', c.skillsText || '');
    ctx.restore();
    return;
  }

  // =========================================================================
  // 14. VINYL RECORD POSTER (With REAL Spiral Lyrics!)
  // =========================================================================
  if (s === 'vinyl-poster') {
    const pad = w * 0.08;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.label, u * 0.024, 700);
    ctx.textBaseline = 'top';
    drawTrackedText(ctx, (c.artist || c.topLeft).toUpperCase(), pad, h * 0.06, u * 0.004, 'left');
    drawTrackedText(ctx, (c.year || c.topRight).toUpperCase(), w - pad, h * 0.06, u * 0.004, 'right');

    const r = Math.min(w, h) * ((c.vinylSizePct || 68) / 100) * 0.56;
    const cx = w / 2;
    const cy = h * 0.48;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#111114';
    ctx.fill();

    // Grooves
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let gr = r * 0.42; gr < r * 0.96; gr += r * 0.04) {
      ctx.beginPath();
      ctx.arc(cx, cy, gr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Spiral lyrics text
    const lyrics = (c.lyrics || 'EVERY CHORD REMEMBERS · ').toUpperCase() + ' ';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    const chars = Array.from(lyrics.repeat(4));
    ctx.font = fontSpec(f.spiral || f.title, Math.max(7, Math.min(c.spiralMaxSize || 12, r * 0.05)), 600, c.spiralStyle || 'normal');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let angle = -Math.PI / 2;
    for (let i = 0; i < Math.min(chars.length, 320); i++) {
      const progress = i / 320;
      const sr = r * (0.91 - progress * 0.46);
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * sr, cy + Math.sin(angle) * sr);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
      angle += 0.095 + progress * 0.04;
    }

    // Center label
    const lr = r * ((c.vinylLabelSizePct || 34) / 100);
    ctx.fillStyle = col.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, lr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(f.title, lr * 0.22, 700);
    ctx.fillText(c.songTitle.slice(0, 16), cx, cy - lr * 0.22);
    ctx.fillStyle = col.paper;
    ctx.beginPath();
    ctx.arc(cx, cy, lr * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.055, 700);
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, (c.songTitle || c.title).toUpperCase(), w / 2, h * 0.84, u * 0.005, 'center');
    ctx.fillStyle = hexToRgba(col.ink, 0.65);
    ctx.font = fontSpec(f.label, u * 0.022, 600);
    drawTrackedText(ctx, (c.bottomText || c.artist).toUpperCase(), w / 2, h * 0.9, u * 0.004, 'center');
    ctx.restore();
    return;
  }

  // =========================================================================
  // 15. SOUNDWAVE POSTER
  // =========================================================================
  if (s === 'soundwave-poster') {
    const pad = w * 0.08;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.label, u * 0.022, 600);
    ctx.textBaseline = 'top';
    drawTrackedText(ctx, (c.topLeft || '').toUpperCase(), pad, h * 0.07, u * 0.004, 'left');
    drawTrackedText(ctx, (c.topRight || '').toUpperCase(), w - pad, h * 0.07, u * 0.004, 'right');

    const ww = w * ((c.waveWidthPct || 86) / 100);
    const wh = h * ((c.waveHeightPct || 40) / 100) * 0.55;
    drawWaveformGraphic(ctx, c.waveSamples, (w - ww) / 2, h * 0.44 - wh / 2, ww, wh, {
      mode: c.waveMode || 'mirror',
      density: c.waveDensity || 64,
      thickness: c.waveThickness || 4,
      colors: c.waveColors?.length ? c.waveColors : [col.wave || col.accent, col.ink],
      solid: c.waveSolid,
      gradAngle: c.waveGradAngle || 0,
    });

    if (c.showDivider) {
      ctx.fillStyle = hexToRgba(col.ink, 0.25);
      ctx.fillRect(pad, h * 0.72, w - pad * 2, Math.max(1.5, u * 0.002));
    }

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.056, 700);
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, titleText, w / 2, h * 0.79, u * 0.006, 'center');
    ctx.fillStyle = hexToRgba(col.ink, 0.7);
    ctx.font = fontSpec(f.label, u * 0.024, 500);
    drawTrackedText(ctx, (c.subtitle || '').toUpperCase(), w / 2, h * 0.85, u * 0.004, 'center');

    if (c.qrUrl) {
      const qr = getOrBuildQrCanvas(c.qrUrl, col.ink, col.paper);
      const qSize = u * ((c.qrSize || 14) / 100);
      if (qr) ctx.drawImage(qr, w - pad - qSize, h * 0.88 - qSize / 2, qSize, qSize);
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 16. ALBUM POSTER
  // =========================================================================
  if (s === 'album-poster') {
    const pad = w * 0.08;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    const artSize = Math.min(w - pad * 2, h * 0.56);
    const ax = (w - artSize) / 2;
    const ay = pad;

    ctx.fillStyle = '#18181B';
    ctx.fillRect(ax, ay, artSize, artSize);
    if (images['photo']) {
      drawFittedImage(ctx, images['photo'], ax, ay, artSize, artSize, 'cover');
    } else {
      const g = ctx.createLinearGradient(ax, ay, ax + artSize, ay + artSize);
      g.addColorStop(0, col.accent);
      g.addColorStop(1, '#111114');
      ctx.fillStyle = g;
      ctx.fillRect(ax, ay, artSize, artSize);
      drawVectorIcon(ctx, 'vinyl', w / 2, ay + artSize / 2, artSize * 0.34, 'rgba(255,255,255,0.28)');
    }

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.068, 800);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText((c.albumTitle || c.title).toUpperCase(), pad, ay + artSize + h * 0.035);

    ctx.fillStyle = col.accent;
    ctx.font = fontSpec(f.label, u * 0.028, 700);
    ctx.fillText(`${c.artist}  ·  ${c.year}`.toUpperCase(), pad, ay + artSize + h * 0.095);

    ctx.fillStyle = hexToRgba(col.ink, 0.8);
    ctx.font = fontSpec('IBM Plex Mono', u * 0.022, 400);
    let ty = ay + artSize + h * 0.145;
    c.tracklist.slice(0, 8).forEach((t) => {
      ctx.fillText(t, pad, ty);
      ty += u * 0.032;
    });

    // Color swatch strip
    const swatchColors = doc.dominantColors.slice(0, 5);
    swatchColors.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      ctx.fillRect(w - pad - (swatchColors.length - idx) * u * 0.04, ay + artSize + h * 0.045, u * 0.034, u * 0.034);
    });
    ctx.restore();
    return;
  }

  // =========================================================================
  // 17. SPOTIFY POSTER (Real scannable code!)
  // =========================================================================
  if (s === 'spotify-poster') {
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    if (images['photo']) {
      ctx.save();
      ctx.filter = 'blur(26px) brightness(55%)';
      drawFittedImage(ctx, images['photo'], -24, -24, w + 48, h + 48, 'cover');
      ctx.restore();
    }

    const cw = w * 0.78;
    const ch = h * 0.82;
    const cx = (w - cw) / 2;
    const cy = (h - ch) / 2;
    ctx.fillStyle = 'rgba(20, 22, 28, 0.72)';
    roundRectPath(ctx, cx, cy, cw, ch, u * 0.035);
    ctx.fill();

    const pad = cw * 0.08;
    const artSize = cw - pad * 2;
    ctx.save();
    roundRectPath(ctx, cx + pad, cy + pad, artSize, artSize, u * 0.02);
    ctx.fillStyle = '#27272A';
    ctx.fill();
    ctx.clip();
    if (images['photo']) {
      drawFittedImage(ctx, images['photo'], cx + pad, cy + pad, artSize, artSize, 'cover');
    } else {
      drawVectorIcon(ctx, 'music', w / 2, cy + pad + artSize / 2, artSize * 0.28, col.accent);
    }
    ctx.restore();

    // Scannable Spotify Code
    if (images['spotify-code']) {
      const sw = artSize * 0.78;
      const sh = sw * 0.25;
      ctx.drawImage(images['spotify-code'], w / 2 - sw / 2, cy + pad + artSize + ch * 0.02, sw, sh);
    }

    if (c.playerVisible) {
      drawPlayerBarGraphic(ctx, cx + pad, cy + ch * 0.68, artSize, ch * 0.26, {
        color: '#FFFFFF',
        accent: col.accent,
        progress: c.playerProgress,
        start: c.playerStart,
        end: c.playerEnd,
        showHeart: c.playerHeart,
        title: c.songTitle || c.title,
        artist: c.artist,
        fontFamily: f.body,
      });
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 18. MET MUSEUM ART POSTER
  // =========================================================================
  if (s === 'met-poster') {
    const pad = w * ((c.dividerThickness ? 0.075 : 0.06));
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    const artH = h * ((c.metImageHeightPct || 68) / 100);
    const aw = w - pad * 2;
    ctx.fillStyle = '#E4E4E7';
    ctx.fillRect(pad, pad, aw, artH - pad);
    if (images['photo']) {
      drawFittedImage(ctx, images['photo'], pad, pad, aw, artH - pad, doc.view.contentFit || 'cover');
    } else {
      const g = ctx.createLinearGradient(pad, pad, pad + aw, artH);
      g.addColorStop(0, '#5A7684');
      g.addColorStop(0.55, '#D2B48C');
      g.addColorStop(1, '#3D4C53');
      ctx.fillStyle = g;
      ctx.fillRect(pad, pad, aw, artH - pad);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = fontSpec(f.title, u * 0.042, 600, 'italic');
      ctx.textAlign = 'center';
      ctx.fillText('Select artwork from MET archive', w / 2, pad + (artH - pad) / 2);
    }

    ctx.fillStyle = col.ink;
    ctx.fillRect(pad, artH + u * 0.015, aw, Math.max(1.5, c.dividerThickness || 2));

    const art = c.metArtwork || {};
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.056, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(art.Title || c.title, w / 2, artH + h * 0.04);

    ctx.fillStyle = hexToRgba(col.ink, 0.78);
    ctx.font = fontSpec(f.label, u * 0.025, 600);
    const sub = [art['Artist Display Name'], art['Object Date']].filter(Boolean).join('  ·  ') || c.subtitle;
    drawTrackedText(ctx, sub.toUpperCase(), w / 2, artH + h * 0.11, u * 0.004, 'center');

    ctx.fillStyle = hexToRgba(col.ink, 0.58);
    ctx.font = fontSpec(f.body, u * 0.02, 400);
    ctx.fillText(art.Medium || 'Metropolitan Museum of Art, New York', w / 2, artH + h * 0.16);
    ctx.restore();
    return;
  }

  // =========================================================================
  // 19. MOVIE BARCODE POSTER
  // =========================================================================
  if (s === 'movie-barcode') {
    const pad = w * 0.065;
    ctx.fillStyle = col.outerBg;
    ctx.fillRect(0, 0, w, h);

    const bx = pad;
    const by = pad;
    const bw = w - pad * 2;
    const bh = c.showCredits ? h * 0.72 : h - pad * 2;
    const stops = c.stripeColors.length ? c.stripeColors : ['#1C1A16', '#8C7B63', '#D6B984', '#2B363C'];
    const count = Math.max(24, Math.min(360, c.stripeCount || 140));
    const sw = bw / count;
    const rand = seededRand(c.shuffleSeed || 1);

    for (let i = 0; i < count; i++) {
      const pos = (i / (count - 1)) * (stops.length - 1);
      const baseIdx = Math.min(stops.length - 1, Math.round(pos + (rand() - 0.5) * 0.7));
      ctx.fillStyle = stops[Math.max(0, baseIdx)];
      const gap = c.stripeTexture === 'gapped' ? sw * 0.18 : 0;
      ctx.fillRect(bx + i * sw + gap / 2, by, sw - gap + 0.6, bh);
      if (c.stripeTexture === 'slit') {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)';
        ctx.fillRect(bx + i * sw, by, sw * 0.35, bh);
      }
    }

    if (c.showCredits) {
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.title, u * 0.064, 700);
      ctx.textBaseline = 'top';
      drawTrackedText(ctx, titleText, bx, by + bh + h * 0.035, u * 0.005, 'left');
      drawTrackedText(ctx, c.year || '', bx + bw, by + bh + h * 0.035, u * 0.005, 'right');

      const cw = bw / 4;
      const meta = [
        ['DIRECTED BY', c.director],
        ['WRITTEN BY', c.writers],
        ['STARRING', c.starring.replace(/\n/g, ' · ')],
        ['MUSIC BY', c.musicBy],
      ];
      meta.forEach(([k, v], i) => {
        ctx.fillStyle = hexToRgba(col.ink, 0.55);
        ctx.font = fontSpec(f.label, u * 0.015, 700);
        ctx.textAlign = 'left';
        ctx.fillText(k, bx + i * cw, by + bh + h * 0.11);
        ctx.fillStyle = col.ink;
        ctx.font = fontSpec(f.body, u * 0.016, 500);
        const lines = wrapLines(ctx, v || '', cw - u * 0.02, 2);
        lines.forEach((ln, li) => ctx.fillText(ln, bx + i * cw, by + bh + h * 0.135 + li * u * 0.022));
      });
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 20. MOVIE FRAME MOSAIC POSTER
  // =========================================================================
  if (s === 'movie-mosaic') {
    ctx.fillStyle = col.outerBg;
    ctx.fillRect(0, 0, w, h);

    const headerH = h * 0.21;
    ctx.fillStyle = col.paper || '#9BA4AA';
    ctx.fillRect(0, 0, w, headerH);

    const pad = w * 0.04;
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.09, 800);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(titleText, pad, headerH * 0.1);
    ctx.textAlign = 'right';
    ctx.font = fontSpec(f.label, u * 0.036, 700);
    ctx.fillText(c.year || '', w - pad, headerH * 0.16);

    const colsMeta = [
      ['DIRECTED BY:', c.director],
      ['STARRING:', c.starring],
      ['WRITTEN BY:', c.writers],
      ['DURATION:', c.duration],
    ];
    const mW = (w - pad * 2) / 4;
    colsMeta.forEach(([k, v], i) => {
      const mx = pad + i * mW;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(mx, headerH * 0.5, mW * 0.72, 1.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = fontSpec(f.label, u * 0.017, 700);
      ctx.textAlign = 'left';
      ctx.fillText(k, mx, headerH * 0.55);
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.body, u * 0.015, 500);
      const lns = (v || '').split('\n').slice(0, 5);
      lns.forEach((ln, li) => ctx.fillText(ln, mx, headerH * 0.66 + li * u * 0.02));
    });

    const gridCols = Math.max(4, Math.min(20, c.mosaicDensity || 12));
    const gridRows = Math.max(6, Math.round(gridCols * ((h - headerH) / w) * 1.45));
    const gap = Math.max(0, c.mosaicGap || 2);
    const cellW = (w - pad * 2 - gap * (gridCols - 1)) / gridCols;
    const cellH = (h - headerH - pad * 2 - gap * (gridRows - 1)) / gridRows;
    const stops = c.stripeColors.length ? c.stripeColors : ['#1C1A16', '#544736', '#7C9AB5', '#A67B48'];
    const rand = seededRand(c.shuffleSeed || 7);

    for (let r = 0; r < gridRows; r++) {
      for (let colIdx = 0; colIdx < gridCols; colIdx++) {
        const idx = r * gridCols + colIdx;
        const cx = pad + colIdx * (cellW + gap);
        const cy = headerH + pad + r * (cellH + gap);
        const frameImg = images[`mosaic-${idx % Math.max(1, c.mosaicFrames.length)}`];
        if (c.mosaicFrames.length && frameImg) {
          drawFittedImage(ctx, frameImg, cx, cy, cellW, cellH, 'cover');
        } else {
          const baseColor = stops[Math.floor((idx / (gridRows * gridCols)) * stops.length) % stops.length];
          ctx.fillStyle = baseColor;
          ctx.fillRect(cx, cy, cellW, cellH);
          ctx.fillStyle = `rgba(255,255,255,${rand() * 0.14})`;
          ctx.fillRect(cx, cy, cellW, cellH * (0.3 + rand() * 0.4));
        }
      }
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 21. TOP 100 MOVIES POSTER
  // =========================================================================
  if (s === 'top-100-movies') {
    const pad = w * 0.06;
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, u * 0.068, 800);
    ctx.textBaseline = 'top';
    drawTrackedText(ctx, titleText, w / 2, h * 0.045, u * 0.006, 'center');
    ctx.fillStyle = col.accent;
    ctx.font = fontSpec(f.label, u * 0.022, 700);
    drawTrackedText(ctx, (c.subtitle || '').toUpperCase(), w / 2, h * 0.115, u * 0.005, 'center');

    const movies = c.topMovies.slice(0, 20);
    const cols = 4;
    const rows = Math.ceil(movies.length / cols);
    const gap = w * 0.025;
    const cellW = (w - pad * 2 - gap * (cols - 1)) / cols;
    const cellH = (h * 0.78 - gap * (rows - 1)) / rows;

    movies.forEach((m, i) => {
      const ci = i % cols;
      const ri = Math.floor(i / cols);
      const mx = pad + ci * (cellW + gap);
      const my = h * 0.165 + ri * (cellH + gap);
      ctx.fillStyle = hexToRgba(col.ink, 0.09);
      roundRectPath(ctx, mx, my, cellW, cellH * 0.74, 4);
      ctx.fill();
      const poster = images[`movie-${i}`];
      if (poster) {
        ctx.save();
        roundRectPath(ctx, mx, my, cellW, cellH * 0.74, 4);
        ctx.clip();
        drawFittedImage(ctx, poster, mx, my, cellW, cellH * 0.74, 'cover');
        ctx.restore();
      } else {
        ctx.fillStyle = hexToRgba(col.ink, 0.35);
        ctx.font = fontSpec(f.title, cellW * 0.24, 700);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`#${i + 1}`, mx + cellW / 2, my + cellH * 0.37);
      }

      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.label, Math.max(8, cellW * 0.088), 700);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(m.title.slice(0, 18), mx + cellW / 2, my + cellH * 0.78);
      if (m.rating > 0) {
        ctx.fillStyle = col.accent;
        ctx.font = `${Math.max(8, cellW * 0.09)}px sans-serif`;
        ctx.fillText('★'.repeat(m.rating) + '☆'.repeat(5 - m.rating), mx + cellW / 2, my + cellH * 0.89);
      }
    });
    ctx.restore();
    return;
  }

  // =========================================================================
  // 22. CALENDARS (Minimalist & Aesthetic Photo Calendar 2027)
  // =========================================================================
  if (s === 'minimalist-calendar' || s === 'calendar-creator' || s === 'aesthetic-calendar') {
    ctx.fillStyle = col.paper;
    ctx.fillRect(0, 0, w, h);
    const months = monthNamesFor(c.calendarLang || 'en');
    const dayLabels = dayShortFor(c.calendarLang || 'en');
    const year = c.calendarYear || 2027;

    if (s === 'aesthetic-calendar' || c.calendarMode === 'monthly') {
      const photoH = s === 'aesthetic-calendar' ? h * 0.62 : h * 0.26;
      if (images['photo']) {
        drawFittedImage(ctx, images['photo'], 0, 0, w, photoH, 'cover');
      } else if (s === 'aesthetic-calendar') {
        const g = ctx.createLinearGradient(0, 0, w, photoH);
        g.addColorStop(0, '#3D4C5B');
        g.addColorStop(0.6, '#C8A582');
        g.addColorStop(1, '#262930');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, photoH);
      }

      const panelY = c.calendarGlass && s === 'aesthetic-calendar' ? h * 0.56 : photoH;
      ctx.fillStyle = c.calendarGlass && s === 'aesthetic-calendar' ? hexToRgba(col.paper, 0.9) : col.paper;
      roundRectPath(ctx, w * 0.05, panelY, w * 0.9, h - panelY - h * 0.04, u * 0.025);
      ctx.fill();

      const m = clamp(c.calendarMonth || 0, 0, 11);
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.month || f.title, u * 0.072, 700);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(months[m], w * 0.1, panelY + h * 0.03);
      if (c.showYearBadge) {
        ctx.fillStyle = col.accent;
        ctx.font = fontSpec(f.date, u * 0.036, 700);
        ctx.textAlign = 'right';
        ctx.fillText(String(year), w * 0.9, panelY + h * 0.05);
      }

      const gridX = w * 0.1;
      const gridY = panelY + h * 0.125;
      const gw = w * 0.8;
      const gh = h - gridY - h * 0.08;
      const colW = gw / 7;
      const rowH = gh / 7;

      ctx.font = fontSpec(f.label, u * 0.022, 700);
      ctx.textAlign = 'center';
      ctx.fillStyle = col.accent;
      dayLabels.forEach((d, idx) => ctx.fillText(d, gridX + idx * colW + colW / 2, gridY));

      const first = (new Date(year, m, 1).getDay() + 6) % 7;
      const daysInMonth = new Date(year, m + 1, 0).getDate();
      ctx.font = fontSpec(f.date, u * 0.028, 500);
      for (let d = 1; d <= daysInMonth; d++) {
        const idx = first + d - 1;
        const cx = gridX + (idx % 7) * colW + colW / 2;
        const cy = gridY + (Math.floor(idx / 7) + 1) * rowH;
        const special = c.specialDays.find((sd) => sd.month === m && sd.day === d);
        if (special) {
          ctx.fillStyle = special.color || col.accent;
          ctx.beginPath();
          ctx.arc(cx, cy + u * 0.014, u * 0.026, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
        } else {
          ctx.fillStyle = col.ink;
        }
        ctx.fillText(String(d), cx, cy);
      }
    } else {
      // Single-page 12-month minimalist calendar
      const pad = w * 0.07;
      ctx.fillStyle = col.ink;
      ctx.font = fontSpec(f.title, u * 0.095, 700);
      ctx.textBaseline = 'top';
      drawTrackedText(ctx, String(year), w / 2, h * 0.045, u * 0.018, 'center');
      ctx.fillStyle = col.accent;
      ctx.font = fontSpec(f.label, u * 0.022, 600);
      drawTrackedText(ctx, (c.subtitle || 'CALENDAR').toUpperCase(), w / 2, h * 0.135, u * 0.008, 'center');

      const cols = 3;
      const rows = 4;
      const gapX = w * 0.045;
      const gapY = h * 0.03;
      const mw = (w - pad * 2 - gapX * (cols - 1)) / cols;
      const mh = (h * 0.78 - gapY * (rows - 1)) / rows;

      for (let m = 0; m < 12; m++) {
        if (!c.visibleMonths.includes(m)) continue;
        const mx = pad + (m % cols) * (mw + gapX);
        const my = h * 0.18 + Math.floor(m / cols) * (mh + gapY);

        ctx.fillStyle = m === c.calendarMonth ? col.activeMonth : col.ink;
        ctx.font = fontSpec(f.month || f.title, mw * 0.105, 700);
        ctx.textAlign = 'left';
        ctx.fillText(months[m].toUpperCase(), mx, my);

        const cellW = mw / 7;
        const cellH = (mh * 0.8) / 7;
        ctx.font = fontSpec(f.date, Math.max(7, mw * 0.048), 500);
        ctx.textAlign = 'center';
        ctx.fillStyle = hexToRgba(col.ink, 0.5);
        dayLabels.forEach((d, idx) => ctx.fillText(d, mx + idx * cellW + cellW / 2, my + mh * 0.18));

        const first = (new Date(year, m, 1).getDay() + 6) % 7;
        const days = new Date(year, m + 1, 0).getDate();
        for (let d = 1; d <= days; d++) {
          const slot = first + d - 1;
          const dx = mx + (slot % 7) * cellW + cellW / 2;
          const dy = my + mh * 0.18 + (Math.floor(slot / 7) + 1) * cellH;
          const sp = c.specialDays.find((x) => x.month === m && x.day === d);
          if (sp) {
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(dx, dy + cellH * 0.25, cellW * 0.42, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
          } else {
            ctx.fillStyle = col.ink;
          }
          ctx.fillText(String(d), dx, dy);
        }
      }
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 23. ALL 5 TICKET GROUPS (Movie / Concert / Flight / Travel Tag / Special)
  // =========================================================================
  if (
    s === 'movie-ticket' ||
    s === 'concert-ticket' ||
    s === 'flight-ticket' ||
    s === 'travel-tag' ||
    s === 'special-ticket'
  ) {
    ctx.fillStyle = col.outerBg;
    ctx.fillRect(0, 0, w, h);

    const tw = Math.min(w * 0.88, h * 1.4);
    const th = Math.min(h * 0.46, tw * 0.48);
    const tx = (w - tw) / 2;
    const ty = (h - th) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = u * 0.05;
    ctx.shadowOffsetY = u * 0.02;
    ctx.fillStyle = col.paper;
    roundRectPath(ctx, tx, ty, tw, th, u * 0.02);
    ctx.fill();
    ctx.restore();

    // Ticket notches
    const notchR = th * 0.12;
    ctx.fillStyle = col.outerBg;
    for (const [nx, ny] of [
      [tx, ty + th / 2],
      [tx + tw, ty + th / 2],
      [tx + tw * 0.72, ty],
      [tx + tw * 0.72, ty + th],
    ]) {
      ctx.beginPath();
      ctx.arc(nx, ny, notchR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner archival frame
    ctx.strokeStyle = col.accent;
    ctx.lineWidth = Math.max(2, u * 0.005);
    ctx.strokeRect(tx + th * 0.08, ty + th * 0.08, tw - th * 0.16, th - th * 0.16);

    // Perforation line
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = hexToRgba(col.ink, 0.45);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx + tw * 0.72, ty + notchR);
    ctx.lineTo(tx + tw * 0.72, ty + th - notchR);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top ribbon banner
    ctx.fillStyle = col.accent;
    ctx.fillRect(tx + th * 0.12, ty + th * 0.14, tw * 0.66 - th * 0.12, th * 0.14);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(f.label, th * 0.072, 700);
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, (c.ticketTopWord || 'ADMIT ONE').toUpperCase(), tx + tw * 0.36, ty + th * 0.21, th * 0.015, 'center');

    // Main title
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec(f.title, th * 0.22, 800);
    ctx.textAlign = 'center';
    ctx.fillText(titleText.slice(0, 18), tx + tw * 0.37, ty + th * 0.48);

    ctx.fillStyle = hexToRgba(col.ink, 0.72);
    ctx.font = fontSpec(f.label, th * 0.068, 600);
    drawTrackedText(ctx, (c.subtitle || '').toUpperCase(), tx + tw * 0.37, ty + th * 0.66, th * 0.008, 'center');

    ctx.font = fontSpec('IBM Plex Mono', th * 0.056, 600);
    ctx.fillStyle = col.accent;
    ctx.fillText(`${c.ticketDayOfWeek} · ${c.ticketMonth} ${c.ticketDay}, ${c.year} · ${c.timeStr}`, tx + tw * 0.37, ty + th * 0.78);

    ctx.fillStyle = col.ink;
    ctx.font = fontSpec('IBM Plex Mono', th * 0.052, 500);
    ctx.fillText(c.ticketGate || '', tx + tw * 0.37, ty + th * 0.87);

    // Stub right side
    const sx = tx + tw * 0.86;
    ctx.fillStyle = col.accent;
    ctx.font = fontSpec(f.title, th * 0.1, 800);
    ctx.fillText(c.ticketStamp || 'ADMIT', sx, ty + th * 0.24);
    ctx.fillStyle = col.ink;
    ctx.font = fontSpec('IBM Plex Mono', th * 0.052, 600);
    ctx.fillText(c.ticketSerial || 'NO. 001', sx, ty + th * 0.36);

    if (s === 'travel-tag') {
      ctx.fillStyle = col.outerBg;
      ctx.beginPath();
      ctx.arc(tx + th * 0.18, ty + th * 0.5, th * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    drawBarcodeGraphic(ctx, c.ticketSerial || '048291', tx + tw * 0.75, ty + th * 0.48, tw * 0.21, th * 0.38, col.ink);
    ctx.restore();
    return;
  }

  // Fallback clean editorial poster
  ctx.fillStyle = col.ink;
  ctx.font = fontSpec(f.title, u * 0.08, 700);
  ctx.textBaseline = 'middle';
  drawTrackedText(ctx, titleText, w / 2, h * 0.46, u * 0.008, 'center');
  ctx.font = fontSpec(f.label, u * 0.028, 500);
  drawTrackedText(ctx, (c.subtitle || '').toUpperCase(), w / 2, h * 0.55, u * 0.005, 'center');
  ctx.restore();
}

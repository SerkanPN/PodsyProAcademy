/**
 * Shared print-grade poster export engine:
 * - True PNG pHYs DPI metadata (e.g. 300 DPI = 11811 ppm)
 * - True JPEG JFIF APP0 DPI metadata (72 DPI for Mockup Studio, 300 DPI for downloads)
 * - Streaming tiled PNG encoder using CompressionStream('deflate') to safely export
 *   40"+ posters at 300 DPI beyond Chromium's 16,384px single-canvas limit
 * - Global active-tool mockup exporter bridge for EtsyToolsStudioView
 */

import {
  POSTER_MOCKUP_DPI,
  POSTER_PRINT_DPI,
  POSTER_SHORTEST_EDGE_INCHES,
  type ResolvedPosterDimensions,
} from './poster-dimensions';

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i);
  }
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return chunk;
}

export function createPhysChunk(dpi: number = POSTER_PRINT_DPI): Uint8Array {
  const ppm = Math.round(dpi / 0.0254);
  const data = new Uint8Array(9);
  const view = new DataView(data.buffer);
  view.setUint32(0, ppm, false);
  view.setUint32(4, ppm, false);
  data[8] = 1; // meter
  return makePngChunk('pHYs', data);
}

/** Injects or replaces PNG pHYs chunk with exact DPI metadata. */
export function injectPngDpi(pngBytes: Uint8Array, dpi: number = POSTER_PRINT_DPI): Uint8Array {
  if (pngBytes.length < 33) return pngBytes;
  const phys = createPhysChunk(dpi);

  const parts: Uint8Array[] = [pngBytes.subarray(0, 33), phys];
  let offset = 33;
  const view = new DataView(pngBytes.buffer, pngBytes.byteOffset, pngBytes.byteLength);

  while (offset + 12 <= pngBytes.length) {
    const len = view.getUint32(offset, false);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    const total = 12 + len;
    if (offset + total > pngBytes.length) break;
    if (type !== 'pHYs') {
      parts.push(pngBytes.subarray(offset, offset + total));
    }
    offset += total;
  }

  const totalSize = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of parts) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

/**
 * Injects or updates the JFIF APP0 segment with exact DPI metadata
 * (`units = 1` dots per inch, `Xdensity = dpi`, `Ydensity = dpi`).
 */
export function injectJpegDpi(jpegBytes: Uint8Array, dpi: number = POSTER_PRINT_DPI): Uint8Array {
  if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return jpegBytes;
  }

  const clampedDpi = Math.max(1, Math.min(65535, Math.round(dpi)));

  // Check if APP0 JFIF marker immediately follows SOI (FF D8 FF E0)
  if (
    jpegBytes.length >= 20 &&
    jpegBytes[2] === 0xff &&
    jpegBytes[3] === 0xe0 &&
    jpegBytes[6] === 0x4a && // J
    jpegBytes[7] === 0x46 && // F
    jpegBytes[8] === 0x49 && // I
    jpegBytes[9] === 0x46 && // F
    jpegBytes[10] === 0x00
  ) {
    const out = new Uint8Array(jpegBytes);
    out[13] = 1; // units: 1 = dots per inch
    out[14] = (clampedDpi >> 8) & 0xff;
    out[15] = clampedDpi & 0xff;
    out[16] = (clampedDpi >> 8) & 0xff;
    out[17] = clampedDpi & 0xff;
    return out;
  }

  // Otherwise insert a minimal 18-byte JFIF APP0 segment right after SOI
  const app0 = new Uint8Array([
    0xff, 0xe0, // APP0 marker
    0x00, 0x10, // length = 16
    0x4a, 0x46, 0x49, 0x46, 0x00, // "JFIF\0"
    0x01, 0x01, // version 1.1
    0x01, // units: DPI
    (clampedDpi >> 8) & 0xff,
    clampedDpi & 0xff,
    (clampedDpi >> 8) & 0xff,
    clampedDpi & 0xff,
    0x00, 0x00, // no thumbnail
  ]);

  const out = new Uint8Array(jpegBytes.length + app0.length);
  out.set(jpegBytes.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(jpegBytes.subarray(2), 2 + app0.length);
  return out;
}

/**
 * Encodes an ultra-high-resolution RGBA image strip-by-strip using native
 * `CompressionStream('deflate')` and embeds true PNG `pHYs` DPI metadata.
 */
export async function encodeStripedPng(
  width: number,
  height: number,
  dpi: number,
  stripHeight: number,
  renderStripRgba: (yStart: number, rows: number) => Promise<Uint8Array>,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const ihdrData = new Uint8Array(13);
  const ihdrView = new DataView(ihdrData.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0; // deflate
  ihdrData[11] = 0; // adaptive filtering
  ihdrData[12] = 0; // no interlace

  const ihdr = makePngChunk('IHDR', ihdrData);
  const phys = createPhysChunk(dpi);

  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();

  const compressedChunks: Uint8Array[] = [];
  const readerDone = (async () => {
    const reader = cs.readable.getReader();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value && value.length > 0) {
        compressedChunks.push(value);
      }
    }
  })();

  const rowStride = width * 4;
  const scanlineStride = 1 + rowStride;

  for (let y = 0; y < height; y += stripHeight) {
    const rows = Math.min(stripHeight, height - y);
    const rgba = await renderStripRgba(y, rows);
    const scanlines = new Uint8Array(rows * scanlineStride);
    for (let r = 0; r < rows; r++) {
      const dstOffset = r * scanlineStride;
      scanlines[dstOffset] = 0; // filter None
      scanlines.set(rgba.subarray(r * rowStride, (r + 1) * rowStride), dstOffset + 1);
    }
    await writer.write(scanlines);
    if (onProgress) {
      onProgress(Math.min(95, Math.round(((y + rows) / height) * 90)));
    }
  }

  await writer.close();
  await readerDone;

  const idatChunks = compressedChunks.map((chunk) => makePngChunk('IDAT', chunk));
  const iend = makePngChunk('IEND', new Uint8Array(0));

  if (onProgress) onProgress(100);

  const blobParts: BlobPart[] = [
    PNG_SIGNATURE.buffer as ArrayBuffer,
    ihdr.buffer as ArrayBuffer,
    phys.buffer as ArrayBuffer,
    ...idatChunks.map((c) => c.buffer as ArrayBuffer),
    iend.buffer as ArrayBuffer,
  ];
  return new Blob(blobParts, { type: 'image/png' });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Converts a canvas (or ImageBitmap/HTMLImageElement) into a JPEG Blob at exact
 * target pixel dimensions with true JFIF APP0 DPI metadata.
 */
export async function renderSourceToJpegBlobDpi(
  source: CanvasImageSource,
  targetWidthPx: number,
  targetHeightPx: number,
  dpi: number,
  quality: number = 0.92,
  bgColor: string = '#ffffff'
): Promise<Blob> {
  // Keep browser canvas safe for JPEG single-canvas encode (<= 14000px edge, <= 160M px area)
  const MAX_EDGE = 14000;
  const MAX_AREA = 160_000_000;
  let w = Math.max(1, Math.round(targetWidthPx));
  let h = Math.max(1, Math.round(targetHeightPx));

  const edgeScale = Math.min(1, MAX_EDGE / Math.max(w, h));
  const areaScale = Math.min(1, Math.sqrt(MAX_AREA / (w * h)));
  const scale = Math.min(edgeScale, areaScale);
  if (scale < 1) {
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);

  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('JPEG encoding failed'))),
      'image/jpeg',
      quality
    );
  });

  // Release canvas memory promptly
  outCanvas.width = 0;
  outCanvas.height = 0;

  const bytes = new Uint8Array(await rawBlob.arrayBuffer());
  const tagged = injectJpegDpi(bytes, dpi);
  return new Blob([tagged.buffer as ArrayBuffer], { type: 'image/jpeg' });
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read blob as data URL'));
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Exports a CanvasImageSource (HTMLCanvasElement, offscreen canvas, etc.) to
 * **exact physical pixels @ 300 DPI** as PNG via striped encoding (handles 12,000 × 28,000+).
 */
export async function exportCanvasSourceAs300DpiPng(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  dims: ResolvedPosterDimensions,
  filename: string,
  onProgress?: (pct: number) => void
): Promise<void> {
  const totalW = dims.px300.w;
  const totalH = dims.px300.h;
  // Choose strip height so each strip canvas stays well under ~16M pixels
  const stripHeight = Math.max(64, Math.min(512, Math.floor(12_000_000 / Math.max(1, totalW))));
  const stripCanvas = document.createElement('canvas');
  stripCanvas.width = totalW;
  stripCanvas.height = stripHeight;
  const ctx = stripCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not initialize export strip canvas');

  try {
    const blob = await encodeStripedPng(
      totalW,
      totalH,
      POSTER_PRINT_DPI,
      stripHeight,
      async (yStart, rows) => {
        if (stripCanvas.height !== rows) stripCanvas.height = rows;
        ctx.clearRect(0, 0, totalW, rows);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const srcY = (yStart / totalH) * sourceHeight;
        const srcH = (rows / totalH) * sourceHeight;
        ctx.drawImage(source, 0, srcY, sourceWidth, srcH, 0, 0, totalW, rows);
        const imgData = ctx.getImageData(0, 0, totalW, rows);
        return new Uint8Array(imgData.data.buffer);
      },
      onProgress
    );
    triggerBlobDownload(blob, filename.endsWith('.png') ? filename : `${filename}.png`);
  } finally {
    stripCanvas.width = 0;
    stripCanvas.height = 0;
  }
}

/**
 * Exports a vector/procedural 2D draw callback at **exact 300 DPI physical dimensions**
 * in horizontal strips so Chromium's 16,384px single-canvas cap never truncates posters.
 */
export async function exportProceduralPosterAs300DpiPng(
  dims: ResolvedPosterDimensions,
  drawFullPoster: (ctx: CanvasRenderingContext2D, totalW: number, totalH: number) => void | Promise<void>,
  filename: string,
  onProgress?: (pct: number) => void
): Promise<void> {
  const totalW = dims.px300.w;
  const totalH = dims.px300.h;
  const stripHeight = Math.max(64, Math.min(512, Math.floor(12_000_000 / Math.max(1, totalW))));
  const stripCanvas = document.createElement('canvas');
  stripCanvas.width = totalW;
  stripCanvas.height = stripHeight;
  const ctx = stripCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not initialize export strip canvas');

  try {
    const blob = await encodeStripedPng(
      totalW,
      totalH,
      POSTER_PRINT_DPI,
      stripHeight,
      async (yStart, rows) => {
        if (stripCanvas.height !== rows) stripCanvas.height = rows;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, totalW, rows);
        ctx.translate(0, -yStart);
        await drawFullPoster(ctx, totalW, totalH);
        ctx.restore();
        const imgData = ctx.getImageData(0, 0, totalW, rows);
        return new Uint8Array(imgData.data.buffer);
      },
      onProgress
    );
    triggerBlobDownload(blob, filename.endsWith('.png') ? filename : `${filename}.png`);
  } finally {
    stripCanvas.width = 0;
    stripCanvas.height = 0;
  }
}

/**
 * Exports a poster as 300 DPI JPEG using a high-resolution source canvas.
 */
export async function exportCanvasSourceAs300DpiJpeg(
  source: CanvasImageSource,
  dims: ResolvedPosterDimensions,
  filename: string,
  quality: number = 0.94,
  bgColor: string = '#ffffff'
): Promise<void> {
  const blob = await renderSourceToJpegBlobDpi(
    source,
    dims.px300.w,
    dims.px300.h,
    POSTER_PRINT_DPI,
    quality,
    bgColor
  );
  triggerBlobDownload(blob, filename.endsWith('.jpg') || filename.endsWith('.jpeg') ? filename : `${filename}.jpg`);
}

/**
 * Produces a **JPEG @ 72 DPI** data URL for Mockup Studio transfer using the exact
 * physical dimensions (`widthIn * 72` × `heightIn * 72`).
 */
export async function exportCanvasSourceAsMockupJpeg72(
  source: CanvasImageSource,
  dims: ResolvedPosterDimensions,
  quality: number = 0.92,
  bgColor: string = '#ffffff'
): Promise<string> {
  const blob = await renderSourceToJpegBlobDpi(
    source,
    dims.px72.w,
    dims.px72.h,
    POSTER_MOCKUP_DPI,
    quality,
    bgColor
  );
  return await blobToDataUrl(blob);
}

/**
 * Captures an existing DOM node (e.g. calendar or editorial poster sheet) as a Canvas
 * using `window.html2canvas` if already loaded via CDN, otherwise throws a clear error.
 */
export async function ensureHtml2Canvas(): Promise<
  (el: HTMLElement, opts?: Record<string, unknown>) => Promise<HTMLCanvasElement>
> {
  const w = window as unknown as {
    html2canvas?: (el: HTMLElement, opts?: Record<string, unknown>) => Promise<HTMLCanvasElement>;
  };
  if (typeof w.html2canvas === 'function') return w.html2canvas;

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[data-html2canvas="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('html2canvas load failed')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    script.async = true;
    script.dataset.html2canvas = '1';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load html2canvas'));
    document.head.appendChild(script);
  });

  if (typeof w.html2canvas !== 'function') {
    throw new Error('html2canvas unavailable after load');
  }
  return w.html2canvas;
}

export async function captureDomElementToCanvas(
  el: HTMLElement,
  targetPixelWidth: number
): Promise<HTMLCanvasElement> {
  const html2canvas = await ensureHtml2Canvas();
  const rect = el.getBoundingClientRect();
  const baseW = Math.max(1, el.offsetWidth || rect.width);
  // Keep html2canvas internal surface <= 4800px wide for reliable browser memory;
  // callers upscale/stream cleanly to exact 300 DPI or 72 DPI output afterwards.
  const maxCaptureW = Math.min(4800, Math.max(1200, targetPixelWidth));
  const scale = Math.max(1, Math.min(4, maxCaptureW / baseW));
  return await html2canvas(el, {
    useCORS: true,
    allowTaint: false,
    backgroundColor: null,
    scale,
    logging: false,
  });
}

// ---------------------------------------------------------------------------
// Global Mockup Studio Exporter Bridge (72 DPI JPEG transfer)
// ---------------------------------------------------------------------------

export type PosterMockupExporter = () => Promise<string | null> | string | null;

declare global {
  interface Window {
    __PODSYPRO_MOCKUP_EXPORTER__?: PosterMockupExporter;
  }
}

/**
 * Registers the active poster studio tool's custom 72 DPI JPEG exporter so
 * EtsyToolsStudioView always sends a true 72 DPI JPEG at physical `widthIn × heightIn`.
 */
export function registerPosterMockupExporter(exporter: PosterMockupExporter): () => void {
  if (typeof window === 'undefined') return () => {};
  window.__PODSYPRO_MOCKUP_EXPORTER__ = exporter;
  return () => {
    if (window.__PODSYPRO_MOCKUP_EXPORTER__ === exporter) {
      delete window.__PODSYPRO_MOCKUP_EXPORTER__;
    }
  };
}

/**
 * Captures the active poster tool's output as a **72 DPI JPEG data URL**:
 * 1) Calls the tool's registered exporter (if present).
 * 2) Falls back to finding the largest `<canvas>` inside `rootEl`, reading optional
 *    `data-poster-width-in` / `data-poster-height-in` attributes (defaulting to a 40"
 *    shortest side matching its aspect ratio), and encoding JPEG @ 72 DPI with JFIF APP0.
 */
export async function captureBestMockupJpeg72Dpi(rootEl: HTMLElement | null): Promise<string | null> {
  if (typeof window !== 'undefined' && typeof window.__PODSYPRO_MOCKUP_EXPORTER__ === 'function') {
    try {
      const exported = await window.__PODSYPRO_MOCKUP_EXPORTER__();
      if (exported && exported.startsWith('data:image/jpeg')) {
        return exported;
      }
      if (exported && exported.startsWith('data:image/')) {
        // Re-encode any non-JPEG exporter result to 72 DPI JPEG
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = () => reject(new Error('Image decode failed'));
          i.src = exported;
        });
        const shortSide = Math.min(img.naturalWidth, img.naturalHeight) || 1;
        const targetShortPx = POSTER_SHORTEST_EDGE_INCHES * POSTER_MOCKUP_DPI;
        const w = Math.round((img.naturalWidth / shortSide) * targetShortPx);
        const h = Math.round((img.naturalHeight / shortSide) * targetShortPx);
        const blob = await renderSourceToJpegBlobDpi(img, w, h, POSTER_MOCKUP_DPI, 0.92, '#ffffff');
        return await blobToDataUrl(blob);
      }
    } catch {
      // Fall through to DOM/canvas capture
    }
  }

  if (!rootEl) return null;

  // Prefer an explicit [data-poster-export-root] element if present
  const canvases = Array.from(rootEl.querySelectorAll('canvas'));
  let bestCanvas: HTMLCanvasElement | null = null;
  let bestArea = 0;

  for (const canvas of canvases) {
    const area = canvas.width * canvas.height;
    if (area > bestArea && canvas.width > 0 && canvas.height > 0) {
      bestArea = area;
      bestCanvas = canvas;
    }
  }

  if (bestCanvas) {
    const wAttr = Number(bestCanvas.getAttribute('data-poster-width-in'));
    const hAttr = Number(bestCanvas.getAttribute('data-poster-height-in'));

    let targetW: number;
    let targetH: number;
    if (Number.isFinite(wAttr) && wAttr > 0 && Number.isFinite(hAttr) && hAttr > 0) {
      targetW = Math.round(wAttr * POSTER_MOCKUP_DPI);
      targetH = Math.round(hAttr * POSTER_MOCKUP_DPI);
    } else {
      const shortPx = Math.min(bestCanvas.width, bestCanvas.height);
      const targetShort = POSTER_SHORTEST_EDGE_INCHES * POSTER_MOCKUP_DPI;
      targetW = Math.round((bestCanvas.width / shortPx) * targetShort);
      targetH = Math.round((bestCanvas.height / shortPx) * targetShort);
    }

    const blob = await renderSourceToJpegBlobDpi(
      bestCanvas,
      targetW,
      targetH,
      POSTER_MOCKUP_DPI,
      0.92,
      '#ffffff'
    );
    return await blobToDataUrl(blob);
  }

  // Last resort: capture an explicit [data-poster-export-root] DOM sheet via html2canvas
  const domSheet = rootEl.querySelector<HTMLElement>('[data-poster-export-root="1"]');
  if (domSheet) {
    const wAttr = Number(domSheet.getAttribute('data-poster-width-in'));
    const hAttr = Number(domSheet.getAttribute('data-poster-height-in'));
    const rect = domSheet.getBoundingClientRect();
    const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 2 / 3;
    const targetW =
      Number.isFinite(wAttr) && wAttr > 0
        ? Math.round(wAttr * POSTER_MOCKUP_DPI)
        : Math.round(
            (aspect >= 1 ? POSTER_SHORTEST_EDGE_INCHES * aspect : POSTER_SHORTEST_EDGE_INCHES) *
              POSTER_MOCKUP_DPI
          );
    const targetH =
      Number.isFinite(hAttr) && hAttr > 0
        ? Math.round(hAttr * POSTER_MOCKUP_DPI)
        : Math.round(
            (aspect >= 1 ? POSTER_SHORTEST_EDGE_INCHES : POSTER_SHORTEST_EDGE_INCHES / aspect) *
              POSTER_MOCKUP_DPI
          );
    const cap = await captureDomElementToCanvas(domSheet, Math.max(targetW, targetH));
    const blob = await renderSourceToJpegBlobDpi(
      cap,
      targetW,
      targetH,
      POSTER_MOCKUP_DPI,
      0.92,
      '#ffffff'
    );
    return await blobToDataUrl(blob);
  }

  return null;
}

// ---------------------------------------------------------------------------
// Fabric Canvas Helper (for MusicPosterShop & PosterWallArt studios)
// ---------------------------------------------------------------------------

interface FabricLikeCanvas {
  getWidth(): number;
  getHeight(): number;
  getZoom(): number;
  setZoom(value: number): void;
  setDimensions(dims: { width: number; height: number }): void;
  renderAll(): void;
  discardActiveObject(): void;
  toCanvasElement(multiplier?: number, options?: Record<string, unknown>): HTMLCanvasElement;
}

/**
 * Renders a Fabric canvas to a clean unzoomed offscreen HTMLCanvasElement at a safe
 * high-resolution multiplier (capped at 4000px longest side to stay within browser memory)
 * and restores the user's viewport zoom cleanly.
 */
export function snapshotFabricCanvas(
  canvas: FabricLikeCanvas,
  logicalWidth: number,
  logicalHeight: number,
  maxLongPx: number = 4200
): HTMLCanvasElement {
  const prevZoom = canvas.getZoom();
  const prevW = canvas.getWidth();
  const prevH = canvas.getHeight();
  try {
    canvas.discardActiveObject();
    canvas.setZoom(1);
    canvas.setDimensions({ width: logicalWidth, height: logicalHeight });
    canvas.renderAll();
    const longSide = Math.max(logicalWidth, logicalHeight) || 1;
    const multiplier = Math.max(1, Math.min(8, maxLongPx / longSide));
    return canvas.toCanvasElement(multiplier);
  } finally {
    canvas.setZoom(prevZoom);
    canvas.setDimensions({ width: prevW, height: prevH });
    canvas.renderAll();
  }
}

export async function exportFabricAsMockupJpeg72(
  canvas: FabricLikeCanvas,
  logicalWidth: number,
  logicalHeight: number,
  dims: ResolvedPosterDimensions,
  bgColor: string = '#ffffff'
): Promise<string> {
  const snap = snapshotFabricCanvas(canvas, logicalWidth, logicalHeight, Math.max(dims.px72.w, dims.px72.h, 2400));
  const dataUrl = await exportCanvasSourceAsMockupJpeg72(snap, dims, 0.92, bgColor);
  snap.width = 0;
  snap.height = 0;
  return dataUrl;
}

export async function exportFabricAs300DpiPng(
  canvas: FabricLikeCanvas,
  logicalWidth: number,
  logicalHeight: number,
  dims: ResolvedPosterDimensions,
  filename: string,
  onProgress?: (pct: number) => void
): Promise<void> {
  const snap = snapshotFabricCanvas(canvas, logicalWidth, logicalHeight, 4800);
  try {
    await exportCanvasSourceAs300DpiPng(snap, snap.width, snap.height, dims, filename, onProgress);
  } finally {
    snap.width = 0;
    snap.height = 0;
  }
}

export async function exportFabricAs300DpiJpeg(
  canvas: FabricLikeCanvas,
  logicalWidth: number,
  logicalHeight: number,
  dims: ResolvedPosterDimensions,
  filename: string,
  bgColor: string = '#ffffff'
): Promise<void> {
  const snap = snapshotFabricCanvas(canvas, logicalWidth, logicalHeight, 4800);
  try {
    await exportCanvasSourceAs300DpiJpeg(snap, dims, filename, 0.94, bgColor);
  } finally {
    snap.width = 0;
    snap.height = 0;
  }
}

// ---------------------------------------------------------------------------
// Universal Extra Exports: Print PDF 1.4, SVG Wrapper, Clipboard, Print
// ---------------------------------------------------------------------------

/** Builds a clean single-page PDF 1.4 binary wrapping JPEG bytes at exact physical inches. */
export function buildSinglePagePdfBlobFromJpeg(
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

function getExportDimensionsCapped(dims: ResolvedPosterDimensions, maxEdge: number = 4800) {
  const w = Math.max(1, Math.round(dims.px300.w));
  const h = Math.max(1, Math.round(dims.px300.h));
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  return {
    w: Math.max(1, Math.round(w * scale)),
    h: Math.max(1, Math.round(h * scale)),
  };
}

/** Exports any CanvasImageSource as a true-dimension single-page Print PDF. */
export async function exportPosterSourceAsPdf(
  source: CanvasImageSource,
  dims: ResolvedPosterDimensions,
  filename: string,
  bgColor: string = '#ffffff'
): Promise<void> {
  const capped = getExportDimensionsCapped(dims, 5400);
  const jpegBlob = await renderSourceToJpegBlobDpi(
    source,
    capped.w,
    capped.h,
    POSTER_PRINT_DPI,
    0.94,
    bgColor
  );
  const bytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pdfBlob = buildSinglePagePdfBlobFromJpeg(
    bytes,
    capped.w,
    capped.h,
    dims.widthIn,
    dims.heightIn
  );
  const outName = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
  triggerBlobDownload(pdfBlob, outName);
}

/** Exports any CanvasImageSource as a print-sized SVG document embedding a high-res PNG. */
export async function exportPosterSourceAsSvg(
  source: CanvasImageSource,
  dims: ResolvedPosterDimensions,
  filename: string,
  bgColor?: string
): Promise<void> {
  const capped = getExportDimensionsCapped(dims, 3600);
  const off = document.createElement('canvas');
  off.width = capped.w;
  off.height = capped.h;
  const ctx = off.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, capped.w, capped.h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, capped.w, capped.h);
  const pngDataUrl = off.toDataURL('image/png');
  off.width = 0;
  off.height = 0;

  const svg = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${dims.widthIn}in" height="${dims.heightIn}in" viewBox="0 0 ${capped.w} ${capped.h}">`,
    `  <image width="${capped.w}" height="${capped.h}" href="${pngDataUrl}" xlink:href="${pngDataUrl}" preserveAspectRatio="xMidYMid slice" />`,
    `</svg>`,
  ].join('\n');

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const outName = filename.toLowerCase().endsWith('.svg') ? filename : `${filename}.svg`;
  triggerBlobDownload(blob, outName);
}

/** Copies any CanvasImageSource to the user's clipboard as a high-res PNG image. */
export async function copyPosterSourceToClipboard(
  source: CanvasImageSource,
  dims: ResolvedPosterDimensions,
  bgColor: string = '#ffffff'
): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }

  const capped = getExportDimensionsCapped(dims, 2400);
  const off = document.createElement('canvas');
  off.width = capped.w;
  off.height = capped.h;
  const ctx = off.getContext('2d');
  if (!ctx) return false;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, capped.w, capped.h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, capped.w, capped.h);

  const blob = await new Promise<Blob | null>((resolve) =>
    off.toBlob((b) => resolve(b), 'image/png')
  );
  off.width = 0;
  off.height = 0;
  if (!blob) return false;

  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  return true;
}

/**
 * Captures the largest live `<canvas>` (or `[data-poster-export-root="1"]` DOM sheet)
 * inside `rootEl` for PDF / SVG / Clipboard / Print actions across every poster tool.
 */
async function captureActivePosterSource(
  rootEl: HTMLElement | null,
  dims: ResolvedPosterDimensions
): Promise<{ source: CanvasImageSource; cleanup: () => void } | null> {
  const scope = rootEl || (typeof document !== 'undefined' ? document.body : null);
  if (!scope) return null;

  // Prefer the explicit poster sheet when present and contains no large live canvas
  const canvases = Array.from(scope.querySelectorAll('canvas'));
  let bestCanvas: HTMLCanvasElement | null = null;
  let bestArea = 0;
  for (const canvas of canvases) {
    // Ignore tiny icon/hidden canvases
    const rect = canvas.getBoundingClientRect();
    const visibleFactor = rect.width > 80 && rect.height > 80 ? 1 : 0;
    const area = canvas.width * canvas.height * (visibleFactor ? 10 : 1);
    if (area > bestArea && canvas.width >= 100 && canvas.height >= 100) {
      bestArea = area;
      bestCanvas = canvas;
    }
  }

  const domSheet = scope.querySelector<HTMLElement>('[data-poster-export-root="1"]');
  if (domSheet && (!bestCanvas || domSheet.contains(bestCanvas) || bestCanvas.width < 200)) {
    try {
      const cap = await captureDomElementToCanvas(domSheet, Math.max(dims.px72.w, 3200));
      return {
        source: cap,
        cleanup: () => {
          cap.width = 0;
          cap.height = 0;
        },
      };
    } catch {
      // Fall through to canvas or exporter bridge
    }
  }

  if (bestCanvas) {
    return { source: bestCanvas, cleanup: () => {} };
  }

  const dataUrl = await captureBestMockupJpeg72Dpi(scope);
  if (dataUrl) {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Image decode failed'));
      i.src = dataUrl;
    });
    return { source: img, cleanup: () => {} };
  }

  return null;
}

export async function exportBestActivePoster(
  rootEl: HTMLElement | null,
  format: 'pdf' | 'svg' | 'clipboard' | 'print',
  dims: ResolvedPosterDimensions,
  filenameBase: string = 'poster',
  bgColor: string = '#ffffff'
): Promise<boolean> {
  if (format === 'print') {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
      return true;
    }
    return false;
  }

  const captured = await captureActivePosterSource(rootEl, dims);
  if (!captured) return false;

  const slug =
    filenameBase
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'poster';
  const datedName = `${slug}-${dims.widthIn}x${dims.heightIn}in`;

  try {
    if (format === 'pdf') {
      await exportPosterSourceAsPdf(captured.source, dims, `${datedName}-print.pdf`, bgColor);
      return true;
    }
    if (format === 'svg') {
      await exportPosterSourceAsSvg(captured.source, dims, `${datedName}.svg`, bgColor);
      return true;
    }
    if (format === 'clipboard') {
      return await copyPosterSourceToClipboard(captured.source, dims, bgColor);
    }
    return false;
  } finally {
    captured.cleanup();
  }
}

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pipette, X } from 'lucide-react';

interface EyedropperContextValue {
  isPicking: boolean;
  openEyedropper: (onPicked: (hex: string) => void) => void;
}

const EyedropperContext = createContext<EyedropperContextValue>({
  isPicking: false,
  openEyedropper: () => {},
});

export const useEyedropper = () => useContext(EyedropperContext);

interface CachedImageCanvas {
  src: string;
  filter: string;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tainted: boolean;
}

const imageCanvasCache = new WeakMap<HTMLImageElement, CachedImageCanvas>();

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function parseRgba(cssColor: string): [number, number, number, number] | null {
  if (!cssColor || cssColor === 'transparent') return null;
  const m = cssColor.match(
    /rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*([\d.]+))?\s*\)/i
  );
  if (!m) return null;
  const r = parseFloat(m[1]);
  const g = parseFloat(m[2]);
  const b = parseFloat(m[3]);
  const a = m[4] !== undefined ? parseFloat(m[4]) : 1;
  if (a <= 0.01) return null;
  return [r, g, b, Math.max(0, Math.min(1, a))];
}

function blendRgbaOver(
  base: [number, number, number],
  fg: [number, number, number, number]
): [number, number, number] {
  const a = fg[3];
  return [
    base[0] * (1 - a) + fg[0] * a,
    base[1] * (1 - a) + fg[1] * a,
    base[2] * (1 - a) + fg[2] * a,
  ];
}

function getOrBuildImageCanvas(img: HTMLImageElement, filterStr: string): CachedImageCanvas | null {
  if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return null;

  const existing = imageCanvasCache.get(img);
  if (existing && existing.src === img.currentSrc && existing.filter === filterStr) {
    return existing;
  }

  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  if (filterStr && filterStr !== 'none') {
    ctx.filter = filterStr;
  }

  let tainted = false;
  try {
    ctx.drawImage(img, 0, 0, w, h);
    ctx.getImageData(0, 0, 1, 1);
  } catch {
    tainted = true;
  }

  const entry: CachedImageCanvas = {
    src: img.currentSrc,
    filter: filterStr,
    canvas,
    ctx,
    tainted,
  };
  imageCanvasCache.set(img, entry);
  return entry;
}

function mapClientToImageCanvas(
  img: HTMLImageElement,
  cached: CachedImageCanvas,
  clientX: number,
  clientY: number,
  objectFit: string
): { px: number; py: number } | null {
  const rect = img.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const natRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = rect.width / rect.height;

  let drawW = rect.width;
  let drawH = rect.height;
  let offsetX = 0;
  let offsetY = 0;

  if (objectFit === 'contain') {
    if (natRatio > boxRatio) {
      drawW = rect.width;
      drawH = rect.width / natRatio;
      offsetY = (rect.height - drawH) / 2;
    } else {
      drawH = rect.height;
      drawW = rect.height * natRatio;
      offsetX = (rect.width - drawW) / 2;
    }
  } else if (objectFit === 'cover') {
    if (natRatio > boxRatio) {
      drawH = rect.height;
      drawW = rect.height * natRatio;
      offsetX = (rect.width - drawW) / 2;
    } else {
      drawW = rect.width;
      drawH = rect.width / natRatio;
      offsetY = (rect.height - drawH) / 2;
    }
  }

  const relX = (clientX - rect.left - offsetX) / Math.max(1, drawW);
  const relY = (clientY - rect.top - offsetY) / Math.max(1, drawH);

  if (relX < 0 || relX > 1 || relY < 0 || relY > 1) {
    return null;
  }

  const px = Math.max(
    0,
    Math.min(cached.canvas.width - 1, Math.floor(relX * cached.canvas.width))
  );
  const py = Math.max(
    0,
    Math.min(cached.canvas.height - 1, Math.floor(relY * cached.canvas.height))
  );
  return { px, py };
}

function sampleLinearGradient(
  bgImage: string,
  rect: DOMRect,
  clientX: number,
  clientY: number
): [number, number, number, number] | null {
  if (!bgImage || !bgImage.includes('linear-gradient')) return null;
  try {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const angleMatch = bgImage.match(/linear-gradient\(\s*([\d.-]+)deg/i);
    const angleDeg = angleMatch ? parseFloat(angleMatch[1]) : 180;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const cx = 32;
    const cy = 32;
    const r = 32;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * r,
      cy - Math.sin(rad) * r,
      cx + Math.cos(rad) * r,
      cy + Math.sin(rad) * r
    );

    const inner = bgImage.slice(bgImage.indexOf('(') + 1, bgImage.lastIndexOf(')'));
    const parts = inner.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/gi);
    if (!parts || parts.length < 2) return null;
    parts.forEach((col, i) => {
      grad.addColorStop(i / (parts.length - 1), col);
    });
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const sx = Math.max(0, Math.min(63, Math.floor(((clientX - rect.left) / Math.max(1, rect.width)) * 64)));
    const sy = Math.max(0, Math.min(63, Math.floor(((clientY - rect.top) / Math.max(1, rect.height)) * 64)));
    const d = ctx.getImageData(sx, sy, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  } catch {
    return null;
  }
}

export const EyedropperProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPicking, setIsPicking] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    hex: string;
    patch: string[];
  } | null>(null);

  const callbackRef = useRef<((hex: string) => void) | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const stopPicking = useCallback(() => {
    setIsPicking(false);
    setHoverInfo(null);
    callbackRef.current = null;
  }, []);

  const sampleColorAtClientPoint = useCallback((clientX: number, clientY: number) => {
    const overlay = overlayRef.current;
    if (overlay) overlay.style.pointerEvents = 'none';
    const stack = document.elementsFromPoint(clientX, clientY);
    if (overlay) overlay.style.pointerEvents = 'auto';

    // Walk bottom -> top (skipping <html> and non-elements) to alpha-composite visible layers
    let composited: [number, number, number] = [24, 24, 27];
    let lastPatch: [number, number, number][] | null = null;
    const overlaysAfterPatch: [number, number, number, number][] = [];

    for (let i = stack.length - 1; i >= 0; i--) {
      const node = stack[i];
      if (!(node instanceof HTMLElement || node instanceof HTMLImageElement)) continue;
      if (node.tagName === 'HTML' || node.id === 'eyedropper-overlay') continue;

      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const nodeOpacity = Math.max(0, Math.min(1, parseFloat(style.opacity || '1')));
      if (nodeOpacity <= 0.01) continue;

      const bgRgba = parseRgba(style.backgroundColor);
      if (bgRgba) {
        const effective: [number, number, number, number] = [
          bgRgba[0],
          bgRgba[1],
          bgRgba[2],
          bgRgba[3] * nodeOpacity,
        ];
        composited = blendRgbaOver(composited, effective);
        if (lastPatch) overlaysAfterPatch.push(effective);
      }

      if (style.backgroundImage && style.backgroundImage.includes('linear-gradient')) {
        const gradRgba = sampleLinearGradient(
          style.backgroundImage,
          node.getBoundingClientRect(),
          clientX,
          clientY
        );
        if (gradRgba && gradRgba[3] > 0.01) {
          const effective: [number, number, number, number] = [
            gradRgba[0],
            gradRgba[1],
            gradRgba[2],
            gradRgba[3] * nodeOpacity,
          ];
          composited = blendRgbaOver(composited, effective);
          if (lastPatch) overlaysAfterPatch.push(effective);
        }
      }

      if (node instanceof HTMLImageElement) {
        const cached = getOrBuildImageCanvas(node, style.filter);
        if (cached && !cached.tainted) {
          const coords = mapClientToImageCanvas(
            node,
            cached,
            clientX,
            clientY,
            style.objectFit || 'fill'
          );
          if (coords) {
            try {
              const p = cached.ctx.getImageData(coords.px, coords.py, 1, 1).data;
              const imgAlpha = (p[3] / 255) * nodeOpacity;
              composited = blendRgbaOver(composited, [p[0], p[1], p[2], imgAlpha]);

              const gridSize = 5;
              const half = 2;
              const gx = Math.max(0, Math.min(cached.canvas.width - gridSize, coords.px - half));
              const gy = Math.max(0, Math.min(cached.canvas.height - gridSize, coords.py - half));
              const patchData = cached.ctx.getImageData(gx, gy, gridSize, gridSize).data;
              const rawPatch: [number, number, number][] = [];
              for (let k = 0; k < gridSize * gridSize; k++) {
                const o = k * 4;
                const a = (patchData[o + 3] / 255) * nodeOpacity;
                rawPatch.push(blendRgbaOver(composited, [patchData[o], patchData[o + 1], patchData[o + 2], a]));
              }
              lastPatch = rawPatch;
              overlaysAfterPatch.length = 0;
            } catch {
              // Tainted CORS fallback
            }
          }
        }
      }
    }

    const hex = rgbToHex(composited[0], composited[1], composited[2]);
    let patch: string[];
    if (lastPatch) {
      patch = lastPatch.map((rgb) => {
        let cur = rgb;
        for (const ov of overlaysAfterPatch) {
          cur = blendRgbaOver(cur, ov);
        }
        return rgbToHex(cur[0], cur[1], cur[2]);
      });
    } else {
      patch = Array(25).fill(hex);
    }

    return { hex, patch };
  }, []);

  // Synchronous instant activation (0ms wait!)
  const openEyedropper = useCallback((onPicked: (hex: string) => void) => {
    callbackRef.current = onPicked;
    setHoverInfo(null);
    setIsPicking(true);
  }, []);

  useEffect(() => {
    if (!isPicking) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopPicking();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPicking, stopPicking]);

  return (
    <EyedropperContext.Provider value={{ isPicking, openEyedropper }}>
      {children}

      {isPicking && (
        <div
          ref={overlayRef}
          onPointerMove={(e) => {
            const sample = sampleColorAtClientPoint(e.clientX, e.clientY);
            setHoverInfo({
              x: e.clientX,
              y: e.clientY,
              hex: sample.hex,
              patch: sample.patch,
            });
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.button === 2) {
              stopPicking();
              return;
            }
            const sample = sampleColorAtClientPoint(e.clientX, e.clientY);
            if (callbackRef.current) {
              callbackRef.current(sample.hex);
            }
            stopPicking();
          }}
          className="fixed inset-0 z-[9999] cursor-crosshair select-none"
        >
          {/* Floating Top Helper Banner */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed top-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-neutral-950/95 border border-amber-500/60 text-neutral-100 px-4 py-2 rounded-full shadow-2xl text-xs font-medium"
          >
            <Pipette className="w-4 h-4 text-amber-400" />
            <span>Click anywhere on the canvas or workspace to sample a color</span>
            <button
              type="button"
              onClick={stopPicking}
              className="px-2 py-0.5 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Esc
            </button>
          </div>

          {/* Magnifier Loupe Following Cursor */}
          {hoverInfo && (
            <div
              style={{
                left: Math.min(window.innerWidth - 110, hoverInfo.x + 18),
                top: Math.min(window.innerHeight - 120, hoverInfo.y + 18),
              }}
              className="fixed pointer-events-none bg-neutral-950/95 border border-neutral-700 rounded-2xl p-2 shadow-2xl flex flex-col items-center gap-1.5"
            >
              <div className="grid grid-cols-5 w-16 h-16 rounded-lg overflow-hidden border border-neutral-600">
                {hoverInfo.patch.map((c, idx) => (
                  <div
                    key={idx}
                    style={{ backgroundColor: c }}
                    className={idx === 12 ? 'ring-2 ring-inset ring-white shadow-sm' : ''}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-100">
                <span
                  className="w-3 h-3 rounded-full border border-white/40"
                  style={{ backgroundColor: hoverInfo.hex }}
                />
                <span>{hoverInfo.hex}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </EyedropperContext.Provider>
  );
};

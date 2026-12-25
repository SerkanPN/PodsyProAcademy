import type { SavedStudioEntry, StudioDocument, StudioTextCase } from './studio-types';

const GALLERY_KEY = 'podsypro_studio_gallery_v1';
const DRAFT_PREFIX = 'podsypro_studio_draft_v1_';

export function uid(prefix = 'layer'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
}

export function applyTextCase(text: string, mode: StudioTextCase = 'none'): string {
  if (!text) return '';
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'lower') return text.toLowerCase();
  if (mode === 'title') {
    return text.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  }
  return text;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function hexToRgba(hex: string, alpha = 1): string {
  const clean = (hex || '#000000').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const h = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

export function extractDominantColorsFromImage(img: HTMLImageElement, count = 6): string[] {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, 48, 48);
  const data = ctx.getImageData(0, 0, 48, 48).data;
  const buckets = new Map<string, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = Math.round(data[i] / 32) * 32;
    const g = Math.round(data[i + 1] / 32) * 32;
    const b = Math.round(data[i + 2] / 32) * 32;
    const key = `${r},${g},${b}`;
    const prev = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    prev.r += data[i];
    prev.g += data[i + 1];
    prev.b += data[i + 2];
    prev.n += 1;
    buckets.set(key, prev);
  }
  return Array.from(buckets.values())
    .sort((a, b) => b.n - a.n)
    .slice(0, count)
    .map((b) => rgbToHex(b.r / b.n, b.g / b.n, b.b / b.n));
}

export async function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function loadDraftForTool(toolSlug: string): StudioDocument | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_PREFIX}${toolSlug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudioDocument;
    return parsed && parsed.toolSlug === toolSlug ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraftForTool(doc: StudioDocument): void {
  try {
    // Strip ultra-large embedded video frame arrays if quota is tight
    const safeDoc: StudioDocument = {
      ...doc,
      content: {
        ...doc.content,
        mosaicFrames: doc.content.mosaicFrames.length > 36 ? doc.content.mosaicFrames.slice(0, 36) : doc.content.mosaicFrames,
      },
    };
    localStorage.setItem(`${DRAFT_PREFIX}${doc.toolSlug}`, JSON.stringify(safeDoc));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearDraftForTool(toolSlug: string): void {
  try {
    localStorage.removeItem(`${DRAFT_PREFIX}${toolSlug}`);
  } catch {
    // Ignore
  }
}

export function loadSavedGallery(): SavedStudioEntry[] {
  try {
    const raw = localStorage.getItem(GALLERY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveToGallery(entry: SavedStudioEntry): SavedStudioEntry[] {
  const existing = loadSavedGallery().filter((e) => e.id !== entry.id);
  const next = [entry, ...existing].slice(0, 24);
  try {
    localStorage.setItem(GALLERY_KEY, JSON.stringify(next));
  } catch {
    // Fallback without thumbnail if quota full
    const trimmed = next.map((e, idx) => (idx > 5 ? { ...e, thumbnail: '' } : e));
    try {
      localStorage.setItem(GALLERY_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function deleteFromGallery(id: string): SavedStudioEntry[] {
  const next = loadSavedGallery().filter((e) => e.id !== id);
  try {
    localStorage.setItem(GALLERY_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Extracts real normalized audio amplitude bars from an uploaded audio file. */
export async function decodeAudioWaveform(file: File, barCount = 96): Promise<number[]> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const data = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / barCount));
    const raw: number[] = [];
    let maxVal = 0.01;
    for (let i = 0; i < barCount; i++) {
      let sum = 0;
      const start = i * step;
      for (let j = 0; j < step && start + j < data.length; j++) {
        sum += Math.abs(data[start + j]);
      }
      const avg = sum / step;
      raw.push(avg);
      if (avg > maxVal) maxVal = avg;
    }
    return raw.map((v) => Number(clamp(v / maxVal, 0.08, 1).toFixed(3)));
  } finally {
    await ctx.close();
  }
}

/** Extracts chronological average colors or thumbnail data URLs from a local video file. */
export async function sampleLocalVideoFrames(
  file: File,
  count: number,
  mode: 'colors' | 'frames',
  signal: AbortSignal,
  onProgress?: (pct: number) => void
): Promise<{ colors: string[]; frames: string[] }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.src = url;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const colors: string[] = [];
  const frames: string[] = [];

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Video load failed'));
    });

    const duration = Math.max(0.5, video.duration || 1);
    c.width = mode === 'frames' ? 240 : 24;
    c.height = mode === 'frames' ? Math.max(120, Math.round((240 * (video.videoHeight || 9)) / (video.videoWidth || 16))) : 24;

    for (let i = 0; i < count; i++) {
      if (signal.aborted) break;
      const targetTime = (duration * (i + 0.5)) / count;
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 600);
        video.onseeked = () => {
          clearTimeout(timer);
          resolve();
        };
        video.currentTime = Math.min(duration - 0.05, Math.max(0, targetTime));
      });
      if (!ctx) continue;
      ctx.drawImage(video, 0, 0, c.width, c.height);
      if (mode === 'colors') {
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let p = 0; p < data.length; p += 4) {
          r += data[p];
          g += data[p + 1];
          b += data[p + 2];
          n++;
        }
        colors.push(rgbToHex(r / (n || 1), g / (n || 1), b / (n || 1)));
      } else {
        frames.push(c.toDataURL('image/jpeg', 0.72));
      }
      if (onProgress) onProgress(Math.round(((i + 1) / count) * 100));
    }
    return { colors, frames };
  } finally {
    URL.revokeObjectURL(url);
    video.src = '';
    c.width = 0;
    c.height = 0;
  }
}

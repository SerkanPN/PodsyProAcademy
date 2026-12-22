import { CanvasLayer, PosterConfig } from '../types/calendar';

export interface SnapGuideLine {
  axis: 'x' | 'y';
  pos: number; // 0..100 percentage of artboard width (axis='x') or height (axis='y')
  kind: 'center' | 'safe' | 'layer';
  label?: string;
}

export interface SnapTarget {
  axis: 'x' | 'y';
  pos: number;
  kind: 'center' | 'safe' | 'layer';
  label: string;
}

export type AlignDirection =
  | 'left'
  | 'center-x'
  | 'right'
  | 'top'
  | 'center-y'
  | 'bottom'
  | 'distribute-x'
  | 'distribute-y';

export const SAFE_MARGIN_PCT = 0;
export const DEFAULT_SNAP_THRESHOLD_PCT = 1.35;

export interface ElementBoxPct {
  left: number;
  cx: number;
  right: number;
  top: number;
  cy: number;
  bottom: number;
  halfW: number;
  halfH: number;
}

export function isAlignableLayer(layer: CanvasLayer): boolean {
  if (layer.type === 'color' && layer.fullCanvas) return false;
  return true;
}

export function getBackgroundRenderedBoxPct(
  artEl: HTMLElement | null,
  config: PosterConfig
): ElementBoxPct {
  const scale = Math.max(0.1, config.imageScale || 1);
  const cx = 50 + (config.imageX || 0);
  const cy = 50 + (config.imageY || 0);

  let baseW = 100;
  let baseH = 100;

  if (artEl) {
    const artRect = artEl.getBoundingClientRect();
    const bgImg = artEl.querySelector<HTMLImageElement>('#poster-bg-img, #poster-img');
    if (
      artRect.width > 0 &&
      artRect.height > 0 &&
      bgImg &&
      bgImg.naturalWidth > 0 &&
      bgImg.naturalHeight > 0
    ) {
      const artRatio = artRect.width / artRect.height;
      const natRatio = bgImg.naturalWidth / bgImg.naturalHeight;
      if (config.imageFit === 'contain') {
        if (natRatio > artRatio) {
          baseW = 100;
          baseH = (artRatio / natRatio) * 100;
        } else {
          baseH = 100;
          baseW = (natRatio / artRatio) * 100;
        }
      } else {
        if (natRatio > artRatio) {
          baseH = 100;
          baseW = (natRatio / artRatio) * 100;
        } else {
          baseW = 100;
          baseH = (artRatio / natRatio) * 100;
        }
      }
    }
  }

  const halfW = (baseW * scale) / 2;
  const halfH = (baseH * scale) / 2;
  return {
    left: cx - halfW,
    cx,
    right: cx + halfW,
    top: cy - halfH,
    cy,
    bottom: cy + halfH,
    halfW,
    halfH,
  };
}

export function getEffectiveSelectedIds(config: PosterConfig): string[] {
  const existing = new Set((config.layers || []).map((l) => l.id));
  const raw =
    config.selectedLayerIds && config.selectedLayerIds.length > 0
      ? config.selectedLayerIds
      : config.activeLayerId
      ? [config.activeLayerId]
      : [];
  const deduped: string[] = [];
  for (const id of raw) {
    if (existing.has(id) && !deduped.includes(id)) deduped.push(id);
  }
  if (deduped.length === 0 && config.activeLayerId && existing.has(config.activeLayerId)) {
    deduped.push(config.activeLayerId);
  }
  return deduped;
}

export function toggleLayerSelection(
  prev: PosterConfig,
  layerId: string,
  multi: boolean
): PosterConfig {
  const current = getEffectiveSelectedIds(prev);
  if (!multi) {
    return {
      ...prev,
      activeLayerId: layerId,
      selectedLayerIds: [layerId],
    };
  }
  let next: string[];
  if (current.includes(layerId)) {
    next = current.filter((id) => id !== layerId);
  } else {
    next = [...current, layerId];
  }
  const nextActive =
    next.length === 0
      ? null
      : prev.activeLayerId && next.includes(prev.activeLayerId)
      ? prev.activeLayerId
      : next[next.length - 1];
  return {
    ...prev,
    activeLayerId: nextActive,
    selectedLayerIds: next,
  };
}

/**
 * Measures the rendered visual bounding box of a layer DOM element relative to the artboard in % (0..100).
 */
export function measureLayerBoxPct(
  artboardEl: HTMLElement | null,
  layerEl: HTMLElement | null
): ElementBoxPct | null {
  if (!artboardEl || !layerEl) return null;
  const artRect = artboardEl.getBoundingClientRect();
  if (artRect.width <= 0 || artRect.height <= 0) return null;

  const visualEl = layerEl.querySelector<HTMLElement>('[data-layer-visual]') || layerEl;
  const visRect = visualEl.getBoundingClientRect();
  if (visRect.width <= 0 || visRect.height <= 0) return null;

  const left = ((visRect.left - artRect.left) / artRect.width) * 100;
  const right = ((visRect.right - artRect.left) / artRect.width) * 100;
  const top = ((visRect.top - artRect.top) / artRect.height) * 100;
  const bottom = ((visRect.bottom - artRect.top) / artRect.height) * 100;
  const halfW = (right - left) / 2;
  const halfH = (bottom - top) / 2;

  return {
    left,
    cx: left + halfW,
    right,
    top,
    cy: top + halfH,
    bottom,
    halfW,
    halfH,
  };
}

/**
 * Collects X and Y alignment snap targets:
 * - Artboard center lines (50%, 50%)
 * - Artboard edges (0%, 100%)
 * - Other visible positioned layers' left/center/right and top/middle/bottom edges
 */
export function collectArtboardSnapTargets(
  artboardEl: HTMLElement | null,
  excludeLayerIds?: string | string[] | null
): { xTargets: SnapTarget[]; yTargets: SnapTarget[] } {
  const xTargets: SnapTarget[] = [
    { axis: 'x', pos: 50, kind: 'center', label: 'Center' },
    { axis: 'x', pos: SAFE_MARGIN_PCT, kind: 'safe', label: 'Edge' },
    { axis: 'x', pos: 100 - SAFE_MARGIN_PCT, kind: 'safe', label: 'Edge' },
  ];
  const yTargets: SnapTarget[] = [
    { axis: 'y', pos: 50, kind: 'center', label: 'Middle' },
    { axis: 'y', pos: SAFE_MARGIN_PCT, kind: 'safe', label: 'Edge' },
    { axis: 'y', pos: 100 - SAFE_MARGIN_PCT, kind: 'safe', label: 'Edge' },
  ];

  if (!artboardEl) return { xTargets, yTargets };
  const artRect = artboardEl.getBoundingClientRect();
  if (artRect.width <= 0 || artRect.height <= 0) return { xTargets, yTargets };

  const excluded = new Set(
    Array.isArray(excludeLayerIds)
      ? excludeLayerIds
      : excludeLayerIds
      ? [excludeLayerIds]
      : []
  );

  const layerNodes = artboardEl.querySelectorAll<HTMLElement>('[data-layer-id]');
  layerNodes.forEach((node) => {
    const id = node.dataset.layerId;
    if (!id || id === 'layer-bg' || excluded.has(id)) return;

    const box = measureLayerBoxPct(artboardEl, node);
    if (!box) return;
    // Skip full-canvas backdrops
    if (box.halfW * 2 > 98.5 && box.halfH * 2 > 98.5) return;

    const name = node.dataset.layerName || 'Layer';
    xTargets.push(
      { axis: 'x', pos: box.left, kind: 'layer', label: name },
      { axis: 'x', pos: box.cx, kind: 'layer', label: name },
      { axis: 'x', pos: box.right, kind: 'layer', label: name }
    );
    yTargets.push(
      { axis: 'y', pos: box.top, kind: 'layer', label: name },
      { axis: 'y', pos: box.cy, kind: 'layer', label: name },
      { axis: 'y', pos: box.bottom, kind: 'layer', label: name }
    );
  });

  return { xTargets, yTargets };
}

function findBestAxisDragSnap(
  candidateCenter: number,
  halfSpan: number,
  targets: SnapTarget[],
  threshold: number
): { snappedCenter: number; guides: SnapGuideLine[] } {
  const anchors = [
    { offset: 0, weight: 0 },
    { offset: -halfSpan, weight: 0.05 },
    { offset: halfSpan, weight: 0.05 },
  ];

  let bestScore = Infinity;
  let bestTarget: SnapTarget | null = null;
  let bestSnappedCenter = candidateCenter;

  for (const target of targets) {
    const kindBonus = target.kind === 'center' ? 0 : target.kind === 'safe' ? 0.04 : 0.1;
    for (const anchor of anchors) {
      const anchorPos = candidateCenter + anchor.offset;
      const dist = Math.abs(anchorPos - target.pos);
      if (dist <= threshold) {
        const score = dist + anchor.weight + kindBonus;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = target;
          bestSnappedCenter = target.pos - anchor.offset;
        }
      }
    }
  }

  if (!bestTarget) {
    return { snappedCenter: candidateCenter, guides: [] };
  }

  const matchedAnchors = [
    bestSnappedCenter,
    bestSnappedCenter - halfSpan,
    bestSnappedCenter + halfSpan,
  ];
  const guides: SnapGuideLine[] = [];
  const seenPos: number[] = [];

  for (const t of targets) {
    if (matchedAnchors.some((a) => Math.abs(a - t.pos) <= 0.15)) {
      if (!seenPos.some((p) => Math.abs(p - t.pos) < 0.25)) {
        seenPos.push(t.pos);
        guides.push({
          axis: t.axis,
          pos: Math.round(t.pos * 100) / 100,
          kind: t.kind,
          label: t.label,
        });
      }
    }
  }

  return { snappedCenter: bestSnappedCenter, guides };
}

/**
 * Computes magnetic drag snapping for a positioned layer (center x/y with halfW/halfH).
 */
export function computeDragSnap({
  candidateX,
  candidateY,
  halfW,
  halfH,
  xTargets,
  yTargets,
  threshold = DEFAULT_SNAP_THRESHOLD_PCT,
  bypass = false,
}: {
  candidateX: number;
  candidateY: number;
  halfW: number;
  halfH: number;
  xTargets: SnapTarget[];
  yTargets: SnapTarget[];
  threshold?: number;
  bypass?: boolean;
}): { x: number; y: number; guides: SnapGuideLine[] } {
  if (bypass) {
    return {
      x: Math.round(candidateX * 10) / 10,
      y: Math.round(candidateY * 10) / 10,
      guides: [],
    };
  }

  const resX = findBestAxisDragSnap(candidateX, halfW, xTargets, threshold);
  const resY = findBestAxisDragSnap(candidateY, halfH, yTargets, threshold);

  return {
    x: Math.round(Math.max(0, Math.min(100, resX.snappedCenter)) * 10) / 10,
    y: Math.round(Math.max(0, Math.min(100, resY.snappedCenter)) * 10) / 10,
    guides: [...resX.guides, ...resY.guides],
  };
}

/**
 * Snaps a single moving edge (e.g. during resize) to the nearest target on that axis.
 */
export function computeEdgeResizeSnap(
  candidateEdgePos: number,
  targets: SnapTarget[],
  threshold = DEFAULT_SNAP_THRESHOLD_PCT,
  bypass = false
): { pos: number; guide: SnapGuideLine | null } {
  if (bypass) {
    return { pos: candidateEdgePos, guide: null };
  }

  let bestScore = Infinity;
  let bestTarget: SnapTarget | null = null;

  for (const t of targets) {
    const dist = Math.abs(candidateEdgePos - t.pos);
    if (dist <= threshold) {
      const kindBonus = t.kind === 'center' ? 0 : t.kind === 'safe' ? 0.04 : 0.1;
      const score = dist + kindBonus;
      if (score < bestScore) {
        bestScore = score;
        bestTarget = t;
      }
    }
  }

  if (!bestTarget) {
    return { pos: candidateEdgePos, guide: null };
  }

  return {
    pos: bestTarget.pos,
    guide: {
      axis: bestTarget.axis,
      pos: Math.round(bestTarget.pos * 100) / 100,
      kind: bestTarget.kind,
      label: bestTarget.label,
    },
  };
}

/**
 * Collects passive guide matches for a given box edge set.
 */
export function findAlignedGuidesForBox(
  box: { left: number; cx: number; right: number; top: number; cy: number; bottom: number },
  xTargets: SnapTarget[],
  yTargets: SnapTarget[],
  tolerance = 0.55
): SnapGuideLine[] {
  const guides: SnapGuideLine[] = [];
  const seenX: number[] = [];
  const seenY: number[] = [];
  const xAnchors = [box.left, box.cx, box.right];
  const yAnchors = [box.top, box.cy, box.bottom];

  for (const t of xTargets) {
    if (xAnchors.some((a) => Math.abs(a - t.pos) <= tolerance)) {
      if (!seenX.some((p) => Math.abs(p - t.pos) < 0.25)) {
        seenX.push(t.pos);
        guides.push({
          axis: 'x',
          pos: Math.round(t.pos * 100) / 100,
          kind: t.kind,
          label: t.label,
        });
      }
    }
  }
  for (const t of yTargets) {
    if (yAnchors.some((a) => Math.abs(a - t.pos) <= tolerance)) {
      if (!seenY.some((p) => Math.abs(p - t.pos) < 0.25)) {
        seenY.push(t.pos);
        guides.push({
          axis: 'y',
          pos: Math.round(t.pos * 100) / 100,
          kind: t.kind,
          label: t.label,
        });
      }
    }
  }
  return guides;
}

function getLayerEstimatedBox(
  artEl: HTMLElement | null,
  layer: CanvasLayer,
  prev: PosterConfig
): ElementBoxPct {
  if (layer.type === 'background') {
    return getBackgroundRenderedBoxPct(artEl, prev);
  }
  const layerEl = artEl?.querySelector<HTMLElement>(`[data-layer-id="${layer.id}"]`) || null;
  const measured = measureLayerBoxPct(artEl, layerEl);
  if (measured) return measured;

  if (layer.type === 'calendar') {
    const span = 100 - SAFE_MARGIN_PCT * 2;
    const w = Math.min(span, Math.max(20, (prev.calendarWidthPercent ?? 100) * (span / 100)));
    const h =
      prev.calendarHeightMode === 'custom'
        ? Math.min(span, Math.max(16, (prev.calendarHeightPercent ?? 38) * (span / 100)))
        : 34;
    const alignX =
      prev.calendarPosition === 'side-right' ? 'right' : prev.calendarAlignX || 'center';
    const normX = prev.calendarFreePos
      ? (prev.calendarX ?? 50) / 100
      : alignX === 'left'
      ? 0
      : alignX === 'right'
      ? 1
      : 0.5;
    const normY = prev.calendarFreePos
      ? (prev.calendarY ?? 100) / 100
      : prev.calendarPosition === 'top-band'
      ? 0
      : prev.calendarPosition === 'center-overlay' || prev.calendarPosition === 'side-right'
      ? 0.5
      : 1;
    const left = SAFE_MARGIN_PCT + (span - w) * normX;
    const top = SAFE_MARGIN_PCT + (span - h) * normY;
    return {
      left,
      cx: left + w / 2,
      right: left + w,
      top,
      cy: top + h / 2,
      bottom: top + h,
      halfW: w / 2,
      halfH: h / 2,
    };
  }

  if (layer.type === 'image' || layer.type === 'text' || layer.type === 'color') {
    const halfW = ((layer.widthPct || 40) * (layer.type === 'color' ? 1 : layer.scale || 1)) / 2;
    const halfH = layer.type === 'color' ? (layer.heightPct || 30) / 2 : 7;
    return {
      left: layer.x - halfW,
      cx: layer.x,
      right: layer.x + halfW,
      top: layer.y - halfH,
      cy: layer.y,
      bottom: layer.y + halfH,
      halfW,
      halfH,
    };
  }

  return { left: 0, cx: 50, right: 100, top: 0, cy: 50, bottom: 100, halfW: 50, halfH: 50 };
}

/**
 * Aligns a single layer to the canvas (3% safe margins / 50% center).
 */
export function applyLayerAlignment(
  prev: PosterConfig,
  layerId: string,
  direction: AlignDirection
): PosterConfig {
  const layer = prev.layers.find((l) => l.id === layerId);
  if (!layer || layer.locked || !isAlignableLayer(layer)) return prev;

  if (layer.type === 'calendar') {
    const baseAlignX =
      prev.calendarPosition === 'side-right' ? 'right' : prev.calendarAlignX || 'center';
    const currentX = prev.calendarFreePos
      ? prev.calendarX ?? 50
      : baseAlignX === 'left'
      ? 0
      : baseAlignX === 'right'
      ? 100
      : 50;
    const currentY = prev.calendarFreePos
      ? prev.calendarY ?? 100
      : prev.calendarPosition === 'top-band'
      ? 0
      : prev.calendarPosition === 'center-overlay' || prev.calendarPosition === 'side-right'
      ? 50
      : 100;

    let nextX = currentX;
    let nextY = currentY;
    if (direction === 'left') nextX = 0;
    else if (direction === 'center-x') nextX = 50;
    else if (direction === 'right') nextX = 100;
    else if (direction === 'top') nextY = 0;
    else if (direction === 'center-y') nextY = 50;
    else if (direction === 'bottom') nextY = 100;

    return {
      ...prev,
      calendarFreePos: true,
      calendarX: nextX,
      calendarY: nextY,
    };
  }

  if (layer.type === 'background') {
    if (!prev.imageUrl) return prev;
    const artEl =
      typeof document !== 'undefined' ? document.getElementById('calendar-poster-artboard') : null;
    const box = getBackgroundRenderedBoxPct(artEl, prev);
    const marginX = SAFE_MARGIN_PCT;
    const marginY = SAFE_MARGIN_PCT;

    let nextImgX = prev.imageX;
    let nextImgY = prev.imageY;

    if (direction === 'left') {
      nextImgX = marginX + box.halfW - 50;
    } else if (direction === 'center-x') {
      nextImgX = 0;
    } else if (direction === 'right') {
      nextImgX = 100 - marginX - box.halfW - 50;
    } else if (direction === 'top') {
      nextImgY = marginY + box.halfH - 50;
    } else if (direction === 'center-y') {
      nextImgY = 0;
    } else if (direction === 'bottom') {
      nextImgY = 100 - marginY - box.halfH - 50;
    }

    return {
      ...prev,
      imageX: Math.round(Math.max(-100, Math.min(100, nextImgX)) * 10) / 10,
      imageY: Math.round(Math.max(-100, Math.min(100, nextImgY)) * 10) / 10,
    };
  }

  if (layer.type === 'color' && layer.fullCanvas) {
    return prev;
  }

  const artEl =
    typeof document !== 'undefined' ? document.getElementById('calendar-poster-artboard') : null;
  const box = getLayerEstimatedBox(artEl, layer, prev);

  let nextX = layer.x;
  let nextY = layer.y;

  if (direction === 'left') {
    nextX = Math.round(Math.max(0, Math.min(100, SAFE_MARGIN_PCT + box.halfW)) * 10) / 10;
  } else if (direction === 'center-x') {
    nextX = 50;
  } else if (direction === 'right') {
    nextX = Math.round(Math.max(0, Math.min(100, 100 - SAFE_MARGIN_PCT - box.halfW)) * 10) / 10;
  } else if (direction === 'top') {
    nextY = Math.round(Math.max(0, Math.min(100, SAFE_MARGIN_PCT + box.halfH)) * 10) / 10;
  } else if (direction === 'center-y') {
    nextY = 50;
  } else if (direction === 'bottom') {
    nextY = Math.round(Math.max(0, Math.min(100, 100 - SAFE_MARGIN_PCT - box.halfH)) * 10) / 10;
  }

  return {
    ...prev,
    layers: prev.layers.map((l) =>
      l.id === layerId ? ({ ...l, x: nextX, y: nextY } as CanvasLayer) : l
    ),
  };
}

/**
 * Smart selection-aware alignment:
 * - 1 alignable unlocked layer selected -> aligns to Canvas (3% safe margin / 50% center).
 * - 2+ alignable unlocked layers selected -> aligns all selected layers within their collective selection bounding box (or distributes evenly for 3+).
 */
export function applySelectionAlignment(
  prev: PosterConfig,
  direction: AlignDirection
): PosterConfig {
  const selectedIds = getEffectiveSelectedIds(prev);
  const targets = selectedIds
    .map((id) => prev.layers.find((l) => l.id === id))
    .filter(
      (l): l is CanvasLayer =>
        Boolean(l && !l.locked && isAlignableLayer(l) && (l.type !== 'background' || prev.imageUrl))
    );

  if (targets.length === 0) return prev;
  if (targets.length === 1) {
    if (direction === 'distribute-x' || direction === 'distribute-y') return prev;
    return applyLayerAlignment(prev, targets[0].id, direction);
  }

  const artEl =
    typeof document !== 'undefined' ? document.getElementById('calendar-poster-artboard') : null;
  const items = targets.map((layer) => ({
    layer,
    box: getLayerEstimatedBox(artEl, layer, prev),
  }));

  const groupLeft = Math.min(...items.map((it) => it.box.left));
  const groupRight = Math.max(...items.map((it) => it.box.right));
  const groupCenterX = (groupLeft + groupRight) / 2;
  const groupTop = Math.min(...items.map((it) => it.box.top));
  const groupBottom = Math.max(...items.map((it) => it.box.bottom));
  const groupCenterY = (groupTop + groupBottom) / 2;

  const updates = new Map<string, { cx: number; cy: number; halfW: number; halfH: number }>();

  if (direction === 'distribute-x' && items.length >= 3) {
    const sorted = [...items].sort((a, b) => a.box.cx - b.box.cx);
    const totalSpan = sorted[sorted.length - 1].box.right - sorted[0].box.left;
    const totalWidths = sorted.reduce((acc, it) => acc + it.box.halfW * 2, 0);
    if (totalSpan > totalWidths + 0.5) {
      const gap = (totalSpan - totalWidths) / (sorted.length - 1);
      let cursor = sorted[0].box.left;
      sorted.forEach((it) => {
        const cx = cursor + it.box.halfW;
        updates.set(it.layer.id, { cx, cy: it.box.cy, halfW: it.box.halfW, halfH: it.box.halfH });
        cursor += it.box.halfW * 2 + gap;
      });
    } else {
      const firstCx = sorted[0].box.cx;
      const lastCx = sorted[sorted.length - 1].box.cx;
      const step = (lastCx - firstCx) / (sorted.length - 1);
      sorted.forEach((it, idx) => {
        updates.set(it.layer.id, {
          cx: firstCx + idx * step,
          cy: it.box.cy,
          halfW: it.box.halfW,
          halfH: it.box.halfH,
        });
      });
    }
  } else if (direction === 'distribute-y' && items.length >= 3) {
    const sorted = [...items].sort((a, b) => a.box.cy - b.box.cy);
    const totalSpan = sorted[sorted.length - 1].box.bottom - sorted[0].box.top;
    const totalHeights = sorted.reduce((acc, it) => acc + it.box.halfH * 2, 0);
    if (totalSpan > totalHeights + 0.5) {
      const gap = (totalSpan - totalHeights) / (sorted.length - 1);
      let cursor = sorted[0].box.top;
      sorted.forEach((it) => {
        const cy = cursor + it.box.halfH;
        updates.set(it.layer.id, { cx: it.box.cx, cy, halfW: it.box.halfW, halfH: it.box.halfH });
        cursor += it.box.halfH * 2 + gap;
      });
    } else {
      const firstCy = sorted[0].box.cy;
      const lastCy = sorted[sorted.length - 1].box.cy;
      const step = (lastCy - firstCy) / (sorted.length - 1);
      sorted.forEach((it, idx) => {
        updates.set(it.layer.id, {
          cx: it.box.cx,
          cy: firstCy + idx * step,
          halfW: it.box.halfW,
          halfH: it.box.halfH,
        });
      });
    }
  } else {
    items.forEach(({ layer, box }) => {
      let cx = box.cx;
      let cy = box.cy;
      if (direction === 'left') cx = groupLeft + box.halfW;
      else if (direction === 'center-x') cx = groupCenterX;
      else if (direction === 'right') cx = groupRight - box.halfW;
      else if (direction === 'top') cy = groupTop + box.halfH;
      else if (direction === 'center-y') cy = groupCenterY;
      else if (direction === 'bottom') cy = groupBottom - box.halfH;
      updates.set(layer.id, { cx, cy, halfW: box.halfW, halfH: box.halfH });
    });
  }

  let nextCalendarFreePos = prev.calendarFreePos;
  let nextCalendarX = prev.calendarX;
  let nextCalendarY = prev.calendarY;

  const calUpdate = updates.get('layer-calendar');
  if (calUpdate) {
    const safeSpan = 100 - SAFE_MARGIN_PCT * 2;
    const slackW = Math.max(0, safeSpan - calUpdate.halfW * 2);
    const slackH = Math.max(0, safeSpan - calUpdate.halfH * 2);
    const desiredLeft = calUpdate.cx - calUpdate.halfW;
    const desiredTop = calUpdate.cy - calUpdate.halfH;

    nextCalendarFreePos = true;
    nextCalendarX =
      slackW > 0.1
        ? Math.round(Math.max(0, Math.min(100, ((desiredLeft - SAFE_MARGIN_PCT) / slackW) * 100)) * 10) / 10
        : 50;
    nextCalendarY =
      slackH > 0.1
        ? Math.round(Math.max(0, Math.min(100, ((desiredTop - SAFE_MARGIN_PCT) / slackH) * 100)) * 10) / 10
        : 50;
  }

  let nextImageX = prev.imageX;
  let nextImageY = prev.imageY;
  const bgLayer = prev.layers.find((l) => l.type === 'background');
  const bgUpdate = bgLayer ? updates.get(bgLayer.id) : undefined;
  if (bgUpdate) {
    nextImageX = Math.round(Math.max(-100, Math.min(100, bgUpdate.cx - 50)) * 10) / 10;
    nextImageY = Math.round(Math.max(-100, Math.min(100, bgUpdate.cy - 50)) * 10) / 10;
  }

  return {
    ...prev,
    calendarFreePos: nextCalendarFreePos,
    calendarX: nextCalendarX,
    calendarY: nextCalendarY,
    imageX: nextImageX,
    imageY: nextImageY,
    layers: prev.layers.map((l) => {
      const upd = updates.get(l.id);
      if (!upd || l.type === 'calendar' || l.type === 'background') return l;
      if (l.type === 'color' && l.fullCanvas) return l;
      return {
        ...l,
        x: Math.round(Math.max(0, Math.min(100, upd.cx)) * 10) / 10,
        y: Math.round(Math.max(0, Math.min(100, upd.cy)) * 10) / 10,
      } as CanvasLayer;
    }),
  };
}

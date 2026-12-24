import React, { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CanvasLayer,
  ColorLayer,
  ImageLayer,
  PosterConfig,
  PosterSize,
  TextLayer,
} from '../types/calendar';
import { getMonthCalendarData, MonthData } from '../utils/calendarEngine';
import {
  collectArtboardSnapTargets,
  computeDragSnap,
  computeEdgeResizeSnap,
  findAlignedGuidesForBox,
  getBackgroundRenderedBoxPct,
  getEffectiveSelectedIds,
  isAlignableLayer,
  measureLayerBoxPct,
  SnapGuideLine,
  toggleLayerSelection,
} from '../utils/snapGuides';

import type { CropTarget } from './Sidebar/LayersTab';

interface PosterArtboardProps {
  config: PosterConfig;
  size: PosterSize;
  onChangeConfig?: (updater: (prev: PosterConfig) => PosterConfig) => void;
  onRequestCrop?: (target: CropTarget) => void;
  isPlacingText?: boolean;
  onPlaceTextAt?: (xPct: number, yPct: number) => void;
}

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export const PosterArtboard = forwardRef<HTMLDivElement, PosterArtboardProps>(
  ({ config, size, onChangeConfig, onRequestCrop, isPlacingText, onPlaceTextAt }, ref) => {
    const isLandscape = config.orientation === 'landscape';
    const isSquare = config.orientation === 'square';

    // Calculate canvas aspect ratio (including custom inches)
    const customW = config.sizeId === 'custom' ? Math.max(1, config.customWidthIn || size.widthIn) : size.widthIn;
    const customH = config.sizeId === 'custom' ? Math.max(1, config.customHeightIn || size.heightIn) : size.heightIn;
    let widthIn = Math.min(customW, customH);
    let heightIn = Math.max(customW, customH);
    if (isLandscape) {
      widthIn = Math.max(customW, customH);
      heightIn = Math.min(customW, customH);
    } else if (isSquare) {
      const side = Math.min(customW, customH);
      widthIn = side;
      heightIn = side;
    }
    const aspectRatio = widthIn / Math.max(0.1, heightIn);

    const artboardLocalRef = useRef<HTMLDivElement | null>(null);
    const safeBoundaryRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);

    const setMergedArtboardRef = useCallback(
      (node: HTMLDivElement | null) => {
        artboardLocalRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
      },
      [ref]
    );

    const [safeDims, setSafeDims] = useState({ width: 560, height: 740 });
    const [frameDims, setFrameDims] = useState({ width: 560, height: 260 });
    const [isResizing, setIsResizing] = useState(false);
    const [dragTarget, setDragTarget] = useState<string | null>(null);
    const [editingTextId, setEditingTextId] = useState<string | null>(null);
    const [snapGuides, setSnapGuides] = useState<SnapGuideLine[]>([]);

    const layersList = config.layers || [];
    const calendarLayer = layersList.find((l) => l.type === 'calendar');
    const calendarVisible = calendarLayer ? calendarLayer.visible : false;
    const selectedIds = getEffectiveSelectedIds(config);
    const isMultiSelected = selectedIds.length > 1;

    // Measure safe boundary & calendar frame in real time
    useEffect(() => {
      const observers: ResizeObserver[] = [];

      if (safeBoundaryRef.current) {
        const obs1 = new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (rect && rect.width > 0 && rect.height > 0) {
            setSafeDims({ width: rect.width, height: rect.height });
          }
        });
        obs1.observe(safeBoundaryRef.current);
        observers.push(obs1);
      }

      if (frameRef.current) {
        const obs2 = new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (rect && rect.width > 0) {
            setFrameDims({ width: rect.width, height: rect.height });
          }
        });
        obs2.observe(frameRef.current);
        observers.push(obs2);
      }

      return () => observers.forEach((o) => o.disconnect());
    }, [
      calendarVisible,
      config.calendarPosition,
      config.calendarFreePos,
      config.calendarWidthPercent,
      config.calendarHeightMode,
    ]);

    // Filter style
    const getFilterStyle = () => {
      switch (config.imageFilter) {
        case 'bw':
          return 'grayscale(100%) contrast(110%)';
        case 'warm':
          return 'sepia(25%) saturate(120%) brightness(102%)';
        case 'vintage':
          return 'sepia(45%) contrast(95%) brightness(96%) saturate(110%)';
        case 'moody':
          return 'contrast(125%) brightness(90%) saturate(110%)';
        case 'soft':
          return 'brightness(104%) contrast(92%) saturate(90%)';
        case 'sepia':
          return 'sepia(80%) saturate(110%) brightness(95%)';
        default:
          return 'none';
      }
    };

    // Calculate calendar data for selected months (Year is strictly 2027)
    const currentYear = 2027;
    const monthsData: MonthData[] = useMemo(
      () =>
        config.selectedMonths.map((m) =>
          getMonthCalendarData(
            currentYear,
            m,
            config.locale || 'en-US',
            config.weekStart !== undefined ? config.weekStart : 0,
            config.specialDates,
            'narrow'
          )
        ),
      [config.selectedMonths, config.locale, config.weekStart, config.specialDates]
    );

    const monthCount = monthsData.length;
    const maxWeeksInMonths = useMemo(
      () => Math.max(5, ...monthsData.map((m) => m.weeks.length)),
      [monthsData]
    );

    const trackingClass =
      config.letterSpacing === 'widest'
        ? 'tracking-[0.22em]'
        : config.letterSpacing === 'wide'
        ? 'tracking-[0.12em]'
        : config.letterSpacing === 'tight'
        ? 'tracking-tight'
        : 'tracking-normal';

    const textShadowStyle = config.textShadowEnabled
      ? { textShadow: '0 1px 3px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.7)' }
      : {};

    const titleColor = config.titleColor || config.textColor;
    const monthTitleColor = config.monthTitleColor || config.textColor;
    const weekdayHeaderColor = config.weekdayHeaderColor || config.textColor;
    const dayNumberColor = config.dayNumberColor || config.textColor;
    const weekendColor = config.weekendColor || config.accentColor;

    // Proportional baseline factor for text layers relative to poster width
    const artboardWidthApprox = Math.max(200, safeDims.width);

    // Mathematical Auto-Fit Typography & Grid Engine
    const layoutMetrics = useMemo(() => {
      const w = frameDims.width || safeDims.width * ((config.calendarWidthPercent || 100) / 100);
      const isCustomH = config.calendarHeightMode === 'custom';
      const targetCustomH = safeDims.height * ((config.calendarHeightPercent || 38) / 100);
      const h = isCustomH ? (frameDims.height || targetCustomH) : safeDims.height;

      const framePad = Math.round(Math.max(8, Math.min(24, Math.min(w, h) * 0.035)));
      const availW = Math.max(48, w - framePad * 2);

      const baseTitlePx = Math.max(11, Math.min(24, w * 0.036)) * config.headingSizeMultiplier;
      const baseSubPx = Math.max(7, Math.min(11, w * 0.016));
      const baseBadgePx = Math.max(7.5, Math.min(10.5, w * 0.017));
      const baseFootPx = Math.max(7, Math.min(10, w * 0.015));

      let rawChromeH = 0;
      if (config.showYearBadge) rawChromeH += baseBadgePx * 1.8 + 4;
      if (config.mainTitle) rawChromeH += baseTitlePx * 1.25 + 2;
      if (config.subtitle) rawChromeH += baseSubPx * 1.4 + 2;
      if (config.showYearBadge || config.mainTitle || config.subtitle) rawChromeH += 6;
      if (config.footerQuote) rawChromeH += baseFootPx * 1.6 + 10;

      let chromeScale = 1;
      if (isCustomH && rawChromeH > h * 0.34) {
        chromeScale = Math.max(0.55, (h * 0.32) / Math.max(1, rawChromeH));
      }

      const titleFontPx = Math.round(baseTitlePx * chromeScale * 10) / 10;
      const subtitleFontPx = Math.round(baseSubPx * chromeScale * 10) / 10;
      const badgeFontPx = Math.round(baseBadgePx * chromeScale * 10) / 10;
      const footerFontPx = Math.round(baseFootPx * chromeScale * 10) / 10;

      const availMonthH = Math.max(48, h - framePad * 2 - rawChromeH * chromeScale);

      let candidateCols: number[] = [1];
      if (config.monthColumns && config.monthColumns !== 'auto') {
        candidateCols = [Math.min(monthCount, config.monthColumns)];
      } else if (!isCustomH) {
        if (monthCount === 1) candidateCols = [1];
        else if (monthCount === 2) candidateCols = [availW < 210 ? 1 : 2];
        else if (monthCount === 3) candidateCols = [availW < 230 ? 1 : 3];
        else if (monthCount === 4) candidateCols = [availW < 340 ? 2 : 4];
        else if (monthCount <= 6) candidateCols = [availW < 280 ? 2 : availW < 460 ? 3 : 6];
        else candidateCols = [availW < 260 ? 2 : availW < 380 ? 3 : 4];
      } else {
        if (monthCount === 1) candidateCols = [1];
        else if (monthCount === 2) candidateCols = [1, 2];
        else if (monthCount === 3) candidateCols = [1, 3];
        else if (monthCount === 4) candidateCols = [2, 4];
        else if (monthCount <= 6) candidateCols = [2, 3, 6];
        else candidateCols = [2, 3, 4, 6];
      }

      const evaluateLayout = (cols: number) => {
        const rows = Math.ceil(monthCount / cols);
        const gapX = Math.max(3, Math.min(14, Math.round(availW / (cols * 14))));
        const gapY = Math.max(3, Math.min(14, Math.round(gapX * 0.9)));

        const cellW = Math.max(24, (availW - gapX * (cols - 1)) / cols);
        const cellH = Math.max(28, (availMonthH - gapY * (rows - 1)) / rows);

        const cellPadX = Math.max(2, Math.round(cellW * 0.03));
        const colW = (cellW - cellPadX * 2) / 7;
        const maxDayW = colW / 1.72;

        const headingRatio = 1.25 * config.headingSizeMultiplier;
        const weekdayRatio = config.showWeekdays ? 0.88 * config.daySizeMultiplier : 0;
        const verticalUnits =
          1.45 * headingRatio +
          (config.showWeekdays ? 1.35 * weekdayRatio : 0) +
          maxWeeksInMonths * 1.48;

        const maxDayH = Math.max(4.5, (cellH - 12) / verticalUnits);
        const maxSafeDay = Math.min(maxDayW, maxDayH);

        return { cols, rows, gapX, gapY, cellW, cellH, cellPadX, maxDayW, maxDayH, maxSafeDay };
      };

      let best = evaluateLayout(candidateCols[0]);
      for (let i = 1; i < candidateCols.length; i++) {
        const cand = evaluateLayout(candidateCols[i]);
        if (cand.maxSafeDay > best.maxSafeDay * 1.02) {
          best = cand;
        }
      }

      const scaleSlider = Math.min(Math.max(config.monthGroupScale || 1.0, 0.6), 1.8);
      let desiredDay: number;
      if (isCustomH) {
        desiredDay = best.maxSafeDay * (0.88 * Math.min(1.13, 0.72 + (scaleSlider - 0.6) * 0.35));
      } else {
        const naturalRatio = monthCount === 1 ? 0.68 : monthCount <= 3 ? 0.78 : 0.85;
        desiredDay = Math.min(best.maxDayW * naturalRatio * scaleSlider, best.maxDayH);
      }

      const maxWeekdayLen = Math.max(
        1,
        ...monthsData.flatMap((m) => m.weekdayHeaders.map((d) => d.length))
      );
      const weekdayCap = maxWeekdayLen > 1 ? 0.72 : 0.95;
      const dayFontPx = Math.max(4.5, Math.min(best.maxSafeDay, desiredDay));
      const weekdayFontPx = Math.max(
        4,
        Math.min(best.maxDayW * weekdayCap, dayFontPx * 0.88 * config.daySizeMultiplier)
      );

      const maxMonthNameUnits = Math.max(
        5.5,
        ...monthsData.map((m) => m.monthName.length * 0.68)
      );
      const maxMonthTitleW = (best.cellW - best.cellPadX * 2) / maxMonthNameUnits;
      const monthTitleFontPx = Math.max(
        6,
        Math.min(maxMonthTitleW, dayFontPx * 1.3 * config.headingSizeMultiplier)
      );
      const dayRowGapPx = Math.max(1, Math.round(dayFontPx * 0.22));

      return {
        framePad,
        cols: best.cols,
        gapX: best.gapX,
        gapY: best.gapY,
        cellPadX: best.cellPadX,
        dayFontPx,
        weekdayFontPx,
        monthTitleFontPx,
        dayRowGapPx,
        titleFontPx,
        subtitleFontPx,
        badgeFontPx,
        footerFontPx,
      };
    }, [
      frameDims,
      safeDims,
      config.calendarWidthPercent,
      config.calendarHeightMode,
      config.calendarHeightPercent,
      config.monthColumns,
      config.monthGroupScale,
      config.headingSizeMultiplier,
      config.daySizeMultiplier,
      config.showWeekdays,
      config.showYearBadge,
      config.mainTitle,
      config.subtitle,
      config.footerQuote,
      monthCount,
      maxWeeksInMonths,
      monthsData,
    ]);

    // Unified Layer Quick Actions
    const reorderUnifiedLayer = (layerId: string, direction: 'up' | 'down') => {
      if (!onChangeConfig) return;
      onChangeConfig((prev) => {
        const idx = prev.layers.findIndex((l) => l.id === layerId);
        if (idx === -1) return prev;
        const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
        if (targetIdx < 0 || targetIdx >= prev.layers.length) return prev;
        const next = [...prev.layers];
        const [moved] = next.splice(idx, 1);
        next.splice(targetIdx, 0, moved);
        return { ...prev, layers: next };
      });
    };

    const toggleLayerLock = (layerId: string) => {
      if (!onChangeConfig) return;
      onChangeConfig((prev) => ({
        ...prev,
        layers: prev.layers.map((l) => (l.id === layerId ? { ...l, locked: !l.locked } : l)),
      }));
    };

    const deleteUnifiedLayer = (layerId: string) => {
      if (!onChangeConfig) return;
      onChangeConfig((prev) => {
        const target = prev.layers.find((l) => l.id === layerId);
        if (!target || target.locked) return prev;
        const remaining = prev.layers.filter((l) => l.id !== layerId);
        const nextSelected = (prev.selectedLayerIds || []).filter((id) => id !== layerId);
        const fallbackId = remaining.length > 0 ? remaining[remaining.length - 1].id : null;
        return {
          ...prev,
          layers: remaining,
          activeLayerId: prev.activeLayerId === layerId ? fallbackId : prev.activeLayerId,
          selectedLayerIds:
            nextSelected.length > 0 ? nextSelected : fallbackId ? [fallbackId] : [],
        };
      });
    };

    const zoomScalableLayer = (layerId: string, delta: number) => {
      if (!onChangeConfig) return;
      onChangeConfig((prev) => ({
        ...prev,
        layers: prev.layers.map((l) => {
          if (l.id !== layerId || l.locked) return l;
          if (l.type === 'image' || l.type === 'text') {
            return {
              ...l,
              scale:
                delta === 0
                  ? 1
                  : Math.round(Math.max(0.25, Math.min(4.0, l.scale + delta)) * 100) / 100,
            };
          }
          return l;
        }),
      }));
    };

    // 1. Direct Background Pan Drag (Respects Lock, Multi-Select & Smart Snapping)
    const startDragBackground = (bgLayer: CanvasLayer) => (e: React.PointerEvent) => {
      if (
        !onChangeConfig ||
        !config.imageUrl ||
        (e.pointerType === 'mouse' && e.button !== 0) ||
        bgLayer.locked
      )
        return;
      if ((e.target as HTMLElement).closest('.no-export')) return;
      e.preventDefault();

      const isMultiMod = e.shiftKey || e.metaKey || e.ctrlKey;
      if (isMultiMod) {
        onChangeConfig((prev) => toggleLayerSelection(prev, bgLayer.id, true));
        return;
      }

      const currentSelected = getEffectiveSelectedIds(config);
      const wasAlreadyInMultiGroup =
        currentSelected.length > 1 && currentSelected.includes(bgLayer.id);

      if (!wasAlreadyInMultiGroup) {
        onChangeConfig((prev) => toggleLayerSelection(prev, bgLayer.id, false));
      }

      const activeGroupIds = wasAlreadyInMultiGroup
        ? currentSelected.filter((id) => {
            const target = layersList.find((l) => l.id === id);
            return Boolean(target && target.visible && !target.locked && isAlignableLayer(target));
          })
        : [bgLayer.id];

      const initialPosMap = new Map<string, { x: number; y: number }>();
      layersList.forEach((l) => {
        if (
          activeGroupIds.includes(l.id) &&
          (l.type === 'image' || l.type === 'text' || (l.type === 'color' && !l.fullCanvas))
        ) {
          initialPosMap.set(l.id, { x: l.x, y: l.y });
        }
      });

      const safeRect = safeBoundaryRef.current?.getBoundingClientRect();
      const frameRect = frameRef.current?.getBoundingClientRect();
      const calAlsoSelected =
        activeGroupIds.includes('layer-calendar') && Boolean(safeRect && frameRect);
      const calMaxLeft = safeRect && frameRect ? Math.max(0, safeRect.width - frameRect.width) : 0;
      const calMaxTop = safeRect && frameRect ? Math.max(0, safeRect.height - frameRect.height) : 0;
      const calInitLeftPx = safeRect && frameRect ? frameRect.left - safeRect.left : 0;
      const calInitTopPx = safeRect && frameRect ? frameRect.top - safeRect.top : 0;

      const artEl = artboardLocalRef.current;
      const artRect = artEl?.getBoundingClientRect();
      const artW = Math.max(1, artRect?.width || 560);
      const artH = Math.max(1, artRect?.height || 740);
      const startX = e.clientX;
      const startY = e.clientY;
      const initImgX = config.imageX;
      const initImgY = config.imageY;

      const targets = collectArtboardSnapTargets(artEl, activeGroupIds);
      const bgBox = getBackgroundRenderedBoxPct(artEl, config);

      let didMove = false;
      setDragTarget(bgLayer.id);

      const handleMove = (moveEvt: PointerEvent) => {
        if (!didMove && Math.hypot(moveEvt.clientX - startX, moveEvt.clientY - startY) > 3) {
          didMove = true;
        }
        const dxPct = ((moveEvt.clientX - startX) / artW) * 100;
        const dyPct = ((moveEvt.clientY - startY) / artH) * 100;
        const rawCx = 50 + Math.max(-100, Math.min(100, initImgX + dxPct));
        const rawCy = 50 + Math.max(-100, Math.min(100, initImgY + dyPct));

        const snapped = computeDragSnap({
          candidateX: rawCx,
          candidateY: rawCy,
          halfW: bgBox.halfW,
          halfH: bgBox.halfH,
          xTargets: targets.xTargets,
          yTargets: targets.yTargets,
          bypass: moveEvt.altKey,
        });

        setSnapGuides(didMove ? snapped.guides : []);

        const nextX = Math.round(Math.max(-100, Math.min(100, snapped.x - 50)) * 10) / 10;
        const nextY = Math.round(Math.max(-100, Math.min(100, snapped.y - 50)) * 10) / 10;
        const appliedDx = nextX - initImgX;
        const appliedDy = nextY - initImgY;

        onChangeConfig((prev) => {
          let nextCalFree = prev.calendarFreePos;
          let nextCalX = prev.calendarX;
          let nextCalY = prev.calendarY;

          if (calAlsoSelected && didMove) {
            const calLeftPx = Math.max(
              0,
              Math.min(calMaxLeft, calInitLeftPx + (appliedDx / 100) * artW)
            );
            const calTopPx = Math.max(
              0,
              Math.min(calMaxTop, calInitTopPx + (appliedDy / 100) * artH)
            );
            nextCalFree = true;
            nextCalX = calMaxLeft > 0 ? Math.round((calLeftPx / calMaxLeft) * 1000) / 10 : 50;
            nextCalY = calMaxTop > 0 ? Math.round((calTopPx / calMaxTop) * 1000) / 10 : 100;
          }

          return {
            ...prev,
            imageX: nextX,
            imageY: nextY,
            calendarFreePos: nextCalFree,
            calendarX: nextCalX,
            calendarY: nextCalY,
            layers:
              initialPosMap.size > 0 && didMove
                ? prev.layers.map((l) => {
                    const orig = initialPosMap.get(l.id);
                    if (!orig) return l;
                    return {
                      ...l,
                      x: Math.round(Math.max(0, Math.min(100, orig.x + appliedDx)) * 10) / 10,
                      y: Math.round(Math.max(0, Math.min(100, orig.y + appliedDy)) * 10) / 10,
                    } as CanvasLayer;
                  })
                : prev.layers,
          };
        });
      };

      const handleUp = () => {
        setDragTarget(null);
        setSnapGuides([]);
        if (wasAlreadyInMultiGroup && !didMove) {
          onChangeConfig((prev) => toggleLayerSelection(prev, bgLayer.id, false));
        }
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    };

    // 2. Direct Drag for Movable Overlay Layers (Image, Text, Movable Color Block) with Smart Snapping & Multi-Select Support
    const startDragPositionedLayer =
      (layer: ImageLayer | TextLayer | ColorLayer) => (e: React.PointerEvent) => {
        if (!onChangeConfig || (e.pointerType === 'mouse' && e.button !== 0) || layer.locked) return;
        if (
          (e.target as HTMLElement).closest(
            '.no-export-btn, .text-resize-handle, .image-resize-handle, textarea'
          )
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();

        const isMultiMod = e.shiftKey || e.metaKey || e.ctrlKey;
        if (isMultiMod) {
          onChangeConfig((prev) => toggleLayerSelection(prev, layer.id, true));
          return;
        }

        const currentSelected = getEffectiveSelectedIds(config);
        const wasAlreadyInMultiGroup =
          currentSelected.length > 1 && currentSelected.includes(layer.id);

        if (!wasAlreadyInMultiGroup) {
          onChangeConfig((prev) => toggleLayerSelection(prev, layer.id, false));
        }

        const activeGroupIds = wasAlreadyInMultiGroup
          ? currentSelected.filter((id) => {
              const target = layersList.find((l) => l.id === id);
              return Boolean(target && target.visible && !target.locked && isAlignableLayer(target));
            })
          : [layer.id];

        const initialPosMap = new Map<string, { x: number; y: number }>();
        layersList.forEach((l) => {
          if (
            activeGroupIds.includes(l.id) &&
            (l.type === 'image' || l.type === 'text' || (l.type === 'color' && !l.fullCanvas))
          ) {
            initialPosMap.set(l.id, { x: l.x, y: l.y });
          }
        });

        const safeRect = safeBoundaryRef.current?.getBoundingClientRect();
        const frameRect = frameRef.current?.getBoundingClientRect();
        const calAlsoSelected =
          activeGroupIds.includes('layer-calendar') && Boolean(safeRect && frameRect);
        const calMaxLeft = safeRect && frameRect ? Math.max(0, safeRect.width - frameRect.width) : 0;
        const calMaxTop = safeRect && frameRect ? Math.max(0, safeRect.height - frameRect.height) : 0;
        const calInitLeftPx = safeRect && frameRect ? frameRect.left - safeRect.left : 0;
        const calInitTopPx = safeRect && frameRect ? frameRect.top - safeRect.top : 0;

        const artEl = artboardLocalRef.current;
        const artRect = artEl?.getBoundingClientRect();
        const artW = Math.max(1, artRect?.width || 560);
        const artH = Math.max(1, artRect?.height || 740);
        const startX = e.clientX;
        const startY = e.clientY;
        const initX = layer.x;
        const initY = layer.y;

        const targets = collectArtboardSnapTargets(artEl, activeGroupIds);
        const measuredBox = measureLayerBoxPct(artEl, e.currentTarget as HTMLElement);
        const halfW = measuredBox
          ? measuredBox.halfW
          : ((layer.widthPct || 40) * (layer.type === 'color' ? 1 : layer.scale || 1)) / 2;
        const halfH = measuredBox
          ? measuredBox.halfH
          : layer.type === 'color'
          ? (layer.heightPct || 30) / 2
          : 7;

        let didMove = false;
        setDragTarget(layer.id);

        const handleMove = (moveEvt: PointerEvent) => {
          if (
            !didMove &&
            Math.hypot(moveEvt.clientX - startX, moveEvt.clientY - startY) > 3
          ) {
            didMove = true;
          }
          const dxPct = ((moveEvt.clientX - startX) / artW) * 100;
          const dyPct = ((moveEvt.clientY - startY) / artH) * 100;
          const rawX = Math.max(0, Math.min(100, initX + dxPct));
          const rawY = Math.max(0, Math.min(100, initY + dyPct));

          const snapped = computeDragSnap({
            candidateX: rawX,
            candidateY: rawY,
            halfW,
            halfH,
            xTargets: targets.xTargets,
            yTargets: targets.yTargets,
            bypass: moveEvt.altKey,
          });

          setSnapGuides(snapped.guides);

          const appliedDx = snapped.x - initX;
          const appliedDy = snapped.y - initY;

          onChangeConfig((prev) => {
            let nextCalFree = prev.calendarFreePos;
            let nextCalX = prev.calendarX;
            let nextCalY = prev.calendarY;

            if (calAlsoSelected && didMove) {
              const calLeftPx = Math.max(
                0,
                Math.min(calMaxLeft, calInitLeftPx + (appliedDx / 100) * artW)
              );
              const calTopPx = Math.max(
                0,
                Math.min(calMaxTop, calInitTopPx + (appliedDy / 100) * artH)
              );
              nextCalFree = true;
              nextCalX =
                calMaxLeft > 0 ? Math.round((calLeftPx / calMaxLeft) * 1000) / 10 : 50;
              nextCalY =
                calMaxTop > 0 ? Math.round((calTopPx / calMaxTop) * 1000) / 10 : 100;
            }

            return {
              ...prev,
              calendarFreePos: nextCalFree,
              calendarX: nextCalX,
              calendarY: nextCalY,
              layers: prev.layers.map((l) => {
                const orig = initialPosMap.get(l.id);
                if (!orig) return l;
                if (l.id === layer.id) {
                  return { ...l, x: snapped.x, y: snapped.y } as CanvasLayer;
                }
                return {
                  ...l,
                  x: Math.round(Math.max(0, Math.min(100, orig.x + appliedDx)) * 10) / 10,
                  y: Math.round(Math.max(0, Math.min(100, orig.y + appliedDy)) * 10) / 10,
                } as CanvasLayer;
              }),
            };
          });
        };

        const handleUp = () => {
          setDragTarget(null);
          setSnapGuides([]);
          if (wasAlreadyInMultiGroup && !didMove) {
            onChangeConfig((prev) => toggleLayerSelection(prev, layer.id, false));
          }
          window.removeEventListener('pointermove', handleMove);
          window.removeEventListener('pointerup', handleUp);
        };

        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
      };

    // 2b. Direct Corner/Edge Resize for Canvas Text Layers with Smart Snapping
    const startResizeTextLayer =
      (layer: TextLayer, dir: 'nw' | 'ne' | 'sw' | 'se' | 'w' | 'e') =>
      (e: React.PointerEvent) => {
        if (!onChangeConfig || e.button !== 0 || layer.locked) return;
        e.preventDefault();
        e.stopPropagation();

        const artEl = artboardLocalRef.current;
        const artRect = artEl?.getBoundingClientRect();
        const artW = Math.max(200, artRect?.width || 560);
        const startX = e.clientX;
        const startY = e.clientY;
        const initFontSize = layer.fontSizePx;
        const initWidthPct = layer.widthPct;
        const scaleFactor = Math.max(0.25, layer.scale || 1);

        const layerNode = artEl?.querySelector<HTMLElement>(`[data-layer-id="${layer.id}"]`) || null;
        const targets = collectArtboardSnapTargets(artEl, layer.id);
        const initBox = measureLayerBoxPct(artEl, layerNode);
        const initHalfH = initBox ? initBox.halfH : 6;

        setIsResizing(true);
        setDragTarget(layer.id);
        onChangeConfig((prev) => ({
          ...prev,
          activeLayerId: layer.id,
          selectedLayerIds: [layer.id],
        }));

        const handleMove = (mv: PointerEvent) => {
          const dx = mv.clientX - startX;
          const dy = mv.clientY - startY;

          if (dir === 'w' || dir === 'e') {
            const signedDx = dir === 'e' ? dx : -dx;
            const deltaW = (signedDx / artW) * 200;
            let nextWidth = Math.max(12, Math.min(100, initWidthPct + deltaW));

            const rawHalfW = (nextWidth * scaleFactor) / 2;
            const movingEdge = dir === 'e' ? layer.x + rawHalfW : layer.x - rawHalfW;
            const edgeSnap = computeEdgeResizeSnap(movingEdge, targets.xTargets, 1.35, mv.altKey);
            if (edgeSnap.guide) {
              const snappedHalfW = Math.abs(edgeSnap.pos - layer.x);
              const candidateWidth = (snappedHalfW * 2) / scaleFactor;
              if (candidateWidth >= 12 && candidateWidth <= 100) {
                nextWidth = candidateWidth;
              }
            }

            const finalWidth = Math.round(nextWidth * 10) / 10;
            const finalHalfW = (finalWidth * scaleFactor) / 2;
            const boxGuides = findAlignedGuidesForBox(
              {
                left: layer.x - finalHalfW,
                cx: layer.x,
                right: layer.x + finalHalfW,
                top: layer.y - initHalfH,
                cy: layer.y,
                bottom: layer.y + initHalfH,
              },
              targets.xTargets,
              targets.yTargets,
              0.45
            );
            setSnapGuides(edgeSnap.guide ? [edgeSnap.guide, ...boxGuides.filter((g) => Math.abs(g.pos - edgeSnap.guide!.pos) > 0.25 || g.axis !== edgeSnap.guide!.axis)] : boxGuides);

            onChangeConfig((prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === layer.id ? ({ ...l, widthPct: finalWidth } as CanvasLayer) : l
              ),
            }));
          } else {
            const signedDx = dir.includes('e') ? dx : -dx;
            const signedDy = dir.includes('s') ? dy : -dy;
            const normScale = 560 / artW;
            const fontDelta = (signedDx * 0.55 + signedDy * 0.55) * normScale * 0.45;
            const nextFontSize = Math.round(Math.max(10, Math.min(160, initFontSize + fontDelta)));

            const halfW = (initWidthPct * scaleFactor) / 2;
            const estHalfH = initHalfH * (nextFontSize / Math.max(10, initFontSize));
            const guides = mv.altKey
              ? []
              : findAlignedGuidesForBox(
                  {
                    left: layer.x - halfW,
                    cx: layer.x,
                    right: layer.x + halfW,
                    top: layer.y - estHalfH,
                    cy: layer.y,
                    bottom: layer.y + estHalfH,
                  },
                  targets.xTargets,
                  targets.yTargets,
                  0.6
                );
            setSnapGuides(guides);

            onChangeConfig((prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === layer.id ? ({ ...l, fontSizePx: nextFontSize } as CanvasLayer) : l
              ),
            }));
          }
        };

        const handleUp = () => {
          setIsResizing(false);
          setDragTarget(null);
          setSnapGuides([]);
          window.removeEventListener('pointermove', handleMove);
          window.removeEventListener('pointerup', handleUp);
        };

        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
      };

    // 2c. Direct Corner/Edge Resize for Image Layers with Smart Snapping
    const startResizeImageLayer =
      (layer: ImageLayer, dir: 'nw' | 'ne' | 'sw' | 'se' | 'w' | 'e') =>
      (e: React.PointerEvent) => {
        if (!onChangeConfig || e.button !== 0 || layer.locked) return;
        e.preventDefault();
        e.stopPropagation();

        const artEl = artboardLocalRef.current;
        const artRect = artEl?.getBoundingClientRect();
        const artW = Math.max(1, artRect?.width || 560);
        const artH = Math.max(1, artRect?.height || 740);
        const startX = e.clientX;
        const startY = e.clientY;
        const scaleFactor = Math.max(0.25, layer.scale || 1);

        const layerNode = artEl?.querySelector<HTMLElement>(`[data-layer-id="${layer.id}"]`) || null;
        const targets = collectArtboardSnapTargets(artEl, layer.id);
        const initBox = measureLayerBoxPct(artEl, layerNode);

        const initLeft = initBox ? initBox.left : layer.x - (layer.widthPct * scaleFactor) / 2;
        const initRight = initBox ? initBox.right : layer.x + (layer.widthPct * scaleFactor) / 2;
        const initTop = initBox ? initBox.top : layer.y - 15;
        const initBottom = initBox ? initBox.bottom : layer.y + 15;
        const initVisW = Math.max(4, initRight - initLeft);
        const initVisH = Math.max(4, initBottom - initTop);
        const heightOverWidth = initVisH / initVisW;

        setIsResizing(true);
        setDragTarget(layer.id);
        onChangeConfig((prev) => ({
          ...prev,
          activeLayerId: layer.id,
          selectedLayerIds: [layer.id],
        }));

        const handleMove = (mv: PointerEvent) => {
          const dxPct = ((mv.clientX - startX) / artW) * 100;
          const dyPct = ((mv.clientY - startY) / artH) * 100;

          if (dir === 'e' || dir === 'w') {
            const anchorEdge = dir === 'e' ? initLeft : initRight;
            const rawMovingEdge = dir === 'e' ? initRight + dxPct : initLeft + dxPct;
            const snap = computeEdgeResizeSnap(rawMovingEdge, targets.xTargets, 1.35, mv.altKey);
            const minVisW = 8 * scaleFactor;
            const maxVisW = 100 * scaleFactor;
            const rawVisW = dir === 'e' ? snap.pos - anchorEdge : anchorEdge - snap.pos;
            const clampedVisW = Math.max(minVisW, Math.min(maxVisW, rawVisW));
            const newWidthPct = Math.round((clampedVisW / scaleFactor) * 10) / 10;
            const finalVisW = newWidthPct * scaleFactor;
            const finalVisH = finalVisW * heightOverWidth;
            const newX =
              Math.round(
                (dir === 'e' ? anchorEdge + finalVisW / 2 : anchorEdge - finalVisW / 2) * 10
              ) / 10;

            const boxGuides = findAlignedGuidesForBox(
              {
                left: newX - finalVisW / 2,
                cx: newX,
                right: newX + finalVisW / 2,
                top: layer.y - finalVisH / 2,
                cy: layer.y,
                bottom: layer.y + finalVisH / 2,
              },
              targets.xTargets,
              targets.yTargets,
              0.45
            );
            setSnapGuides(
              snap.guide
                ? [
                    snap.guide,
                    ...boxGuides.filter(
                      (g) => g.axis !== snap.guide!.axis || Math.abs(g.pos - snap.guide!.pos) > 0.25
                    ),
                  ]
                : boxGuides
            );

            onChangeConfig((prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === layer.id ? ({ ...l, widthPct: newWidthPct, x: newX } as CanvasLayer) : l
              ),
            }));
          } else {
            const anchorX = dir.includes('e') ? initLeft : initRight;
            const anchorY = dir.includes('s') ? initTop : initBottom;
            const sdx = dir.includes('e') ? dxPct : -dxPct;
            const sdy = dir.includes('s') ? dyPct : -dyPct;
            const equivDx = sdy / Math.max(0.15, heightOverWidth);
            const deltaVisW = Math.abs(sdx) >= Math.abs(equivDx) ? sdx : equivDx;

            const minVisW = 8 * scaleFactor;
            const maxVisW = 100 * scaleFactor;
            let visW = Math.max(minVisW, Math.min(maxVisW, initVisW + deltaVisW));
            let visH = visW * heightOverWidth;

            const rawEdgeX = dir.includes('e') ? anchorX + visW : anchorX - visW;
            const rawEdgeY = dir.includes('s') ? anchorY + visH : anchorY - visH;

            const xSnap = computeEdgeResizeSnap(rawEdgeX, targets.xTargets, 1.35, mv.altKey);
            const ySnap = computeEdgeResizeSnap(rawEdgeY, targets.yTargets, 1.35, mv.altKey);

            if (xSnap.guide && (!ySnap.guide || Math.abs(xSnap.pos - rawEdgeX) <= Math.abs(ySnap.pos - rawEdgeY))) {
              const candVisW = dir.includes('e') ? xSnap.pos - anchorX : anchorX - xSnap.pos;
              if (candVisW >= minVisW && candVisW <= maxVisW) {
                visW = candVisW;
                visH = visW * heightOverWidth;
              }
            } else if (ySnap.guide) {
              const candVisH = dir.includes('s') ? ySnap.pos - anchorY : anchorY - ySnap.pos;
              const candVisW = candVisH / Math.max(0.15, heightOverWidth);
              if (candVisW >= minVisW && candVisW <= maxVisW) {
                visW = candVisW;
                visH = candVisH;
              }
            }

            const newWidthPct = Math.round((visW / scaleFactor) * 10) / 10;
            const finalVisW = newWidthPct * scaleFactor;
            const finalVisH = finalVisW * heightOverWidth;
            const newX =
              Math.round(
                (dir.includes('e') ? anchorX + finalVisW / 2 : anchorX - finalVisW / 2) * 10
              ) / 10;
            const newY =
              Math.round(
                (dir.includes('s') ? anchorY + finalVisH / 2 : anchorY - finalVisH / 2) * 10
              ) / 10;

            const guides = findAlignedGuidesForBox(
              {
                left: newX - finalVisW / 2,
                cx: newX,
                right: newX + finalVisW / 2,
                top: newY - finalVisH / 2,
                cy: newY,
                bottom: newY + finalVisH / 2,
              },
              targets.xTargets,
              targets.yTargets,
              0.45
            );
            setSnapGuides(guides);

            onChangeConfig((prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === layer.id
                  ? ({ ...l, widthPct: newWidthPct, x: newX, y: newY } as CanvasLayer)
                  : l
              ),
            }));
          }
        };

        const handleUp = () => {
          setIsResizing(false);
          setDragTarget(null);
          setSnapGuides([]);
          window.removeEventListener('pointermove', handleMove);
          window.removeEventListener('pointerup', handleUp);
        };

        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
      };

    // 3. Direct Free Drag for Calendar Frame (Respects Lock, Multi-Select & Smart Snapping)
    const startDragCalendar = (calLayer: CanvasLayer) => (e: React.PointerEvent) => {
      if (!onChangeConfig || (e.pointerType === 'mouse' && e.button !== 0) || calLayer.locked) return;
      if ((e.target as HTMLElement).closest('.resize-handle, .no-export-btn')) return;
      e.preventDefault();
      e.stopPropagation();

      const isMultiMod = e.shiftKey || e.metaKey || e.ctrlKey;
      if (isMultiMod) {
        onChangeConfig((prev) => toggleLayerSelection(prev, calLayer.id, true));
        return;
      }

      const currentSelected = getEffectiveSelectedIds(config);
      const wasAlreadyInMultiGroup =
        currentSelected.length > 1 && currentSelected.includes(calLayer.id);

      if (!wasAlreadyInMultiGroup) {
        onChangeConfig((prev) => toggleLayerSelection(prev, calLayer.id, false));
      }

      const activeGroupIds = wasAlreadyInMultiGroup
        ? currentSelected.filter((id) => {
            const target = layersList.find((l) => l.id === id);
            return Boolean(target && target.visible && !target.locked && isAlignableLayer(target));
          })
        : [calLayer.id];

      const initialPosMap = new Map<string, { x: number; y: number }>();
      layersList.forEach((l) => {
        if (
          activeGroupIds.includes(l.id) &&
          (l.type === 'image' || l.type === 'text' || (l.type === 'color' && !l.fullCanvas))
        ) {
          initialPosMap.set(l.id, { x: l.x, y: l.y });
        }
      });

      const artEl = artboardLocalRef.current;
      const artRect = artEl?.getBoundingClientRect();
      const safeRect = safeBoundaryRef.current?.getBoundingClientRect();
      const frameRect = frameRef.current?.getBoundingClientRect();
      if (!safeRect || !frameRect) return;

      const artW = Math.max(1, artRect?.width || safeRect.width);
      const artH = Math.max(1, artRect?.height || safeRect.height);
      const safeLeftPct = artRect ? ((safeRect.left - artRect.left) / artW) * 100 : 0;
      const safeTopPct = artRect ? ((safeRect.top - artRect.top) / artH) * 100 : 0;
      const halfW = (frameRect.width / artW) * 50;
      const halfH = (frameRect.height / artH) * 50;
      const targets = collectArtboardSnapTargets(artEl, activeGroupIds);

      const maxLeft = Math.max(0, safeRect.width - frameRect.width);
      const maxTop = Math.max(0, safeRect.height - frameRect.height);

      const startLeftPx = frameRect.left - safeRect.left;
      const startTopPx = frameRect.top - safeRect.top;
      const startX = e.clientX;
      const startY = e.clientY;

      let didMove = false;
      setDragTarget(calLayer.id);

      const handleMove = (moveEvt: PointerEvent) => {
        if (!didMove && Math.hypot(moveEvt.clientX - startX, moveEvt.clientY - startY) > 3) {
          didMove = true;
        }
        const dx = moveEvt.clientX - startX;
        const dy = moveEvt.clientY - startY;

        let nextLeftPx = Math.max(0, Math.min(maxLeft, startLeftPx + dx));
        let nextTopPx = Math.max(0, Math.min(maxTop, startTopPx + dy));

        const candCx = safeLeftPct + (nextLeftPx / artW) * 100 + halfW;
        const candCy = safeTopPct + (nextTopPx / artH) * 100 + halfH;

        const snapped = computeDragSnap({
          candidateX: candCx,
          candidateY: candCy,
          halfW,
          halfH,
          xTargets: targets.xTargets,
          yTargets: targets.yTargets,
          bypass: moveEvt.altKey,
        });

        const snappedLeftPx = ((snapped.x - halfW - safeLeftPct) / 100) * artW;
        const snappedTopPx = ((snapped.y - halfH - safeTopPct) / 100) * artH;
        nextLeftPx = Math.max(0, Math.min(maxLeft, snappedLeftPx));
        nextTopPx = Math.max(0, Math.min(maxTop, snappedTopPx));

        setSnapGuides(snapped.guides);

        const nextCalX = maxLeft > 0 ? Math.round((nextLeftPx / maxLeft) * 1000) / 10 : 50;
        const nextCalY = maxTop > 0 ? Math.round((nextTopPx / maxTop) * 1000) / 10 : 100;

        const appliedDxPct = ((nextLeftPx - startLeftPx) / artW) * 100;
        const appliedDyPct = ((nextTopPx - startTopPx) / artH) * 100;

        onChangeConfig((prev) => ({
          ...prev,
          calendarFreePos: true,
          calendarX: nextCalX,
          calendarY: nextCalY,
          layers:
            initialPosMap.size > 0 && didMove
              ? prev.layers.map((l) => {
                  const orig = initialPosMap.get(l.id);
                  if (!orig) return l;
                  return {
                    ...l,
                    x: Math.round(Math.max(0, Math.min(100, orig.x + appliedDxPct)) * 10) / 10,
                    y: Math.round(Math.max(0, Math.min(100, orig.y + appliedDyPct)) * 10) / 10,
                  } as CanvasLayer;
                })
              : prev.layers,
        }));
      };

      const handleUp = () => {
        setDragTarget(null);
        setSnapGuides([]);
        if (wasAlreadyInMultiGroup && !didMove) {
          onChangeConfig((prev) => toggleLayerSelection(prev, calLayer.id, false));
        }
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    };

    // 4. Interactive Pointer Drag-to-Resize on the Calendar Frame (Respects Lock & Shows Guides)
    const startResize =
      (direction: ResizeDirection, isLocked: boolean) => (e: React.PointerEvent) => {
        if (!onChangeConfig || isLocked) return;
        e.preventDefault();
        e.stopPropagation();

        const startX = e.clientX;
        const startY = e.clientY;
        const startWidthPct = config.calendarWidthPercent ?? 100;
        const currentFrameH =
          frameRef.current?.getBoundingClientRect().height || safeDims.height * 0.35;
        const startHeightPct =
          config.calendarHeightMode === 'custom'
            ? config.calendarHeightPercent
            : Math.min(100, Math.max(18, (currentFrameH / Math.max(1, safeDims.height)) * 100));

        const alignX =
          config.calendarPosition === 'side-right' ? 'right' : config.calendarAlignX || 'center';
        const isTop = config.calendarPosition === 'top-band';
        const isCenterY =
          config.calendarPosition === 'center-overlay' || config.calendarPosition === 'side-right';

        const artEl = artboardLocalRef.current;
        const targets = collectArtboardSnapTargets(artEl, 'layer-calendar');

        setIsResizing(true);

        const handleMove = (moveEvt: PointerEvent) => {
          const dx = moveEvt.clientX - startX;
          const dy = moveEvt.clientY - startY;

          let newW = startWidthPct;
          let newH = startHeightPct;

          if (config.calendarFreePos) {
            if (direction.includes('e')) {
              newW = startWidthPct + (dx / Math.max(1, safeDims.width)) * 100;
            }
            if (direction.includes('w')) {
              newW = startWidthPct - (dx / Math.max(1, safeDims.width)) * 100;
            }
            if (direction.includes('n')) {
              newH = startHeightPct - (dy / Math.max(1, safeDims.height)) * 100;
            }
            if (direction.includes('s')) {
              newH = startHeightPct + (dy / Math.max(1, safeDims.height)) * 100;
            }
          } else {
            if (direction.includes('e')) {
              const factor = alignX === 'center' ? 2 : alignX === 'right' ? 0 : 1;
              newW = startWidthPct + (dx / Math.max(1, safeDims.width)) * 100 * factor;
            }
            if (direction.includes('w')) {
              const factor = alignX === 'center' ? 2 : alignX === 'left' ? 0 : 1;
              newW = startWidthPct - (dx / Math.max(1, safeDims.width)) * 100 * factor;
            }
            if (direction.includes('n')) {
              const factor = isCenterY ? 2 : isTop ? 0 : 1;
              newH = startHeightPct - (dy / Math.max(1, safeDims.height)) * 100 * factor;
            }
            if (direction.includes('s')) {
              const factor = isCenterY ? 2 : isTop ? 1 : 0;
              newH = startHeightPct + (dy / Math.max(1, safeDims.height)) * 100 * factor;
            }
          }

          const clampedW = Math.round(Math.min(100, Math.max(28, newW)));
          const clampedH = Math.round(Math.min(100, Math.max(18, newH)));

          const box = measureLayerBoxPct(artEl, frameRef.current);
          if (box && !moveEvt.altKey) {
            setSnapGuides(findAlignedGuidesForBox(box, targets.xTargets, targets.yTargets, 0.75));
          } else {
            setSnapGuides([]);
          }

          onChangeConfig((prev) => ({
            ...prev,
            calendarWidthPercent:
              direction.includes('e') || direction.includes('w')
                ? clampedW
                : prev.calendarWidthPercent,
            calendarHeightMode:
              direction.includes('n') || direction.includes('s') ? 'custom' : prev.calendarHeightMode,
            calendarHeightPercent:
              direction.includes('n') || direction.includes('s')
                ? clampedH
                : prev.calendarHeightPercent,
          }));
        };

        const handleUp = () => {
          setIsResizing(false);
          setSnapGuides([]);
          window.removeEventListener('pointermove', handleMove);
          window.removeEventListener('pointerup', handleUp);
        };

        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
      };

    // ATOMIC MONTH GROUP
    const renderAtomicMonthGroup = (data: MonthData) => {
      return (
        <div
          key={data.monthIndex}
          lang={config.locale || 'en-US'}
          className="atomic-month-group flex flex-col justify-start select-none w-full min-w-0"
          style={{
            fontFamily: config.fontBody,
            paddingLeft: `${layoutMetrics.cellPadX}px`,
            paddingRight: `${layoutMetrics.cellPadX}px`,
          }}
        >
          <div
            className={`font-bold text-center mb-1 pb-0.5 border-b border-current/20 ${trackingClass} whitespace-nowrap`}
            style={{
              fontFamily: config.fontHeading,
              color: monthTitleColor,
              fontSize: `${layoutMetrics.monthTitleFontPx}px`,
              lineHeight: 1.2,
              ...textShadowStyle,
            }}
          >
            {data.monthName.toLocaleUpperCase(config.locale || 'en-US')}
          </div>

          {config.showWeekdays && (
            <div
              className="grid grid-cols-7 text-center font-semibold mb-0.5 uppercase opacity-90"
              style={{
                color: weekdayHeaderColor,
                fontSize: `${layoutMetrics.weekdayFontPx}px`,
                lineHeight: 1.2,
                ...textShadowStyle,
              }}
            >
              {data.weekdayHeaders.map((dh, i) => (
                <span key={i} className="py-0.5">
                  {dh}
                </span>
              ))}
            </div>
          )}

          <div
            className="grid grid-cols-7 text-center font-medium font-mono tabular-nums leading-none"
            style={{
              fontSize: `${layoutMetrics.dayFontPx}px`,
              rowGap: `${layoutMetrics.dayRowGapPx}px`,
              ...textShadowStyle,
            }}
          >
            {data.weeks.flatMap((week, wIdx) =>
              week.map((cell, cIdx) => {
                if (cell.day === null) {
                  return <span key={`empty-${wIdx}-${cIdx}`} className="py-0.5" />;
                }

                const special = cell.specialDate;
                const cellColor = cell.isWeekend ? weekendColor : dayNumberColor;

                return (
                  <span
                    key={cell.dateKey}
                    className={`relative py-0.5 flex items-center justify-center ${
                      cell.isWeekend ? 'opacity-95' : 'opacity-100'
                    } ${special ? 'font-bold' : ''}`}
                    style={{ color: special?.color || cellColor }}
                  >
                    {cell.day}
                    {special && (
                      <span
                        className="absolute -top-1 right-0"
                        style={{
                          fontSize: `${Math.max(5, layoutMetrics.dayFontPx * 0.65)}px`,
                          color: special.color || config.accentColor,
                        }}
                        title={special.label}
                      >
                        {special.type === 'heart' ? '♥' : special.type === 'star' ? '★' : '•'}
                      </span>
                    )}
                  </span>
                );
              })
            )}
          </div>
        </div>
      );
    };

    const renderHeaderBanner = () => {
      if (!config.mainTitle && !config.showYearBadge && !config.subtitle) return null;
      return (
        <div className="poster-header-banner text-center mb-1 select-none w-full min-w-0 shrink-0">
          {config.showYearBadge && (() => {
            const bStyle = config.yearBadgeStyle || 'pill';
            return (
              <div className="group/badge relative inline-flex items-center justify-center mb-0.5">
                <div
                  onPointerDown={(e) => {
                    if (onChangeConfig) e.stopPropagation();
                  }}
                  onClick={(e) => {
                    if (!onChangeConfig) return;
                    e.stopPropagation();
                    const order: Array<'pill' | 'clean' | 'minimal'> = ['pill', 'clean', 'minimal'];
                    const next = order[(order.indexOf(bStyle) + 1) % order.length];
                    onChangeConfig((prev) => ({
                      ...prev,
                      activeLayerId: 'layer-calendar',
                      selectedLayerIds: ['layer-calendar'],
                      yearBadgeStyle: next,
                    }));
                  }}
                  title={onChangeConfig ? 'Click to switch 2027 badge style' : undefined}
                  className={`inline-flex items-center gap-1.5 font-semibold tracking-widest uppercase transition-all ${
                    onChangeConfig ? 'cursor-pointer hover:ring-1 hover:ring-amber-400/70' : ''
                  } ${
                    bStyle === 'pill'
                      ? 'px-2.5 py-0.5 rounded-full border border-current/25'
                      : bStyle === 'clean'
                      ? 'px-2.5 py-0.5 rounded border border-current/35'
                      : 'px-1 py-0'
                  }`}
                  style={{
                    color: config.accentColor,
                    fontSize: `${layoutMetrics.badgeFontPx}px`,
                    ...textShadowStyle,
                  }}
                >
                  {bStyle === 'pill' ? (
                    <>
                      <span>✦</span>
                      <span>2027</span>
                      <span>✦</span>
                    </>
                  ) : (
                    <span>2027</span>
                  )}
                </div>
                {onChangeConfig && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangeConfig((prev) => ({ ...prev, showYearBadge: false }));
                    }}
                    title="Hide 2027 Year Badge"
                    className="no-export ml-1 opacity-0 group-hover/badge:opacity-100 pointer-events-auto px-1.5 py-0.5 rounded-full bg-neutral-950/90 hover:bg-red-900 border border-amber-500/50 text-neutral-200 text-[9px] leading-none shadow transition-opacity"
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })()}
          {config.mainTitle && (
            <h2
              className={`font-bold uppercase leading-tight ${trackingClass} truncate px-1`}
              style={{
                fontFamily: config.fontHeading,
                color: titleColor,
                fontSize: `${layoutMetrics.titleFontPx}px`,
                ...textShadowStyle,
              }}
            >
              {config.mainTitle}
            </h2>
          )}
          {config.subtitle && (
            <p
              className="opacity-85 uppercase tracking-widest mt-0.5 truncate px-1"
              style={{
                fontFamily: config.fontBody,
                color: titleColor,
                fontSize: `${layoutMetrics.subtitleFontPx}px`,
                ...textShadowStyle,
              }}
            >
              {config.subtitle}
            </p>
          )}
        </div>
      );
    };

    const renderFooterQuote = () => {
      if (!config.footerQuote) return null;
      return (
        <div
          className="poster-footer-quote text-center opacity-80 uppercase tracking-widest pt-1 border-t border-current/20 mt-1 truncate px-1 shrink-0"
          style={{
            fontFamily: config.fontBody,
            color: titleColor,
            fontSize: `${layoutMetrics.footerFontPx}px`,
            ...textShadowStyle,
          }}
        >
          {config.footerQuote}
        </div>
      );
    };

    const getZoneStyleProps = () => {
      if (config.zoneStyle === 'blur') {
        return {
          backdropFilter: `blur(${config.blurIntensity}px)`,
          WebkitBackdropFilter: `blur(${config.blurIntensity}px)`,
          backgroundColor: config.zoneBgColor || 'rgba(0, 0, 0, 0.45)',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.35)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
        };
      }
      if (config.zoneStyle === 'solid') {
        return {
          backgroundColor: config.zoneBgColor || config.bgColor,
          opacity: config.zoneOpacity,
          border: '1px solid rgba(255, 255, 255, 0.12)',
        };
      }
      return {
        backgroundColor: 'transparent',
        border: 'none',
      };
    };

    const getBoundaryFlexClass = () => {
      if (config.calendarFreePos) {
        return 'absolute inset-0 pointer-events-none';
      }
      let vertical = 'justify-end';
      if (config.calendarPosition === 'top-band') vertical = 'justify-start';
      else if (
        config.calendarPosition === 'center-overlay' ||
        config.calendarPosition === 'side-right'
      )
        vertical = 'justify-center';

      const effectiveAlignX =
        config.calendarPosition === 'side-right' ? 'right' : config.calendarAlignX || 'center';
      let horizontal = 'items-center';
      if (effectiveAlignX === 'left') horizontal = 'items-start';
      else if (effectiveAlignX === 'right') horizontal = 'items-end';

      return `absolute inset-0 pointer-events-none flex flex-col ${vertical} ${horizontal}`;
    };

    const effectiveWidthPct = Math.min(100, Math.max(28, config.calendarWidthPercent ?? 100));
    const effectiveHeightStyle =
      config.calendarHeightMode === 'custom'
        ? `${Math.min(100, Math.max(18, config.calendarHeightPercent ?? 38))}%`
        : 'auto';

    const freePositionStyle: React.CSSProperties = useMemo(() => {
      if (!config.calendarFreePos) return {};
      const effW = Math.min(
        safeDims.width,
        frameDims.width || safeDims.width * (effectiveWidthPct / 100)
      );
      const effH = Math.min(
        safeDims.height,
        frameDims.height ||
          safeDims.height *
            ((config.calendarHeightMode === 'custom' ? config.calendarHeightPercent : 38) / 100)
      );
      const slackW = Math.max(0, safeDims.width - effW);
      const slackH = Math.max(0, safeDims.height - effH);
      const xNorm = Math.min(100, Math.max(0, config.calendarX ?? 50)) / 100;
      const yNorm = Math.min(100, Math.max(0, config.calendarY ?? 100)) / 100;

      const leftPx = slackW * xNorm;
      const rightPx = slackW * (1 - xNorm);
      const topPx = slackH * yNorm;
      const bottomPx = slackH * (1 - yNorm);

      return {
        position: 'absolute',
        ...(xNorm <= 0.5
          ? { left: `${((leftPx / Math.max(1, safeDims.width)) * 100).toFixed(3)}%` }
          : { right: `${((rightPx / Math.max(1, safeDims.width)) * 100).toFixed(3)}%` }),
        ...(yNorm <= 0.5
          ? { top: `${((topPx / Math.max(1, safeDims.height)) * 100).toFixed(3)}%` }
          : { bottom: `${((bottomPx / Math.max(1, safeDims.height)) * 100).toFixed(3)}%` }),
      };
    }, [
      config.calendarFreePos,
      config.calendarX,
      config.calendarY,
      config.calendarHeightMode,
      config.calendarHeightPercent,
      effectiveWidthPct,
      safeDims,
      frameDims,
    ]);

    const renderFloatingToolbar = (
      layer: CanvasLayer,
      index: number,
      supportsZoom: boolean
    ) => {
      if (!onChangeConfig || isMultiSelected || config.activeLayerId !== layer.id || layer.locked) {
        return null;
      }
      const scaleVal =
        layer.type === 'image' || layer.type === 'text' ? Math.round(layer.scale * 100) : 100;
      const placeBelow = 'y' in layer && typeof layer.y === 'number' && layer.y < 14;

      return (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`no-export no-export-btn absolute ${
            placeBelow ? '-bottom-9' : '-top-9'
          } left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 bg-neutral-950/95 backdrop-blur-md border border-amber-500/50 rounded-lg px-1.5 py-1 shadow-xl whitespace-nowrap`}
        >
          {supportsZoom && (
            <>
              <button
                type="button"
                onClick={() => zoomScalableLayer(layer.id, -0.15)}
                title="Zoom Out Layer"
                className="no-export-btn px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-bold leading-none"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => zoomScalableLayer(layer.id, 0)}
                title="Reset Layer Scale"
                className="no-export-btn px-1 py-0.5 rounded bg-neutral-900 hover:bg-neutral-800 text-amber-300 text-[10px] font-mono leading-none"
              >
                {scaleVal}%
              </button>
              <button
                type="button"
                onClick={() => zoomScalableLayer(layer.id, 0.15)}
                title="Zoom In Layer"
                className="no-export-btn px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-bold leading-none"
              >
                +
              </button>
              <span className="w-px h-3 bg-neutral-700 mx-0.5" />
            </>
          )}
          {layer.type === 'image' && onRequestCrop && (
            <>
              <button
                type="button"
                onClick={() =>
                  onRequestCrop({
                    kind: 'image',
                    layerId: layer.id,
                    url: layer.url,
                    name: layer.name,
                  })
                }
                title="Crop Layer Image"
                className="no-export-btn px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 text-[10px] font-semibold leading-none"
              >
                ✂ Crop
              </button>
              <span className="w-px h-3 bg-neutral-700 mx-0.5" />
            </>
          )}
          <button
            type="button"
            disabled={index === layersList.length - 1}
            onClick={() => reorderUnifiedLayer(layer.id, 'up')}
            title="Bring Layer Forward"
            className="no-export-btn px-1 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30 text-neutral-100 text-[10px] leading-none"
          >
            ↑
          </button>
          <button
            type="button"
            disabled={index === 0}
            onClick={() => reorderUnifiedLayer(layer.id, 'down')}
            title="Send Layer Backward"
            className="no-export-btn px-1 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30 text-neutral-100 text-[10px] leading-none"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => toggleLayerLock(layer.id)}
            title="Lock Layer"
            className="no-export-btn px-1 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-amber-300 text-[10px] leading-none"
          >
            🔓
          </button>
          <button
            type="button"
            onClick={() => deleteUnifiedLayer(layer.id)}
            title="Delete Layer"
            className="no-export-btn px-1 py-0.5 rounded bg-red-950/70 hover:bg-red-800 text-red-300 text-[10px] leading-none"
          >
            ✕
          </button>
        </div>
      );
    };

    const bgLayer = layersList.find((l) => l.type === 'background');

    return (
      <div
        ref={setMergedArtboardRef}
        id="calendar-poster-artboard"
        data-poster-width-in={Number(widthIn.toFixed(2))}
        data-poster-height-in={Number(heightIn.toFixed(2))}
        className="poster-artboard group/artboard relative w-full overflow-hidden select-none transition-all duration-300 shadow-2xl"
        style={{
          aspectRatio: `${aspectRatio}`,
          backgroundColor: config.bgColor,
          color: config.textColor,
          padding: config.layout === 'framed-poster' ? `${config.framePadding}px` : 0,
        }}
      >
        {/* RENDER ALL LAYERS IN EXACT STACK ORDER (index 0 bottom -> index N top) */}
        {layersList.map((layer, index) => {
          if (!layer.visible) return null;
          const zIndex = 1 + index;

          // 1. BASE BACKGROUND PHOTO LAYER
          if (layer.type === 'background') {
            const isBgSelected = selectedIds.includes(layer.id);
            return (
              <React.Fragment key={layer.id}>
                {config.imageUrl && config.backdropFill === 'blur-image' && (
                  <div
                    className="absolute inset-0 w-full h-full bg-cover bg-center filter blur-xl scale-110 pointer-events-none"
                    style={{
                      zIndex,
                      opacity: Math.min(0.6, layer.opacity * 0.6),
                      backgroundImage: `url(${config.imageUrl})`,
                    }}
                  />
                )}
                <div
                  data-layer-id={layer.id}
                  data-layer-name={layer.name}
                  onPointerDown={startDragBackground(layer)}
                  style={{
                    zIndex,
                    opacity: layer.opacity,
                    touchAction: 'none',
                    pointerEvents: layer.locked ? 'none' : 'auto',
                  }}
                  className={`absolute inset-0 w-full h-full flex items-center justify-center overflow-hidden ${
                    onChangeConfig && config.imageUrl && !layer.locked
                      ? 'cursor-grab active:cursor-grabbing'
                      : ''
                  }`}
                >
                  {config.imageUrl ? (
                    <img
                      id="poster-bg-img"
                      src={config.imageUrl}
                      alt="Calendar Artwork"
                      crossOrigin="anonymous"
                      draggable={false}
                      className={`w-full h-full ${
                        dragTarget === layer.id
                          ? 'transition-none'
                          : 'transition-transform duration-100'
                      } ${config.imageFit === 'contain' ? 'object-contain' : 'object-cover'}`}
                      style={{
                        filter: getFilterStyle(),
                        transform: `translate(${config.imageX}%, ${config.imageY}%) scale(${config.imageScale})`,
                        transformOrigin: 'center center',
                      }}
                    />
                  ) : null}
                  {onChangeConfig && isBgSelected && !layer.locked && config.imageUrl && (
                    <div className="no-export pointer-events-none absolute inset-0 border-2 border-amber-400/70" />
                  )}
                </div>
              </React.Fragment>
            );
          }

          // 2. COLOR LAYER (SOLID OR GRADIENT, FULL CANVAS OR MOVABLE BLOCK)
          if (layer.type === 'color') {
            const bgFill =
              layer.fillType === 'gradient'
                ? `linear-gradient(${layer.gradientAngle}deg, ${layer.color}, ${layer.gradientEnd})`
                : layer.color;

            if (layer.fullCanvas) {
              return (
                <div
                  key={layer.id}
                  style={{
                    zIndex,
                    opacity: layer.opacity,
                    background: bgFill,
                  }}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />
              );
            }

            const isSelected = selectedIds.includes(layer.id);
            return (
              <div
                key={layer.id}
                data-layer-id={layer.id}
                data-layer-name={layer.name}
                onPointerDown={startDragPositionedLayer(layer)}
                style={{
                  left: `${layer.x}%`,
                  top: `${layer.y}%`,
                  width: `${layer.widthPct}%`,
                  height: `${layer.heightPct}%`,
                  zIndex,
                  transform: 'translate(-50%, -50%)',
                  touchAction: 'none',
                  pointerEvents: layer.locked ? 'none' : 'auto',
                }}
                className={`group/layer absolute select-none ${
                  onChangeConfig && !layer.locked ? 'cursor-move' : ''
                }`}
              >
                <div
                  data-layer-visual="true"
                  className="w-full h-full shadow-lg"
                  style={{
                    background: bgFill,
                    opacity: layer.opacity,
                    borderRadius: `${layer.borderRadius}px`,
                  }}
                />
                {onChangeConfig && !layer.locked && (
                  <div
                    className={`no-export pointer-events-none absolute inset-0 border-2 transition-opacity ${
                      isSelected
                        ? 'border-amber-400 opacity-100'
                        : 'border-amber-400/50 opacity-0 group-hover/layer:opacity-100'
                    }`}
                    style={{ borderRadius: `${layer.borderRadius}px` }}
                  />
                )}
                {renderFloatingToolbar(layer, index, false)}
              </div>
            );
          }

          // 3. IMAGE LAYER (MOVABLE, RESIZABLE, ZOOMABLE, LOCKABLE, OPACITY)
          if (layer.type === 'image') {
            const isSelected = selectedIds.includes(layer.id);
            const showHandles = isSelected && !isMultiSelected && config.activeLayerId === layer.id;
            return (
              <div
                key={layer.id}
                data-layer-id={layer.id}
                data-layer-name={layer.name}
                onPointerDown={startDragPositionedLayer(layer)}
                style={{
                  left: `${layer.x}%`,
                  top: `${layer.y}%`,
                  width: `${layer.widthPct}%`,
                  zIndex,
                  transform: 'translate(-50%, -50%)',
                  touchAction: 'none',
                  pointerEvents: layer.locked ? 'none' : 'auto',
                }}
                className={`group/layer absolute select-none ${
                  onChangeConfig && !layer.locked ? 'cursor-move' : ''
                }`}
              >
                <div
                  data-layer-visual="true"
                  style={{
                    transform: `scale(${layer.scale})`,
                    transformOrigin: 'center center',
                  }}
                  className={`relative w-full ${
                    dragTarget === layer.id || isResizing ? 'transition-none' : 'transition-transform duration-100'
                  }`}
                >
                  <img
                    src={layer.url}
                    alt={layer.name}
                    crossOrigin="anonymous"
                    draggable={false}
                    className="w-full h-auto block pointer-events-none select-none shadow-lg"
                    style={{
                      opacity: layer.opacity,
                      borderRadius: `${layer.borderRadius}px`,
                    }}
                  />
                  {onChangeConfig && !layer.locked && (
                    <div
                      className={`no-export pointer-events-none absolute inset-0 border-2 transition-opacity ${
                        isSelected
                          ? 'border-amber-400 opacity-100'
                          : 'border-amber-400/50 opacity-0 group-hover/layer:opacity-100'
                      }`}
                      style={{ borderRadius: `${layer.borderRadius}px` }}
                    >
                      {showHandles && (
                        <>
                          <button
                            type="button"
                            aria-label="Resize image top-left"
                            onPointerDown={startResizeImageLayer(layer, 'nw')}
                            style={{ touchAction: 'none' }}
                            className="image-resize-handle pointer-events-auto absolute -top-1.5 -left-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nwse-resize"
                          />
                          <button
                            type="button"
                            aria-label="Resize image top-right"
                            onPointerDown={startResizeImageLayer(layer, 'ne')}
                            style={{ touchAction: 'none' }}
                            className="image-resize-handle pointer-events-auto absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nesw-resize"
                          />
                          <button
                            type="button"
                            aria-label="Resize image bottom-left"
                            onPointerDown={startResizeImageLayer(layer, 'sw')}
                            style={{ touchAction: 'none' }}
                            className="image-resize-handle pointer-events-auto absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nesw-resize"
                          />
                          <button
                            type="button"
                            aria-label="Resize image bottom-right"
                            onPointerDown={startResizeImageLayer(layer, 'se')}
                            style={{ touchAction: 'none' }}
                            className="image-resize-handle pointer-events-auto absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nwse-resize"
                          />
                          <button
                            type="button"
                            aria-label="Resize image width left"
                            onPointerDown={startResizeImageLayer(layer, 'w')}
                            style={{ touchAction: 'none' }}
                            className="image-resize-handle pointer-events-auto absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-6 flex items-center justify-center cursor-ew-resize"
                          >
                            <span className="w-1 h-5 rounded-full bg-amber-400 shadow" />
                          </button>
                          <button
                            type="button"
                            aria-label="Resize image width right"
                            onPointerDown={startResizeImageLayer(layer, 'e')}
                            style={{ touchAction: 'none' }}
                            className="image-resize-handle pointer-events-auto absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-6 flex items-center justify-center cursor-ew-resize"
                          >
                            <span className="w-1 h-5 rounded-full bg-amber-400 shadow" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
                {renderFloatingToolbar(layer, index, true)}
              </div>
            );
          }

          // 4. TEXT LAYER (EDITABLE, RESIZABLE HANDLES, FONTS, DRAGGABLE, ROTATABLE, LOCKABLE)
          if (layer.type === 'text') {
            const isSelected = selectedIds.includes(layer.id);
            const isEditingInline = editingTextId === layer.id && !layer.locked;
            const showHandles = isSelected && !isMultiSelected && config.activeLayerId === layer.id && !isEditingInline;
            const scaledFontPx =
              Math.round(layer.fontSizePx * (artboardWidthApprox / 560) * 10) / 10;
            const letterSpacingCss =
              layer.letterSpacing === 'widest'
                ? '0.2em'
                : layer.letterSpacing === 'wide'
                ? '0.1em'
                : layer.letterSpacing === 'tight'
                ? '-0.03em'
                : '0em';

            return (
              <div
                key={layer.id}
                data-layer-id={layer.id}
                data-layer-name={layer.name}
                onPointerDown={startDragPositionedLayer(layer)}
                onDoubleClick={(e) => {
                  if (!onChangeConfig || layer.locked) return;
                  e.stopPropagation();
                  setEditingTextId(layer.id);
                  onChangeConfig((prev) => ({
                    ...prev,
                    activeLayerId: layer.id,
                    selectedLayerIds: [layer.id],
                  }));
                }}
                style={{
                  left: `${layer.x}%`,
                  top: `${layer.y}%`,
                  width: `${layer.widthPct}%`,
                  zIndex,
                  transform: 'translate(-50%, -50%)',
                  touchAction: 'none',
                  pointerEvents: layer.locked ? 'none' : 'auto',
                }}
                className={`group/layer absolute select-none ${
                  onChangeConfig && !layer.locked && !isEditingInline ? 'cursor-move' : ''
                }`}
              >
                <div
                  data-layer-visual="true"
                  style={{
                    transform: `scale(${layer.scale}) rotate(${layer.rotation}deg)`,
                    transformOrigin: 'center center',
                    opacity: layer.opacity,
                    backgroundColor: layer.bgColor === 'transparent' ? 'transparent' : layer.bgColor,
                    borderRadius: `${layer.borderRadius}px`,
                  }}
                  className={`relative w-full px-3 py-1.5 ${
                    dragTarget === layer.id || isResizing
                      ? 'transition-none'
                      : 'transition-transform duration-100'
                  }`}
                >
                  {isEditingInline && onChangeConfig ? (
                    <textarea
                      autoFocus
                      rows={Math.max(1, (layer.text || '').split('\n').length)}
                      value={layer.text}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          layers: prev.layers.map((l) =>
                            l.id === layer.id
                              ? ({ ...l, text: e.target.value } as CanvasLayer)
                              : l
                          ),
                        }))
                      }
                      onBlur={() => setEditingTextId(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          setEditingTextId(null);
                        }
                      }}
                      className="no-export-btn w-full bg-transparent outline-none resize-none overflow-hidden leading-tight border border-amber-400/70 rounded px-1"
                      style={{
                        fontFamily: layer.fontFamily,
                        fontSize: `${scaledFontPx}px`,
                        color: layer.color,
                        fontWeight: layer.fontWeight === 'bold' ? 700 : 400,
                        fontStyle: layer.italic ? 'italic' : 'normal',
                        textTransform: layer.uppercase ? 'uppercase' : 'none',
                        textAlign: layer.textAlign,
                        letterSpacing: letterSpacingCss,
                        textShadow: layer.shadowEnabled
                          ? '0 2px 6px rgba(0,0,0,0.75), 0 0 12px rgba(0,0,0,0.4)'
                          : 'none',
                      }}
                    />
                  ) : (
                    <div
                      className="whitespace-pre-wrap break-words leading-tight"
                      style={{
                        fontFamily: layer.fontFamily,
                        fontSize: `${scaledFontPx}px`,
                        color: layer.color,
                        fontWeight: layer.fontWeight === 'bold' ? 700 : 400,
                        fontStyle: layer.italic ? 'italic' : 'normal',
                        textTransform: layer.uppercase ? 'uppercase' : 'none',
                        textAlign: layer.textAlign,
                        letterSpacing: letterSpacingCss,
                        textShadow: layer.shadowEnabled
                          ? '0 2px 6px rgba(0,0,0,0.75), 0 0 12px rgba(0,0,0,0.4)'
                          : 'none',
                      }}
                    >
                      {layer.text || ' '}
                    </div>
                  )}

                  {onChangeConfig && !layer.locked && (
                    <div
                      className={`no-export pointer-events-none absolute inset-0 border-2 border-dashed transition-opacity ${
                        isSelected
                          ? 'border-amber-400 opacity-100'
                          : 'border-amber-400/50 opacity-0 group-hover/layer:opacity-100'
                      }`}
                      style={{ borderRadius: `${layer.borderRadius}px` }}
                    >
                      {showHandles && (
                        <>
                          {/* 4 Corner Handles for Direct Font Size Scaling */}
                          <button
                            type="button"
                            aria-label="Resize text size top-left"
                            onPointerDown={startResizeTextLayer(layer, 'nw')}
                            style={{ touchAction: 'none' }}
                            className="text-resize-handle pointer-events-auto absolute -top-1.5 -left-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nwse-resize"
                          />
                          <button
                            type="button"
                            aria-label="Resize text size top-right"
                            onPointerDown={startResizeTextLayer(layer, 'ne')}
                            style={{ touchAction: 'none' }}
                            className="text-resize-handle pointer-events-auto absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nesw-resize"
                          />
                          <button
                            type="button"
                            aria-label="Resize text size bottom-left"
                            onPointerDown={startResizeTextLayer(layer, 'sw')}
                            style={{ touchAction: 'none' }}
                            className="text-resize-handle pointer-events-auto absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nesw-resize"
                          />
                          <button
                            type="button"
                            aria-label="Resize text size bottom-right"
                            onPointerDown={startResizeTextLayer(layer, 'se')}
                            style={{ touchAction: 'none' }}
                            className="text-resize-handle pointer-events-auto absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nwse-resize"
                          />
                          {/* 2 Side Handles for Wrapping Width */}
                          <button
                            type="button"
                            aria-label="Resize text box width left"
                            onPointerDown={startResizeTextLayer(layer, 'w')}
                            style={{ touchAction: 'none' }}
                            className="text-resize-handle pointer-events-auto absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-6 flex items-center justify-center cursor-ew-resize"
                          >
                            <span className="w-1 h-5 rounded-full bg-amber-400 shadow" />
                          </button>
                          <button
                            type="button"
                            aria-label="Resize text box width right"
                            onPointerDown={startResizeTextLayer(layer, 'e')}
                            style={{ touchAction: 'none' }}
                            className="text-resize-handle pointer-events-auto absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-6 flex items-center justify-center cursor-ew-resize"
                          >
                            <span className="w-1 h-5 rounded-full bg-amber-400 shadow" />
                          </button>
                          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-neutral-950/90 border border-neutral-800 text-[9px] text-amber-300 font-mono whitespace-nowrap shadow">
                            {layer.fontSizePx}px · Double-click to edit
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
                {!isEditingInline && renderFloatingToolbar(layer, index, true)}
              </div>
            );
          }

          // 5. CALENDAR / MONTHS LAYER (RESIZABLE, DRAGGABLE, LOCKABLE, VISIBILITY & OPACITY)
          if (layer.type === 'calendar') {
            return (
              <div
                key={layer.id}
                ref={safeBoundaryRef}
                className={getBoundaryFlexClass()}
                style={{ zIndex }}
              >
                <div
                  ref={frameRef}
                  data-layer-id={layer.id}
                  data-layer-name={layer.name}
                  onPointerDown={startDragCalendar(layer)}
                  className={`group relative flex flex-col justify-between overflow-hidden ${
                    layer.locked
                      ? 'pointer-events-none cursor-default'
                      : onChangeConfig
                      ? 'pointer-events-auto cursor-move'
                      : 'pointer-events-auto'
                  } ${
                    isResizing || dragTarget === layer.id
                      ? 'transition-none'
                      : 'transition-all duration-150'
                  }`}
                  style={{
                    width: `${effectiveWidthPct}%`,
                    height: effectiveHeightStyle,
                    maxWidth: '100%',
                    maxHeight: '100%',
                    opacity: layer.opacity,
                    touchAction: 'none',
                    padding: `${layoutMetrics.framePad}px`,
                    ...getZoneStyleProps(),
                    borderRadius: `${config.borderRadius}px`,
                    ...freePositionStyle,
                  }}
                >
                  {renderHeaderBanner()}

                  <div
                    className="grid items-start justify-items-stretch w-full my-auto"
                    style={{
                      gridTemplateColumns: `repeat(${layoutMetrics.cols}, minmax(0, 1fr))`,
                      columnGap: `${layoutMetrics.gapX}px`,
                      rowGap: `${layoutMetrics.gapY}px`,
                    }}
                  >
                    {monthsData.map((m) => renderAtomicMonthGroup(m))}
                  </div>

                  {renderFooterQuote()}

                  {onChangeConfig && !layer.locked && (
                    <div
                      className={`no-export pointer-events-none absolute inset-0 rounded-[inherit] border-2 transition-opacity ${
                        isResizing || dragTarget === layer.id || selectedIds.includes(layer.id)
                          ? 'border-amber-400 opacity-100'
                          : 'border-amber-400/40 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <div className="pointer-events-auto absolute top-1.5 left-1.5 flex items-center gap-1">
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onChangeConfig((prev) => ({
                              ...prev,
                              zoneStyle: prev.zoneStyle === 'overlay' ? 'blur' : 'overlay',
                              textShadowEnabled:
                                prev.zoneStyle !== 'overlay' ? true : prev.textShadowEnabled,
                            }));
                          }}
                          title="Toggle Calendar Glass / Transparent Background"
                          className="px-1.5 py-0.5 rounded bg-neutral-950/90 hover:bg-neutral-800 border border-amber-500/40 text-[9px] font-semibold tracking-wide text-amber-300 shadow"
                        >
                          {config.zoneStyle === 'overlay' ? 'BG: Transparent' : 'BG: Glass'}
                        </button>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onChangeConfig((prev) => ({
                              ...prev,
                              showYearBadge: !prev.showYearBadge,
                            }));
                          }}
                          title="Toggle 2027 Year Badge"
                          className="px-1.5 py-0.5 rounded bg-neutral-950/90 hover:bg-neutral-800 border border-neutral-700 text-[9px] font-semibold tracking-wide text-neutral-200 shadow"
                        >
                          {config.showYearBadge ? '2027: On' : '2027: Off'}
                        </button>
                      </div>
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-neutral-950/85 border border-amber-500/40 text-[9px] font-semibold uppercase tracking-wider text-amber-300 shadow">
                        Drag to Move
                      </span>

                      <button
                        type="button"
                        aria-label="Resize top edge"
                        onPointerDown={startResize('n', layer.locked)}
                        style={{ touchAction: 'none' }}
                        className="resize-handle pointer-events-auto absolute -top-1 left-1/2 -translate-x-1/2 w-12 h-2.5 flex items-center justify-center cursor-ns-resize"
                      >
                        <span className="w-8 h-1 rounded-full bg-amber-400 shadow-sm" />
                      </button>
                      <button
                        type="button"
                        aria-label="Resize bottom edge"
                        onPointerDown={startResize('s', layer.locked)}
                        style={{ touchAction: 'none' }}
                        className="resize-handle pointer-events-auto absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-2.5 flex items-center justify-center cursor-ns-resize"
                      >
                        <span className="w-8 h-1 rounded-full bg-amber-400 shadow-sm" />
                      </button>
                      <button
                        type="button"
                        aria-label="Resize left edge"
                        onPointerDown={startResize('w', layer.locked)}
                        style={{ touchAction: 'none' }}
                        className="resize-handle pointer-events-auto absolute top-1/2 -left-1 -translate-y-1/2 h-12 w-2.5 flex items-center justify-center cursor-ew-resize"
                      >
                        <span className="h-8 w-1 rounded-full bg-amber-400 shadow-sm" />
                      </button>
                      <button
                        type="button"
                        aria-label="Resize right edge"
                        onPointerDown={startResize('e', layer.locked)}
                        style={{ touchAction: 'none' }}
                        className="resize-handle pointer-events-auto absolute top-1/2 -right-1 -translate-y-1/2 h-12 w-2.5 flex items-center justify-center cursor-ew-resize"
                      >
                        <span className="h-8 w-1 rounded-full bg-amber-400 shadow-sm" />
                      </button>

                      <button
                        type="button"
                        aria-label="Resize top-left corner"
                        onPointerDown={startResize('nw', layer.locked)}
                        style={{ touchAction: 'none' }}
                        className="resize-handle pointer-events-auto absolute -top-1 -left-1 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nwse-resize"
                      />
                      <button
                        type="button"
                        aria-label="Resize top-right corner"
                        onPointerDown={startResize('ne', layer.locked)}
                        style={{ touchAction: 'none' }}
                        className="resize-handle pointer-events-auto absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nesw-resize"
                      />
                      <button
                        type="button"
                        aria-label="Resize bottom-left corner"
                        onPointerDown={startResize('sw', layer.locked)}
                        style={{ touchAction: 'none' }}
                        className="resize-handle pointer-events-auto absolute -bottom-1 -left-1 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nesw-resize"
                      />
                      <button
                        type="button"
                        aria-label="Resize bottom-right corner"
                        onPointerDown={startResize('se', layer.locked)}
                        style={{ touchAction: 'none' }}
                        className="resize-handle pointer-events-auto absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 shadow cursor-nwse-resize"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          }

          return null;
        })}

        {/* FLOATING BACKGROUND ZOOM CONTROLS (.no-export) */}
        {onChangeConfig && bgLayer && bgLayer.visible && config.imageUrl && !bgLayer.locked && (
          <div
            className={`no-export absolute top-2.5 left-2.5 z-50 flex items-center gap-1 bg-neutral-950/85 backdrop-blur-md border border-neutral-700/80 rounded-lg px-1.5 py-1 shadow-xl transition-opacity ${
              config.activeLayerId === bgLayer.id || dragTarget === bgLayer.id
                ? 'opacity-100'
                : 'opacity-0 group-hover/artboard:opacity-100'
            }`}
          >
            <span className="text-[9px] uppercase tracking-wider text-neutral-400 font-semibold px-1">
              BG
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() =>
                onChangeConfig((prev) => ({
                  ...prev,
                  activeLayerId: bgLayer.id,
                  selectedLayerIds: [bgLayer.id],
                  imageScale: Math.max(0.3, Math.round((prev.imageScale - 0.15) * 100) / 100),
                }))
              }
              title="Zoom Out Background"
              className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold leading-none"
            >
              −
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() =>
                onChangeConfig((prev) => ({
                  ...prev,
                  activeLayerId: bgLayer.id,
                  selectedLayerIds: [bgLayer.id],
                  imageScale: 1,
                  imageX: 0,
                  imageY: 0,
                }))
              }
              title="Reset Background Zoom & Pan"
              className="px-1.5 py-0.5 rounded bg-neutral-900 hover:bg-neutral-800 text-amber-300 text-[10px] font-mono leading-none"
            >
              {Math.round(config.imageScale * 100)}%
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() =>
                onChangeConfig((prev) => ({
                  ...prev,
                  activeLayerId: bgLayer.id,
                  selectedLayerIds: [bgLayer.id],
                  imageScale: Math.min(4.0, Math.round((prev.imageScale + 0.15) * 100) / 100),
                }))
              }
              title="Zoom In Background"
              className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold leading-none"
            >
              +
            </button>
            {onRequestCrop && (
              <>
                <span className="w-px h-3 bg-neutral-700 mx-0.5" />
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onRequestCrop({ kind: 'background' })}
                  title="Crop Base Background Photo"
                  className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 text-[10px] font-semibold leading-none"
                >
                  ✂ Crop
                </button>
              </>
            )}
          </div>
        )}

        {/* SMART SNAPPING GUIDE LINES OVERLAY (.no-export) */}
        {snapGuides.length > 0 && (
          <div className="no-export pointer-events-none absolute inset-0 z-[85]">
            {snapGuides.map((g, idx) => {
              const colorClass =
                g.kind === 'safe'
                  ? 'bg-sky-400'
                  : g.kind === 'center'
                  ? 'bg-rose-500'
                  : 'bg-fuchsia-400';
              const tagBgClass =
                g.kind === 'safe'
                  ? 'bg-sky-500 text-neutral-950'
                  : g.kind === 'center'
                  ? 'bg-rose-500 text-white'
                  : 'bg-fuchsia-500 text-neutral-950';

              return g.axis === 'x' ? (
                <div
                  key={`gx-${idx}-${g.pos}`}
                  style={{ left: `${g.pos}%` }}
                  className={`absolute inset-y-0 w-px ${colorClass} shadow-[0_0_4px_rgba(0,0,0,0.75)]`}
                >
                  <span
                    className={`absolute top-2 left-1 px-1 py-0.5 rounded text-[8px] font-mono font-bold uppercase tracking-wider whitespace-nowrap shadow ${tagBgClass}`}
                  >
                    {g.label || `${Math.round(g.pos)}%`}
                  </span>
                </div>
              ) : (
                <div
                  key={`gy-${idx}-${g.pos}`}
                  style={{ top: `${g.pos}%` }}
                  className={`absolute inset-x-0 h-px ${colorClass} shadow-[0_0_4px_rgba(0,0,0,0.75)]`}
                >
                  <span
                    className={`absolute left-2 top-1 px-1 py-0.5 rounded text-[8px] font-mono font-bold uppercase tracking-wider whitespace-nowrap shadow ${tagBgClass}`}
                  >
                    {g.label || `${Math.round(g.pos)}%`}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* CLICK-TO-PLACE TEXT OVERLAY (.no-export) */}
        {isPlacingText && onPlaceTextAt && (
          <div
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const rect = artboardLocalRef.current?.getBoundingClientRect();
              if (!rect || rect.width <= 0 || rect.height <= 0) return;
              const xPct = Math.round(Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100)) * 10) / 10;
              const yPct = Math.round(Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100)) * 10) / 10;
              onPlaceTextAt(xPct, yPct);
            }}
            className="no-export absolute inset-0 z-[90] cursor-crosshair bg-amber-500/10 border-2 border-dashed border-amber-400 flex items-start justify-center pt-4"
          >
            <span className="px-3.5 py-1.5 rounded-full bg-neutral-950/90 border border-amber-500/70 text-amber-300 text-xs font-semibold shadow-2xl">
              Click anywhere on poster to place text layer
            </span>
          </div>
        )}
      </div>
    );
  }
);

PosterArtboard.displayName = 'PosterArtboard';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCcw, X } from 'lucide-react';

interface ImageCropModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  title?: string;
  posterAspectRatio?: number;
  onClose: () => void;
  onApplyCrop: (croppedDataUrl: string) => void;
}

interface CropRect {
  x: number; // % 0..100
  y: number; // % 0..100
  w: number; // % 1..100
  h: number; // % 1..100
}

type HandleDir = 'move' | 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se';

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  isOpen,
  imageUrl,
  title = 'Crop Image',
  posterAspectRatio = 0.75,
  onClose,
  onApplyCrop,
}) => {
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 5, y: 5, w: 90, h: 90 });
  const [aspectLock, setAspectLock] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCrop({ x: 5, y: 5, w: 90, h: 90 });
      setAspectLock(null);
      setErrorMsg(null);
    }
  }, [isOpen, imageUrl]);

  if (!isOpen || !imageUrl) return null;

  const imgRatio =
    naturalSize.w > 0 && naturalSize.h > 0 ? naturalSize.w / naturalSize.h : 1;

  const applyAspectRatioPreset = (ratio: number | null) => {
    setAspectLock(ratio);
    if (!ratio) return;
    // w% / h% * imgRatio = targetRatio => h% = w% * imgRatio / targetRatio
    setCrop((prev) => {
      const cx = prev.x + prev.w / 2;
      const cy = prev.y + prev.h / 2;
      let w = Math.min(92, prev.w);
      let h = (w * imgRatio) / ratio;
      if (h > 92) {
        h = 92;
        w = (h * ratio) / imgRatio;
      }
      w = Math.max(10, Math.min(100, w));
      h = Math.max(10, Math.min(100, h));
      const x = Math.max(0, Math.min(100 - w, cx - w / 2));
      const y = Math.max(0, Math.min(100 - h, cy - h / 2));
      return { x, y, w, h };
    });
  };

  const startDragCrop = (mode: HandleDir) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const init = { ...crop };
    const minPct = 6;

    const handleMove = (mv: PointerEvent) => {
      const dxPct = ((mv.clientX - startX) / rect.width) * 100;
      const dyPct = ((mv.clientY - startY) / rect.height) * 100;

      if (mode === 'move') {
        const nx = Math.max(0, Math.min(100 - init.w, init.x + dxPct));
        const ny = Math.max(0, Math.min(100 - init.h, init.y + dyPct));
        setCrop({ ...init, x: nx, y: ny });
        return;
      }

      let x = init.x;
      let y = init.y;
      let w = init.w;
      let h = init.h;

      if (mode.includes('e')) {
        w = Math.max(minPct, Math.min(100 - init.x, init.w + dxPct));
      }
      if (mode.includes('w')) {
        const maxDx = init.w - minPct;
        const clampedDx = Math.max(-init.x, Math.min(maxDx, dxPct));
        x = init.x + clampedDx;
        w = init.w - clampedDx;
      }
      if (mode.includes('s')) {
        h = Math.max(minPct, Math.min(100 - init.y, init.h + dyPct));
      }
      if (mode.includes('n')) {
        const maxDy = init.h - minPct;
        const clampedDy = Math.max(-init.y, Math.min(maxDy, dyPct));
        y = init.y + clampedDy;
        h = init.h - clampedDy;
      }

      if (aspectLock) {
        if (mode === 'n' || mode === 's') {
          w = (h * aspectLock) / imgRatio;
          if (x + w > 100) {
            w = 100 - x;
            h = (w * imgRatio) / aspectLock;
          }
        } else {
          h = (w * imgRatio) / aspectLock;
          if (y + h > 100) {
            h = 100 - y;
            w = (h * aspectLock) / imgRatio;
          }
          if (mode.includes('n')) {
            y = Math.max(0, init.y + init.h - h);
          }
        }
      }

      setCrop({
        x: Math.max(0, Math.min(100 - minPct, x)),
        y: Math.max(0, Math.min(100 - minPct, y)),
        w: Math.max(minPct, Math.min(100 - x, w)),
        h: Math.max(minPct, Math.min(100 - y, h)),
      });
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleConfirmCrop = async () => {
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not load image for cropping.'));
        img.src = imageUrl;
      });

      const sx = Math.round((crop.x / 100) * img.naturalWidth);
      const sy = Math.round((crop.y / 100) * img.naturalHeight);
      const sw = Math.max(10, Math.round((crop.w / 100) * img.naturalWidth));
      const sh = Math.max(10, Math.round((crop.h / 100) * img.naturalHeight));

      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const isAlphaFormat =
        imageUrl.startsWith('data:image/png') || imageUrl.startsWith('data:image/webp');
      const outputDataUrl = isAlphaFormat
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', 0.94);

      onApplyCrop(outputDataUrl);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to crop this image due to browser security restrictions.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const outW = naturalSize.w ? Math.round((crop.w / 100) * naturalSize.w) : 0;
  const outH = naturalSize.h ? Math.round((crop.h / 100) * naturalSize.h) : 0;

  return (
    <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-800 bg-neutral-950/60">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-neutral-100">{title}</h3>
            {outW > 0 && outH > 0 && (
              <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
                {outW} × {outH} px
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Aspect Ratio Presets */}
        <div className="px-5 py-2.5 border-b border-neutral-800 flex flex-wrap items-center gap-1.5 bg-neutral-950/30">
          <span className="text-[11px] text-neutral-400 mr-1">Crop Ratio:</span>
          {[
            { label: 'Free Crop', val: null },
            { label: 'Match Poster', val: posterAspectRatio },
            { label: '1:1 Square', val: 1 },
            { label: '3:4 Portrait', val: 3 / 4 },
            { label: '4:5 Portrait', val: 4 / 5 },
            { label: '2:3 Tall', val: 2 / 3 },
            { label: '16:9 Wide', val: 16 / 9 },
          ].map((p) => {
            const active =
              p.val === null
                ? aspectLock === null
                : aspectLock !== null && Math.abs(aspectLock - p.val) < 0.01;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => applyAspectRatioPreset(p.val)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                  active
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                }`}
              >
                {p.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setAspectLock(null);
              setCrop({ x: 0, y: 0, w: 100, h: 100 });
            }}
            className="ml-auto px-2.5 py-1 rounded-lg text-[11px] text-neutral-300 hover:text-amber-300 bg-neutral-900 border border-neutral-800 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Full Image
          </button>
        </div>

        {/* Interactive Crop Stage */}
        <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-neutral-950/90 min-h-[300px]">
          <div ref={stageRef} className="relative inline-block max-w-full max-h-[55vh] select-none">
            <img
              src={imageUrl}
              alt="Crop preview"
              crossOrigin="anonymous"
              draggable={false}
              onLoad={(e) =>
                setNaturalSize({
                  w: e.currentTarget.naturalWidth,
                  h: e.currentTarget.naturalHeight,
                })
              }
              className="block max-w-full max-h-[55vh] object-contain pointer-events-none"
            />

            {/* Dimmed Masks Outside Crop Box */}
            <div
              className="absolute inset-x-0 top-0 bg-black/60 pointer-events-none"
              style={{ height: `${crop.y}%` }}
            />
            <div
              className="absolute inset-x-0 bottom-0 bg-black/60 pointer-events-none"
              style={{ height: `${Math.max(0, 100 - crop.y - crop.h)}%` }}
            />
            <div
              className="absolute left-0 bg-black/60 pointer-events-none"
              style={{
                top: `${crop.y}%`,
                height: `${crop.h}%`,
                width: `${crop.x}%`,
              }}
            />
            <div
              className="absolute right-0 bg-black/60 pointer-events-none"
              style={{
                top: `${crop.y}%`,
                height: `${crop.h}%`,
                width: `${Math.max(0, 100 - crop.x - crop.w)}%`,
              }}
            />

            {/* Active Crop Box */}
            <div
              onPointerDown={startDragCrop('move')}
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.w}%`,
                height: `${crop.h}%`,
                touchAction: 'none',
              }}
              className="absolute border-2 border-amber-400 cursor-move shadow-lg"
            >
              {/* Rule of Thirds Grid */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                <div className="border-r border-b border-white/70" />
                <div className="border-r border-b border-white/70" />
                <div className="border-b border-white/70" />
                <div className="border-r border-b border-white/70" />
                <div className="border-r border-b border-white/70" />
                <div className="border-b border-white/70" />
                <div className="border-r border-white/70" />
                <div className="border-r border-white/70" />
                <div />
              </div>

              {/* 4 Corner Handles */}
              <button
                type="button"
                onPointerDown={startDragCrop('nw')}
                style={{ touchAction: 'none' }}
                className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 cursor-nwse-resize"
              />
              <button
                type="button"
                onPointerDown={startDragCrop('ne')}
                style={{ touchAction: 'none' }}
                className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 cursor-nesw-resize"
              />
              <button
                type="button"
                onPointerDown={startDragCrop('sw')}
                style={{ touchAction: 'none' }}
                className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 cursor-nesw-resize"
              />
              <button
                type="button"
                onPointerDown={startDragCrop('se')}
                style={{ touchAction: 'none' }}
                className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-amber-400 border border-neutral-950 cursor-nwse-resize"
              />

              {/* 4 Edge Handles */}
              <button
                type="button"
                onPointerDown={startDragCrop('n')}
                style={{ touchAction: 'none' }}
                className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-2.5 flex items-center justify-center cursor-ns-resize"
              >
                <span className="w-6 h-1 rounded-full bg-amber-400" />
              </button>
              <button
                type="button"
                onPointerDown={startDragCrop('s')}
                style={{ touchAction: 'none' }}
                className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-2.5 flex items-center justify-center cursor-ns-resize"
              >
                <span className="w-6 h-1 rounded-full bg-amber-400" />
              </button>
              <button
                type="button"
                onPointerDown={startDragCrop('w')}
                style={{ touchAction: 'none' }}
                className="absolute top-1/2 -left-1.5 -translate-y-1/2 h-8 w-2.5 flex items-center justify-center cursor-ew-resize"
              >
                <span className="h-6 w-1 rounded-full bg-amber-400" />
              </button>
              <button
                type="button"
                onPointerDown={startDragCrop('e')}
                style={{ touchAction: 'none' }}
                className="absolute top-1/2 -right-1.5 -translate-y-1/2 h-8 w-2.5 flex items-center justify-center cursor-ew-resize"
              >
                <span className="h-6 w-1 rounded-full bg-amber-400" />
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="px-5 py-2 bg-red-950/60 border-t border-red-500/40 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-neutral-800 bg-neutral-950/70 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleConfirmCrop}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{isProcessing ? 'Cropping...' : 'Apply Crop'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

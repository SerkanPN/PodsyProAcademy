'use client';

import React, { useState } from 'react';
import { Crop, Keyboard, RotateCcw, Save, Search, Trash2, X } from 'lucide-react';
import { UnifiedFontPicker } from '@/components/tools/shared/UnifiedFontPicker';
import { STUDIO_SHORTCUTS } from './studio-presets';
import type { SavedStudioEntry, StudioDocument } from './studio-types';
import type { StudioCopy } from './studio-copy';

interface FontModalProps {
  open: boolean;
  value: string;
  locale: 'en' | 'tr' | 'id';
  copy: StudioCopy;
  onSelect: (family: string) => void;
  onClose: () => void;
}

export function StudioFontModal({
  open,
  value,
  locale,
  copy,
  onSelect,
  onClose,
}: FontModalProps) {
  if (!open) return null;
  const systemFonts = [
    'Georgia',
    'Times New Roman',
    'Helvetica',
    'Arial',
    'Courier New',
    'Verdana',
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#151518] p-5 text-zinc-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">{copy.fontPickerTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <UnifiedFontPicker
          value={value}
          locale={locale}
          onChange={(family) => {
            onSelect(family);
            onClose();
          }}
        />

        <div className="mt-3 border-t border-zinc-800 pt-3">
          <div className="mb-1.5 text-[10px] font-semibold text-zinc-400">System Fonts</div>
          <div className="flex flex-wrap gap-1.5">
            {systemFonts.map((sf) => (
              <button
                key={sf}
                type="button"
                onClick={() => {
                  onSelect(sf);
                  onClose();
                }}
                style={{ fontFamily: sf }}
                className={`rounded-md border px-2 py-1 text-xs transition ${
                  value === sf
                    ? 'border-[#F1641E] bg-[#F1641E]/20 text-white'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {sf}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CropModalProps {
  open: boolean;
  copy: StudioCopy;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  imageUrl?: string | null;
  onApply: (next: { cropX: number; cropY: number; cropW: number; cropH: number }) => void;
  onClose: () => void;
}

export function StudioCropModal({
  open,
  copy,
  cropX,
  cropY,
  cropW,
  cropH,
  imageUrl,
  onApply,
  onClose,
}: CropModalProps) {
  const [x, setX] = useState(cropX);
  const [y, setY] = useState(cropY);
  const [w, setW] = useState(cropW);
  const [h, setH] = useState(cropH);

  React.useEffect(() => {
    if (open) {
      setX(cropX);
      setY(cropY);
      setW(cropW);
      setH(cropH);
    }
  }, [open, cropX, cropY, cropW, cropH]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#151518] p-5 text-zinc-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Crop className="h-4 w-4 text-[#F1641E]" />
            <span>{copy.cropTitle}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mx-auto mb-4 flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="Crop preview" className="h-full w-full object-contain opacity-60" />
          ) : (
            <div className="text-xs text-zinc-500">Active Poster Canvas</div>
          )}
          <div
            className="pointer-events-none absolute border-2 border-[#F1641E] bg-[#F1641E]/10"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: `${Math.min(w, 100 - x)}%`,
              height: `${Math.min(h, 100 - y)}%`,
            }}
          />
        </div>

        <div className="space-y-2.5 text-xs">
          <label className="block">
            <span className="mb-1 flex justify-between text-zinc-400">
              <span>Crop X</span>
              <span className="font-mono tabular-nums">{x}%</span>
            </span>
            <input type="range" min={0} max={80} value={x} onChange={(e) => setX(Number(e.target.value))} className="w-full accent-[#F1641E]" />
          </label>
          <label className="block">
            <span className="mb-1 flex justify-between text-zinc-400">
              <span>Crop Y</span>
              <span className="font-mono tabular-nums">{y}%</span>
            </span>
            <input type="range" min={0} max={80} value={y} onChange={(e) => setY(Number(e.target.value))} className="w-full accent-[#F1641E]" />
          </label>
          <label className="block">
            <span className="mb-1 flex justify-between text-zinc-400">
              <span>Crop Width</span>
              <span className="font-mono tabular-nums">{w}%</span>
            </span>
            <input type="range" min={20} max={100} value={w} onChange={(e) => setW(Number(e.target.value))} className="w-full accent-[#F1641E]" />
          </label>
          <label className="block">
            <span className="mb-1 flex justify-between text-zinc-400">
              <span>Crop Height</span>
              <span className="font-mono tabular-nums">{h}%</span>
            </span>
            <input type="range" min={20} max={100} value={h} onChange={(e) => setH(Number(e.target.value))} className="w-full accent-[#F1641E]" />
          </label>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setX(0);
              setY(0);
              setW(100);
              setH(100);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300">
              {copy.close}
            </button>
            <button
              type="button"
              onClick={() => {
                onApply({ cropX: x, cropY: y, cropW: w, cropH: h });
                onClose();
              }}
              className="rounded-lg bg-[#F1641E] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D95314]"
            >
              {copy.apply}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GalleryModalProps {
  open: boolean;
  copy: StudioCopy;
  entries: SavedStudioEntry[];
  onSaveCurrent: (name: string) => void;
  onLoad: (doc: StudioDocument) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
  currentName: string;
}

export function StudioGalleryModal({
  open,
  copy,
  entries,
  onSaveCurrent,
  onLoad,
  onDelete,
  onClose,
  currentName,
}: GalleryModalProps) {
  const [search, setSearch] = useState('');
  const [saveName, setSaveName] = useState(currentName);

  React.useEffect(() => {
    if (open) setSaveName(currentName);
  }, [open, currentName]);

  if (!open) return null;

  const filtered = entries.filter((e) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return e.name.toLowerCase().includes(q) || e.toolSlug.toLowerCase().includes(q);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-zinc-800 bg-[#151518] p-5 text-zinc-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">{copy.savedGallery}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          <input
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            className="min-w-[180px] flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white focus:border-[#F1641E] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onSaveCurrent(saveName.trim() || currentName)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1641E] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#D95314]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{copy.saveToGallery}</span>
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchSaved}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 pr-3 pl-8 text-xs text-white focus:border-[#F1641E] focus:outline-none"
          />
        </div>

        <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2">
          {filtered.length === 0 ? (
            <div className="col-span-full py-10 text-center text-xs text-zinc-500">
              {copy.noSaved}
            </div>
          ) : (
            filtered.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5"
              >
                <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md bg-zinc-900">
                  {entry.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={entry.thumbnail} alt={entry.name} className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-white">{entry.name}</div>
                  <div className="truncate text-[10px] text-zinc-500">
                    {entry.toolSlug} · {new Date(entry.updatedAt).toLocaleDateString()}
                  </div>
                  <div className="mt-1.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onLoad(entry.doc);
                        onClose();
                      }}
                      className="rounded bg-[#F1641E] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#D95314]"
                    >
                      {copy.load}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(entry.id)}
                      className="inline-flex items-center gap-1 rounded border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-300 hover:border-red-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{copy.delete}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function StudioShortcutsModal({
  open,
  copy,
  onClose,
}: {
  open: boolean;
  copy: StudioCopy;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#151518] p-5 text-zinc-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Keyboard className="h-4 w-4 text-[#F1641E]" />
            <span>{copy.shortcuts}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="divide-y divide-zinc-800">
          {STUDIO_SHORTCUTS.map((s) => (
            <div key={s.keys} className="flex items-center justify-between py-2 text-xs">
              <span className="text-zinc-300">{s.action}</span>
              <kbd className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-200">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

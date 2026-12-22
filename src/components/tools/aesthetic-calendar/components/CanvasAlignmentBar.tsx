import React from 'react';
import {
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  X,
} from 'lucide-react';
import { CanvasLayer, PosterConfig } from '../types/calendar';
import {
  AlignDirection,
  applySelectionAlignment,
  getEffectiveSelectedIds,
  isAlignableLayer,
} from '../utils/snapGuides';

interface CanvasAlignmentBarProps {
  config: PosterConfig;
  onChangeConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
}

export const CanvasAlignmentBar: React.FC<CanvasAlignmentBarProps> = ({
  config,
  onChangeConfig,
}) => {
  const selectedIds = getEffectiveSelectedIds(config);
  const selectedLayers = selectedIds
    .map((id) => config.layers.find((l) => l.id === id))
    .filter((l): l is CanvasLayer => Boolean(l));

  const alignableUnlocked = selectedLayers.filter(
    (l) => isAlignableLayer(l) && !l.locked && (l.type !== 'background' || Boolean(config.imageUrl))
  );
  const count = alignableUnlocked.length;
  const isMulti = count >= 2;
  const canDistribute = count >= 3;

  const singleName =
    count === 1
      ? alignableUnlocked[0].type === 'text'
        ? alignableUnlocked[0].text || alignableUnlocked[0].name
        : alignableUnlocked[0].name
      : '';

  const handleAlign = (dir: AlignDirection) => {
    if (count === 0) return;
    onChangeConfig((prev) => applySelectionAlignment(prev, dir));
  };

  const handleResetToSingle = () => {
    onChangeConfig((prev) => {
      const keepId = prev.activeLayerId || selectedIds[0] || null;
      return {
        ...prev,
        activeLayerId: keepId,
        selectedLayerIds: keepId ? [keepId] : [],
      };
    });
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 bg-neutral-900/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-neutral-800 text-xs text-neutral-300 shadow-lg">
      <div className="flex items-center gap-1.5 pr-2 border-r border-neutral-800">
        <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
          Align
        </span>
        {count === 0 ? (
          <span className="text-[11px] text-neutral-500">
            Select a layer (Shift+Click for multi)
          </span>
        ) : isMulti ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-amber-300">
              {count} Selected · Selection
            </span>
            <button
              type="button"
              onClick={handleResetToSingle}
              title="Reset to single selection"
              className="p-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-neutral-100"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <span className="text-[11px] font-medium text-neutral-200 max-w-[160px] truncate">
            {singleName} · <span className="text-amber-300">Canvas</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-1">
        {(
          [
            {
              dir: 'left' as AlignDirection,
              label: isMulti ? 'Align Left Edges of Selection' : 'Align Left to Canvas',
              Icon: AlignHorizontalJustifyStart,
            },
            {
              dir: 'center-x' as AlignDirection,
              label: isMulti ? 'Center Selection Horizontally' : 'Center Horizontally on Canvas',
              Icon: AlignHorizontalJustifyCenter,
            },
            {
              dir: 'right' as AlignDirection,
              label: isMulti ? 'Align Right Edges of Selection' : 'Align Right to Canvas',
              Icon: AlignHorizontalJustifyEnd,
            },
            {
              dir: 'top' as AlignDirection,
              label: isMulti ? 'Align Top Edges of Selection' : 'Align Top to Canvas',
              Icon: AlignVerticalJustifyStart,
            },
            {
              dir: 'center-y' as AlignDirection,
              label: isMulti ? 'Center Selection Vertically' : 'Center Vertically on Canvas',
              Icon: AlignVerticalJustifyCenter,
            },
            {
              dir: 'bottom' as AlignDirection,
              label: isMulti ? 'Align Bottom Edges of Selection' : 'Align Bottom to Canvas',
              Icon: AlignVerticalJustifyEnd,
            },
          ] as const
        ).map(({ dir, label, Icon }) => (
          <button
            key={dir}
            type="button"
            disabled={count === 0}
            onClick={() => handleAlign(dir)}
            title={count === 0 ? 'Select an unlocked alignable layer first' : label}
            aria-label={label}
            className="p-1.5 rounded-lg bg-neutral-950/90 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-500/50 text-neutral-200 hover:text-amber-300 transition-colors disabled:opacity-30 disabled:pointer-events-none"
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}

        {canDistribute && (
          <>
            <span className="w-px h-4 bg-neutral-800 mx-0.5" />
            <button
              type="button"
              onClick={() => handleAlign('distribute-x')}
              title="Distribute Horizontally Evenly"
              aria-label="Distribute Horizontally"
              className="p-1.5 rounded-lg bg-neutral-950/90 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-500/50 text-neutral-200 hover:text-amber-300 transition-colors"
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 3v18M20 3v18M9 7h6v10H9z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => handleAlign('distribute-y')}
              title="Distribute Vertically Evenly"
              aria-label="Distribute Vertically"
              className="p-1.5 rounded-lg bg-neutral-950/90 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-500/50 text-neutral-200 hover:text-amber-300 transition-colors"
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M3 4h18M3 20h18M7 9h10v6H7z" />
              </svg>
            </button>
          </>
        )}
      </div>

      {count === 1 && (
        <span className="hidden xl:inline text-[10px] text-neutral-500 pl-1.5 border-l border-neutral-800">
          Shift+Click to multi-select
        </span>
      )}
    </div>
  );
};

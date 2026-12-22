import React from 'react';
import { Pipette } from 'lucide-react';
import { useEyedropper } from './EyedropperProvider';

interface ColorPickerWithEyedropperProps {
  value: string;
  onChange: (hex: string) => void;
  fallbackHex?: string;
  showHexText?: boolean;
  disabled?: boolean;
}

export const ColorPickerWithEyedropper: React.FC<ColorPickerWithEyedropperProps> = ({
  value,
  onChange,
  fallbackHex = '#FFFFFF',
  showHexText = false,
  disabled = false,
}) => {
  const { openEyedropper } = useEyedropper();
  const safeHex = value && value.startsWith('#') ? value : fallbackHex;

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="color"
        disabled={disabled}
        value={safeHex}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="w-7 h-7 rounded-lg bg-neutral-800 border border-neutral-700 cursor-pointer p-0.5 disabled:opacity-40"
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => openEyedropper((hex) => onChange(hex))}
        title="Pick color from anywhere on canvas or screen (Eyedropper)"
        className="p-1.5 rounded-lg bg-neutral-800 hover:bg-amber-500/20 border border-neutral-700 hover:border-amber-500/60 text-neutral-300 hover:text-amber-300 transition-colors disabled:opacity-40"
      >
        <Pipette className="w-3.5 h-3.5" />
      </button>
      {showHexText && (
        <span className="text-[11px] font-mono text-neutral-400 w-16 text-right truncate">
          {value}
        </span>
      )}
    </div>
  );
};

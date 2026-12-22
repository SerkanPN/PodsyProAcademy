import React from 'react';
import { Sparkles } from 'lucide-react';
import { PosterConfig } from '../types/calendar';
import { APP_NAME, PUBLISHER_NAME } from '../constants/calendarPresets';

interface StudioHeaderProps {
  config: PosterConfig;
  onChangeConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = () => {
  return (
    <header className="h-14 border-b border-neutral-800 bg-neutral-900/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between shrink-0 select-none">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-300 flex items-center justify-center text-neutral-950 font-bold shadow-md shadow-amber-500/20 text-base">
          ✦
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif font-bold text-sm sm:text-base tracking-wide text-neutral-100">
              {APP_NAME}
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] uppercase font-mono font-semibold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
              <Sparkles className="w-2.5 h-2.5" />
              {PUBLISHER_NAME}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 hidden xs:block">
            Published by {PUBLISHER_NAME} · Photo Calendar Studio
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center px-3 py-1 rounded-lg bg-neutral-800/90 border border-neutral-700/80 text-xs font-mono font-bold text-amber-300">
          <span>YEAR 2027</span>
        </div>
      </div>
    </header>
  );
};

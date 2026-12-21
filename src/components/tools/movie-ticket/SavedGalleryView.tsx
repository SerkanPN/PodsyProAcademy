'use client';

import { ArrowLeft, Trash2 } from 'lucide-react';
import { getTemplateById } from '@/lib/tools/movie-ticket/data/templates';
import { SavedDesign } from '@/lib/tools/movie-ticket/types';
import { TemplateThumb } from './TemplateThumb';

interface SavedGalleryViewProps {
  items: SavedDesign[];
  onLoad: (design: SavedDesign) => void;
  onDelete: (id: string) => void;
  onBackToStudio: () => void;
}

export function SavedGalleryView({
  items,
  onLoad,
  onDelete,
  onBackToStudio,
}: SavedGalleryViewProps) {
  return (
    <section className="max-w-[1280px] mx-auto px-6 py-8 space-y-8">
      <div className="space-y-1.5 max-w-2xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-100">
          Saved Design Collection
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Re-open your customized designs in the studio to refine typography, analog filters, and paper stock.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-[#151519] rounded-xl border border-zinc-800 p-12 text-center space-y-4 max-w-lg mx-auto">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-zinc-100">
              No saved designs yet
            </h2>
            <p className="text-sm text-zinc-400">
              Customize a template in the studio and click Save to keep it in your local collection.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToStudio}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-950 bg-zinc-100 hover:bg-white rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Studio</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => {
            const dateStr = new Date(item.createdAt).toLocaleDateString('en-US', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });

            return (
              <div
                key={item.id}
                className="bg-[#151519] rounded-xl border border-zinc-800 overflow-hidden flex flex-col"
              >
                <div
                  onClick={() => onLoad(item)}
                  className="h-60 p-6 flex items-center justify-center overflow-hidden cursor-pointer bg-[#0B0B0D]"
                >
                  <TemplateThumb
                    templateId={item.document.templateId}
                    customDoc={item.document}
                  />
                </div>

                <div className="p-4 border-t border-zinc-800/80 space-y-3">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100 truncate">
                      {item.name}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {getTemplateById(item.document.templateId).name} · {dateStr}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onLoad(item)}
                      className="flex-1 px-3 py-1.5 text-xs font-medium text-zinc-950 bg-zinc-100 hover:bg-white rounded-lg transition-colors cursor-pointer"
                    >
                      Open in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label="Delete"
                      className="p-2 text-zinc-400 bg-zinc-800 hover:bg-red-950/70 hover:text-red-300 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

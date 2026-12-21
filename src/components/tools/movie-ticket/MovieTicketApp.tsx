'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bookmark, Check } from 'lucide-react';
import { EditorSidebar } from './EditorSidebar';
import { SavedGalleryView } from './SavedGalleryView';
import { TemplateGalleryView } from './TemplateGalleryView';
import { TemplateStrip } from './TemplateStrip';
import { TicketPreviewCanvas } from './TicketPreviewCanvas';
import {
  CATEGORY_PRESETS,
  DEFAULT_POSTER_SETTINGS,
  TICKET_TEMPLATES,
  getTemplateById,
} from '@/lib/tools/movie-ticket/data/templates';
import {
  EventCategory,
  SavedDesign,
  TemplateGroup,
  TicketDocument,
  TicketFields,
  TicketFilterId,
  TicketOrientation,
  TicketStyle,
  TicketTemplateId,
} from '@/lib/tools/movie-ticket/types';

type ActiveView = 'studio' | 'templates' | 'saved';

const LEGACY_SHARED_STORAGE_KEY = 'podsypro_saved_designs_v1';

interface MovieTicketAppProps {
  lockedGroup?: TemplateGroup;
  toolTitle?: string;
}

function getDefaultTemplateForGroup(group?: TemplateGroup): TicketTemplateId {
  if (!group) return TICKET_TEMPLATES[0].id;
  const match = TICKET_TEMPLATES.find((t) => t.group === group);
  return match ? match.id : TICKET_TEMPLATES[0].id;
}

function createInitialDocument(templateId: TicketTemplateId): TicketDocument {
  const tpl = getTemplateById(templateId);
  return {
    templateId: tpl.id,
    orientation: tpl.orientation,
    fields: { ...tpl.defaultFields },
    style: {
      paperColor: tpl.defaultPalette.paper,
      inkColor: tpl.defaultPalette.ink,
      accentColor: tpl.defaultPalette.accent,
      bandColor: tpl.defaultPalette.band,
      grainIntensity: 55,
      wearIntensity: 35,
      filter: 'none',
      filterIntensity: 75,
      softness: 18,
      showTape: Boolean(tpl.defaultShowTape),
      showShadow: true,
    },
    // Pure asset mode: strip poster backdrop/mat/frame mockup
    poster: {
      ...DEFAULT_POSTER_SETTINGS,
      aspectRatio: 'ticket-only',
      showFrameBorder: false,
      showCaption: false,
    },
  };
}

export default function MovieTicketApp({
  lockedGroup,
  toolTitle,
}: MovieTicketAppProps = {}) {
  const storageKey = lockedGroup
    ? `podsypro_saved_${lockedGroup}_v1`
    : LEGACY_SHARED_STORAGE_KEY;

  const [view, setView] = useState<ActiveView>('studio');
  const [doc, setDoc] = useState<TicketDocument>(() =>
    createInitialDocument(getDefaultTemplateForGroup(lockedGroup))
  );
  const [hasCustomEdits, setHasCustomEdits] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedDesign[]>([]);
  const storageHydratedRef = useRef(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(storageKey) ||
        (lockedGroup ? localStorage.getItem(LEGACY_SHARED_STORAGE_KEY) : null);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDesign[];
        const filtered = Array.isArray(parsed)
          ? parsed.filter((item) => {
              if (!item || item.type === 'multi' || !item.document?.templateId) {
                return false;
              }
              if (!lockedGroup) return true;
              return getTemplateById(item.document.templateId).group === lockedGroup;
            })
          : [];
        setSavedItems(filtered);
      }
    } catch {
      // Ignore storage errors
    } finally {
      storageHydratedRef.current = true;
    }
  }, [lockedGroup, storageKey]);

  useEffect(() => {
    if (!storageHydratedRef.current) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(savedItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedItems, storageKey]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2400);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const handleSelectTemplate = (id: TicketTemplateId) => {
    const tpl = getTemplateById(id);
    if (lockedGroup && tpl.group !== lockedGroup) return;

    const currentGroup = getTemplateById(doc.templateId).group;
    const switchedGroup = tpl.group !== currentGroup;

    setDoc((prev) => ({
      templateId: tpl.id,
      orientation: tpl.orientation,
      fields:
        hasCustomEdits && !switchedGroup
          ? { ...prev.fields }
          : { ...tpl.defaultFields },
      style: {
        paperColor: tpl.defaultPalette.paper,
        inkColor: tpl.defaultPalette.ink,
        accentColor: tpl.defaultPalette.accent,
        bandColor: tpl.defaultPalette.band,
        grainIntensity: prev.style.grainIntensity,
        wearIntensity: prev.style.wearIntensity,
        filter: prev.style.filter,
        filterIntensity: prev.style.filterIntensity,
        softness: prev.style.softness,
        showTape: Boolean(tpl.defaultShowTape),
        showShadow: prev.style.showShadow,
      },
      poster: {
        ...prev.poster,
        aspectRatio: 'ticket-only',
        showFrameBorder: false,
        showCaption: false,
      },
    }));
    if (switchedGroup) {
      setHasCustomEdits(false);
    }
    setView('studio');
  };

  const handleUpdateFields = (patch: Partial<TicketFields>) => {
    setHasCustomEdits(true);
    setDoc((prev) => ({
      ...prev,
      fields: { ...prev.fields, ...patch },
    }));
  };

  const handleUpdateStyle = (patch: Partial<TicketStyle>) => {
    setDoc((prev) => ({
      ...prev,
      style: { ...prev.style, ...patch },
    }));
  };

  const handleSelectFilter = (filterId: TicketFilterId, defaultSoftness: number) => {
    setDoc((prev) => ({
      ...prev,
      style: {
        ...prev.style,
        filter: filterId,
        softness: filterId === 'none' ? 12 : defaultSoftness,
        filterIntensity: prev.style.filterIntensity || 75,
      },
    }));
  };

  const handleChangeOrientation = (orientation: TicketOrientation) => {
    setDoc((prev) => ({
      ...prev,
      orientation,
    }));
  };

  const handleApplyPreset = (category: EventCategory) => {
    const targetCategory: EventCategory = lockedGroup || category;
    const preset = CATEGORY_PRESETS[targetCategory];
    setHasCustomEdits(true);

    const targetGroup =
      targetCategory === 'theater' || targetCategory === 'festival'
        ? 'concert'
        : targetCategory;
    const currentTpl = getTemplateById(doc.templateId);

    if (!lockedGroup && currentTpl.group !== targetGroup) {
      const firstMatch = TICKET_TEMPLATES.find((t) => t.group === targetGroup);
      if (firstMatch) {
        setDoc((prev) => ({
          templateId: firstMatch.id,
          orientation: firstMatch.orientation,
          fields: {
            ...firstMatch.defaultFields,
            ...(targetCategory !== targetGroup ? preset : {}),
            category: targetCategory,
          },
          style: {
            ...prev.style,
            paperColor: firstMatch.defaultPalette.paper,
            inkColor: firstMatch.defaultPalette.ink,
            accentColor: firstMatch.defaultPalette.accent,
            bandColor: firstMatch.defaultPalette.band,
            showTape: Boolean(firstMatch.defaultShowTape),
          },
          poster: {
            ...prev.poster,
            aspectRatio: 'ticket-only',
            showFrameBorder: false,
            showCaption: false,
          },
        }));
        return;
      }
    }

    setDoc((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        ...preset,
        category: targetCategory,
      },
    }));
  };

  const handleReset = () => {
    setHasCustomEdits(false);
    setDoc(createInitialDocument(doc.templateId));
  };

  const handleSaveToArchive = () => {
    const newItem: SavedDesign = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      name: doc.fields.title.trim() || 'Untitled Design',
      type: 'single',
      document: JSON.parse(JSON.stringify(doc)) as TicketDocument,
    };
    setSavedItems((prev) => [newItem, ...prev]);
    showToast('Saved to collection');
  };

  const handleLoadSaved = (design: SavedDesign) => {
    if (design.type === 'multi') return;

    setHasCustomEdits(true);
    const loaded = JSON.parse(JSON.stringify(design.document)) as TicketDocument;
    loaded.style.filter = loaded.style.filter ?? 'none';
    loaded.style.filterIntensity = loaded.style.filterIntensity ?? 75;
    loaded.style.softness = loaded.style.softness ?? 18;
    loaded.poster = {
      ...(loaded.poster || DEFAULT_POSTER_SETTINGS),
      aspectRatio: 'ticket-only',
      showFrameBorder: false,
      showCaption: false,
    };
    setDoc(loaded);
    setView('studio');
  };

  const handleDeleteSaved = (id: string) => {
    setSavedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const displayTitle = toolTitle || 'PodsyPro Creator Studio';

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0F] text-zinc-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#131316]/95 backdrop-blur-xs border-b border-zinc-800/90 print:hidden">
        <div className="max-w-[1440px] mx-auto px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Tool wordmark */}
          <button
            type="button"
            onClick={() => setView('studio')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {displayTitle}
          </button>

          {/* Zone 2: Navigation Links */}
          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setView('studio')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'studio'
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Studio
            </button>

            <button
              type="button"
              onClick={() => setView('templates')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'templates'
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Templates
            </button>

            <button
              type="button"
              onClick={() => setView('saved')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'saved'
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Collection{savedItems.length > 0 ? ` (${savedItems.length})` : ''}
            </button>
          </nav>

          {/* Zone 3: Save to Collection CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleSaveToArchive}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-950 bg-zinc-100 hover:bg-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Save to Collection</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'studio' && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch lg:h-[calc(100vh-116px)] min-h-[650px]">
              {/* Left/Center Stage: Live Preview + Quick Template Strip */}
              <div className="lg:col-span-8 flex flex-col gap-4 h-full min-h-[520px]">
                <div className="flex-1 min-h-0">
                  <TicketPreviewCanvas
                    doc={doc}
                    onChangeOrientation={handleChangeOrientation}
                    onSelectFilter={handleSelectFilter}
                    onSave={handleSaveToArchive}
                  />
                </div>
                <div className="shrink-0 print:hidden">
                  <TemplateStrip
                    activeTemplateId={doc.templateId}
                    lockedGroup={lockedGroup}
                    onSelectTemplate={handleSelectTemplate}
                  />
                </div>
              </div>

              {/* Right Column: Studio Inspector */}
              <div className="lg:col-span-4 h-full min-h-[540px] print:hidden">
                <EditorSidebar
                  doc={doc}
                  lockedGroup={lockedGroup}
                  onUpdateFields={handleUpdateFields}
                  onUpdateStyle={handleUpdateStyle}
                  onChangeOrientation={handleChangeOrientation}
                  onSelectFilter={handleSelectFilter}
                  onApplyPreset={handleApplyPreset}
                  onReset={handleReset}
                />
              </div>
            </div>
          </div>
        )}

        {view === 'templates' && (
          <TemplateGalleryView
            activeTemplateId={doc.templateId}
            lockedGroup={lockedGroup}
            onSelectTemplate={handleSelectTemplate}
          />
        )}

        {view === 'saved' && (
          <SavedGalleryView
            items={savedItems}
            onLoad={handleLoadSaved}
            onDelete={handleDeleteSaved}
            onBackToStudio={() => setView('studio')}
          />
        )}
      </main>

      {/* Quiet Studio Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#111114] py-2.5 px-6 print:hidden">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between text-xs text-zinc-500">
          <span>
            {displayTitle} · {lockedGroup ? '20 curated templates' : '100 archival templates'}
          </span>
          <span>Pure design studio</span>
        </div>
      </footer>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-zinc-100 text-zinc-950 text-xs font-semibold rounded-lg shadow-xl print:hidden">
          <Check className="w-3.5 h-3.5 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

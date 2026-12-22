import React from 'react';
import {
  BookOpen,
  FileText,
  Palette,
  Sparkles,
  Upload,
  Image as ImageIcon,
  UtensilsCrossed,
} from 'lucide-react';

export type ActiveTab = 'editor' | 'cover' | 'preview';

interface TopNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenAiWizard: () => void;
  onOpenFileImport: () => void;
  onOpenImageManager: () => void;
  onOpenPresetModal: () => void;
  onNewBook: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onTabChange,
  onOpenAiWizard,
  onOpenFileImport,
  onOpenImageManager,
  onOpenPresetModal,
}) => {
  return (
    <header className="no-print bg-slate-900 border-b border-slate-800 text-slate-100 z-30 shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
            PodsyPro Recipe &amp; E-Book Studio
          </span>
        </div>

        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => onTabChange('editor')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'editor'
                ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <FileText className="w-4 h-4 text-indigo-400" />
            <span>Chapter Editor</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('cover')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'cover'
                ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Palette className="w-4 h-4 text-sky-400" />
            <span>Cover &amp; Style</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('preview')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'preview'
                ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Page Preview</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFileImport}
            className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            title="Automatically parse chapters from a TXT or DOC file"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-400" />
            <span>Upload File</span>
          </button>

          <button
            type="button"
            onClick={onOpenImageManager}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:text-white bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-800/60 rounded-lg transition-colors whitespace-nowrap"
            title="Add images, resize, and place background watermarks"
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
            <span>Images</span>
          </button>

          <button
            type="button"
            onClick={onOpenPresetModal}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-300 hover:text-white bg-amber-950/60 hover:bg-amber-900/60 border border-amber-800/60 rounded-lg transition-colors whitespace-nowrap"
            title="Recipe book and other book templates"
          >
            <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
            <span>Templates</span>
          </button>

          <button
            type="button"
            onClick={onOpenAiWizard}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900/80 border border-indigo-800/60 rounded-lg transition-colors whitespace-nowrap"
            title="Generate a book outline with AI"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>AI Assistant</span>
          </button>
        </div>
      </div>
    </header>
  );
};

import React, { useState, useRef } from 'react';
import { Upload, FileText, Check, AlertCircle, X, Layers, ArrowRight } from 'lucide-react';
import { detectChaptersFromRawText, DetectedChapter } from '../utils/documentParser';
import { EbookProject } from '../types/ebook';

interface FileImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportChapters: (chapters: DetectedChapter[], createNewBook: boolean, bookTitle?: string) => void;
}

export const FileImportModal: React.FC<FileImportModalProps> = ({
  isOpen,
  onClose,
  onImportChapters,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [pastedText, setPastedText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [detectedChapters, setDetectedChapters] = useState<DetectedChapter[]>([]);
  const [suggestedTitle, setSuggestedTitle] = useState('Imported E-Book');
  const [createNewBook, setCreateNewBook] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessText = (text: string, sourceName?: string) => {
    if (!text || !text.trim()) {
      setError('Content appears to be empty.');
      return;
    }

    const detected = detectChaptersFromRawText(text);
    if (detected.length === 0) {
      setError('No chapters could be detected in this text.');
      return;
    }

    setDetectedChapters(detected);
    setError(null);

    if (sourceName) {
      const cleanName = sourceName
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]/g, ' ')
        .trim();
      setSuggestedTitle(cleanName || 'Imported E-Book');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleProcessText(text, file.name);
    };

    reader.onerror = () => {
      setError('An error occurred while reading the file.');
    };

    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleProcessText(text, file.name);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (detectedChapters.length === 0) return;
    onImportChapters(detectedChapters, createNewBook, suggestedTitle);
    onClose();
  };

  const totalWords = detectedChapters.reduce((acc, ch) => acc + ch.wordCount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Import File &amp; Auto-Split Chapters
              </h2>
              <p className="text-xs text-slate-400">
                Automatically detect chapters from .txt, .md, .doc, or pasted manuscript text.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-950/60 border border-rose-800 text-rose-200 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {detectedChapters.length === 0 ? (
            /* Step 1: Input source */
            <div className="space-y-4">
              {/* Tabs: Upload vs Paste */}
              <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    activeTab === 'upload'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Upload File (.txt, .md, .doc)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('paste')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    activeTab === 'paste'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Paste Text
                </button>
              </div>

              {activeTab === 'upload' ? (
                /* Drag and drop zone */
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="p-8 border-2 border-dashed border-slate-700 hover:border-indigo-500/80 bg-slate-950/60 hover:bg-slate-950 rounded-xl text-center cursor-pointer transition-all"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.doc,.docx,.rtf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="w-12 h-12 mx-auto rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-semibold text-white">
                    Drag and drop your file here, or browse
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Supports TXT, Markdown (.md), and DOC text files
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose File from Device</span>
                  </div>
                </div>
              ) : (
                /* Textarea paste */
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-300">
                    Paste Your Manuscript Text Here:
                  </label>
                  <textarea
                    rows={10}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Chapter 1: Introduction...&#10;Body content...&#10;&#10;Chapter 2: Next Steps...&#10;Body content..."
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono leading-relaxed"
                  />
                  <button
                    type="button"
                    disabled={!pastedText.trim()}
                    onClick={() => handleProcessText(pastedText, 'Pasted Manuscript')}
                    className="w-full py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    Detect &amp; Split Chapters Automatically
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Step 2: Review detected chapters */
            <div className="space-y-4">
              <div className="p-3 bg-emerald-950/40 border border-emerald-800/80 rounded-xl text-xs text-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>
                    <strong>{detectedChapters.length} chapters</strong> detected (~{totalWords.toLocaleString('en-US')} words total).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDetectedChapters([])}
                  className="text-emerald-400 hover:text-emerald-200 text-[11px] underline"
                >
                  Choose Another File
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Suggested Book Title
                </label>
                <input
                  type="text"
                  value={suggestedTitle}
                  onChange={(e) => setSuggestedTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Detected chapters list */}
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                  Detected Chapters
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {detectedChapters.map((ch, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-medium text-white truncate max-w-[80%]">
                          <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                            {idx + 1}
                          </span>
                          <span className="truncate">{ch.title}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {ch.wordCount} words
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 italic">
                        {ch.content.slice(0, 140)}...
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Import options */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="radio"
                    name="importMode"
                    checked={createNewBook}
                    onChange={() => setCreateNewBook(true)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Create as a new e-book project (Recommended)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="radio"
                    name="importMode"
                    checked={!createNewBook}
                    onChange={() => setCreateNewBook(false)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Append as chapters to the current open book</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-lg transition-colors"
          >
            Cancel
          </button>

          {detectedChapters.length > 0 && (
            <button
              type="button"
              onClick={handleConfirmImport}
              className="flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Import into Studio</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

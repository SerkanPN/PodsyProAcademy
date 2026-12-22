'use client';

import React, { useState, useEffect } from 'react';
import { TopNav, ActiveTab } from './components/TopNav';
import { ProjectBar } from './components/ProjectBar';
import { EditorView } from './components/EditorView';
import { CoverStyleStudio } from './components/CoverStyleStudio';
import { ReaderPreview } from './components/ReaderPreview';
import { AiWizardModal } from './components/AiWizardModal';
import { FileImportModal } from './components/FileImportModal';
import { ImageManagerModal } from './components/ImageManagerModal';
import { PresetSelectorModal } from './components/PresetSelectorModal';
import { SAMPLE_EBOOKS } from './utils/sampleEbooks';
import { RECIPE_BOOK_PRESET } from './utils/presets';
import { EbookProject, EbookImage, EbookChapter, PageSize } from './types/ebook';
import { DetectedChapter } from './utils/documentParser';
import { CheckCircle2, AlertCircle } from 'lucide-react';

const LOCAL_STORAGE_KEY = 'ebook_studio_projects_v6';

export function EbookCreator() {
  const [projects, setProjects] = useState<EbookProject[]>(() => {
    if (typeof window === 'undefined') return SAMPLE_EBOOKS;
    try {
      const saved = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((p: EbookProject) =>
            p.id === RECIPE_BOOK_PRESET.id && !p.layout?.pageLayoutMode
              ? RECIPE_BOOK_PRESET
              : p
          );
        }
      }
    } catch {
      // fallback to sample ebooks
    }
    return SAMPLE_EBOOKS;
  });

  const [currentProjectId, setCurrentProjectId] = useState<string>(
    SAMPLE_EBOOKS[0].id
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('editor');

  const [isAiWizardOpen, setIsAiWizardOpen] = useState(false);
  const [isFileImportOpen, setIsFileImportOpen] = useState(false);
  const [isImageManagerOpen, setIsImageManagerOpen] = useState(false);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(projects));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }, [projects]);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const currentProject =
    projects.find((p) => p.id === currentProjectId) || projects[0] || SAMPLE_EBOOKS[0];

  const handleUpdateProject = (updated: EbookProject) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  };

  const handleSelectProject = (project: EbookProject) => {
    setCurrentProjectId(project.id);
  };

  const handleNewBook = () => {
    const newBook: EbookProject = {
      id: 'book-' + Date.now(),
      title: 'Untitled E-Book',
      subtitle: 'A Practical and Inspiring Publishing Guide',
      author: 'Author Name',
      description: 'An insightful guide introducing core principles and practical methods for readers.',
      language: 'en',
      edition: 'Amazon KDP Edition 2026',
      presetType: 'general',
      cover: {
        theme: 'modern',
        primaryColor: '#0f172a',
        secondaryColor: '#3b82f6',
        accentColor: '#38bdf8',
        textColor: '#ffffff',
        tagline: 'Digital Series',
        badgeText: 'NEW EDITION',
        pattern: 'geometric',
      },
      layout: {
        pageSize: 'KDP_6x9',
        margins: 'standard',
        bodyFont: 'Lora',
        headingFont: 'Playfair Display',
        fontSize: 'md',
        lineHeight: 'normal',
        includeCover: true,
        includeTOC: true,
        includePageNumbers: true,
        headerText: 'Untitled E-Book',
        chapterStartNewPage: true,
      },
      images: [],
      chapters: [
        {
          id: 'ch-1',
          title: 'Introduction & Overview',
          subtitle: 'Foundational principles of the book',
          content: `Welcome to your new book! Draft your opening chapter directly here or use the AI assistant above.

## Core Principles
Key points that orient your reader:
- First guiding principle
- Second guiding principle

> [!NOTE] Great books combine clear storytelling with immediately useful takeaways.`,
          wordCount: 40,
          status: 'draft',
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setProjects((prev) => [newBook, ...prev]);
    setCurrentProjectId(newBook.id);
    setActiveTab('editor');
    setToastMessage({ text: 'Yeni İngilizce e-kitap projesi oluşturuldu.', type: 'success' });
  };

  const handleApplyGeneratedProject = (newProject: EbookProject) => {
    setProjects((prev) => [newProject, ...prev]);
    setCurrentProjectId(newProject.id);
    setActiveTab('editor');
    setToastMessage({
      text: `"${newProject.title}" projesi başarıyla aktarıldı.`,
      type: 'success',
    });
  };

  const handleApplyPreset = (presetProject: EbookProject) => {
    const existing = projects.find((p) => p.id === presetProject.id);
    if (!existing) {
      setProjects((prev) => [presetProject, ...prev]);
    }
    setCurrentProjectId(presetProject.id);
    setActiveTab('editor');
    setToastMessage({
      text: `"${presetProject.title}" şablonu yüklendi.`,
      type: 'success',
    });
  };

  const handleImportChapters = (
    detected: DetectedChapter[],
    createNew: boolean,
    bookTitle?: string
  ) => {
    const formattedChapters: EbookChapter[] = detected.map((d, idx) => ({
      id: `ch-import-${Date.now()}-${idx}`,
      title: d.title,
      subtitle: d.subtitle,
      content: d.content,
      wordCount: d.wordCount,
      status: 'draft',
    }));

    if (createNew) {
      const newBook: EbookProject = {
        id: 'book-imported-' + Date.now(),
        title: bookTitle || 'Imported Manuscript',
        subtitle: 'Automatically Parsed Chapters',
        author: 'Author',
        description: 'Imported manuscript structured for Amazon Kindle KDP.',
        language: 'en',
        edition: 'Amazon KDP Edition 2026',
        presetType: 'general',
        cover: {
          theme: 'modern',
          primaryColor: '#0f172a',
          secondaryColor: '#3b82f6',
          accentColor: '#38bdf8',
          textColor: '#ffffff',
          tagline: 'DIGITAL EDITION',
          badgeText: 'IMPORTED',
          pattern: 'geometric',
        },
        layout: {
          pageSize: 'KDP_6x9',
          margins: 'standard',
          bodyFont: 'Lora',
          headingFont: 'Playfair Display',
          fontSize: 'md',
          lineHeight: 'normal',
          includeCover: true,
          includeTOC: true,
          includePageNumbers: true,
          headerText: bookTitle || 'Imported E-Book',
          chapterStartNewPage: true,
        },
        images: [],
        chapters: formattedChapters,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      setProjects((prev) => [newBook, ...prev]);
      setCurrentProjectId(newBook.id);
      setActiveTab('editor');
      setToastMessage({
        text: `${detected.length} bölüm başarıyla yeni kitaba aktarıldı.`,
        type: 'success',
      });
    } else {
      const updatedChapters = [...currentProject.chapters, ...formattedChapters];
      handleUpdateProject({
        ...currentProject,
        chapters: updatedChapters,
      });
      setToastMessage({
        text: `${detected.length} yeni bölüm mevcut kitaba eklendi.`,
        type: 'success',
      });
    }
  };

  const handleUpdateImages = (images: EbookImage[]) => {
    handleUpdateProject({
      ...currentProject,
      images,
    });
  };

  return (
    <div className="min-h-[calc(100vh-104px)] bg-slate-950 text-slate-100 flex flex-col">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl border text-xs font-medium flex items-center gap-2 transition-all ${
            toastMessage.type === 'success'
              ? 'bg-slate-900 border-emerald-500/80 text-emerald-300'
              : 'bg-slate-900 border-rose-500/80 text-rose-300'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAiWizard={() => setIsAiWizardOpen(true)}
        onOpenFileImport={() => setIsFileImportOpen(true)}
        onOpenImageManager={() => setIsImageManagerOpen(true)}
        onOpenPresetModal={() => setIsPresetModalOpen(true)}
        onNewBook={handleNewBook}
      />

      <ProjectBar
        currentProject={currentProject}
        projects={projects}
        onSelectProject={handleSelectProject}
        onNewBook={handleNewBook}
        onOpenAiWizard={() => setIsAiWizardOpen(true)}
        onOpenFileImport={() => setIsFileImportOpen(true)}
        onOpenImageManager={() => setIsImageManagerOpen(true)}
        onOpenPresetModal={() => setIsPresetModalOpen(true)}
      />

      <main className="flex-1 pb-16">
        {activeTab === 'editor' && (
          <EditorView
            project={currentProject}
            onUpdateProject={handleUpdateProject}
            onGoToCover={() => setActiveTab('cover')}
            onOpenFileImport={() => setIsFileImportOpen(true)}
            onOpenImageManager={() => setIsImageManagerOpen(true)}
            onOpenPresetModal={() => setIsPresetModalOpen(true)}
          />
        )}

        {activeTab === 'cover' && (
          <CoverStyleStudio
            project={currentProject}
            onUpdateProject={handleUpdateProject}
            onGoToPreview={() => setActiveTab('preview')}
          />
        )}

        {activeTab === 'preview' && (
          <ReaderPreview
            project={currentProject}
            onOpenImageManager={() => setIsImageManagerOpen(true)}
            onOpenPresetModal={() => setIsPresetModalOpen(true)}
            onChangePageSize={(pageSize: PageSize) =>
              handleUpdateProject({
                ...currentProject,
                layout: { ...currentProject.layout, pageSize },
                updatedAt: Date.now(),
              })
            }
          />
        )}
      </main>

      <AiWizardModal
        isOpen={isAiWizardOpen}
        onClose={() => setIsAiWizardOpen(false)}
        onApplyGeneratedProject={handleApplyGeneratedProject}
      />

      <FileImportModal
        isOpen={isFileImportOpen}
        onClose={() => setIsFileImportOpen(false)}
        onImportChapters={handleImportChapters}
      />

      <ImageManagerModal
        isOpen={isImageManagerOpen}
        onClose={() => setIsImageManagerOpen(false)}
        project={currentProject}
        onUpdateImages={handleUpdateImages}
      />

      <PresetSelectorModal
        isOpen={isPresetModalOpen}
        onClose={() => setIsPresetModalOpen(false)}
        onApplyPreset={handleApplyPreset}
      />
    </div>
  );
}

export default EbookCreator;

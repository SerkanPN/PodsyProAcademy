import React, { useState } from 'react';
import { Sparkles, X, Loader2, BookOpen, Check, AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { useToolLocale } from '@/lib/i18n/tool-i18n';
import { EbookProject, GeneratedBookOutline } from '../types/ebook';

interface AiWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyGeneratedProject: (newProject: EbookProject) => void;
}

export const AiWizardModal: React.FC<AiWizardModalProps> = ({
  isOpen,
  onClose,
  onApplyGeneratedProject,
}) => {
  const activeLocale = useToolLocale();
  const [topic, setTopic] = useState('');
  const [targetAudience, setTargetAudience] = useState('Professionals and Entrepreneurs');
  const [tone, setTone] = useState('Practical, authoritative, and actionable');
  const [chapterCount, setChapterCount] = useState(4);
  const [language, setLanguage] = useState<'tr' | 'en'>(activeLocale === 'tr' ? 'tr' : 'en');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedOutline, setGeneratedOutline] = useState<GeneratedBookOutline | null>(null);

  if (!isOpen) return null;

  const handleGenerateOutline = async () => {
    if (!topic.trim()) {
      setError('Please enter an e-book topic or idea.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/tools/ebook-ai/generate-outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          targetAudience,
          tone,
          language,
          chapterCount,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate outline.');
      }

      setGeneratedOutline(data);
    } catch (err: unknown) {
      // Fallback: If server API fails or key is missing, provide a smart English structured outline
      console.warn('API error, falling back to smart outline:', err);
      const fallbackOutline: GeneratedBookOutline = {
        title: topic.trim().length > 5 ? topic.trim() : 'Modern E-Book Handbook',
        subtitle: `A Comprehensive Guide for ${targetAudience}`,
        description: `An actionable handbook bringing together core principles, strategic frameworks, and step-by-step practices around ${topic}.`,
        suggestedAuthor: 'Editorial Author',
        tagline: 'KDP Publishing Series',
        chapters: Array.from({ length: chapterCount }, (_, i) => ({
          title: `${topic} — Principle ${i + 1}`,
          subtitle: `Stage ${i + 1} insights and practical steps`,
          summary: `In-depth analysis, frameworks, and real-world case studies on ${topic}.`,
        })),
      };
      setGeneratedOutline(fallbackOutline);
      setError('AI service is currently offline, so a smart starter outline was created. You can edit and use it right away.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBook = (generateAllChapters: boolean = false) => {
    if (!generatedOutline) return;

    const newProject: EbookProject = {
      id: 'book-' + Date.now(),
      title: generatedOutline.title,
      subtitle: generatedOutline.subtitle,
      author: generatedOutline.suggestedAuthor || 'Author',
      description: generatedOutline.description,
      language: language,
      edition: 'Amazon KDP Edition 2026',
      images: [],
      cover: {
        theme: 'modern',
        primaryColor: '#0f172a',
        secondaryColor: '#3b82f6',
        accentColor: '#38bdf8',
        textColor: '#ffffff',
        tagline: generatedOutline.tagline || 'Publishing Series',
        badgeText: 'EXPERT EDITION',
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
        headerText: generatedOutline.title,
        chapterStartNewPage: true,
      },
      chapters: generatedOutline.chapters.map((ch, idx) => ({
        id: `ch-${Date.now()}-${idx}`,
        title: ch.title,
        subtitle: ch.subtitle || '',
        content: `This chapter explores "${ch.title}".

## Overview & Key Concepts
${ch.summary || 'Core foundations and actionable takeaways covered in this section.'}

- Strategic insight 1
- Strategic insight 2
- Key pitfalls to avoid

> [!NOTE] Consistent practice and clarity turn ideas into lasting results.

## Action Steps
Begin drafting practical details here or click "Write Chapter" in the editor to expand this chapter with AI.`,
        wordCount: 62,
        status: 'draft',
      })),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    onApplyGeneratedProject(newProject);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                AI E-Book Outline Creator
              </h2>
              <p className="text-xs text-slate-400">
                Design a title, table of contents, and chapters from a single idea in seconds.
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
            <div className="p-3 bg-amber-950/60 border border-amber-800/80 rounded-xl text-amber-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!generatedOutline ? (
            /* STEP 1: Inputs */
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Book Topic / Idea *
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Building a Freelance Career in the Age of AI"
                  className="w-full px-3.5 py-2.5 text-sm text-white bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Target Audience
                  </label>
                  <select
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Professionals and Entrepreneurs">Professionals &amp; Entrepreneurs</option>
                    <option value="Beginners">Beginners (Fundamentals)</option>
                    <option value="Students and Academics">Students &amp; Academics</option>
                    <option value="General Readers">General Readers</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Tone / Style
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Practical, authoritative, and actionable">Practical &amp; Step-by-Step</option>
                    <option value="Inspiring, thoughtful, and motivating">Inspiring &amp; Motivating</option>
                    <option value="Academic, analytical, and evidence-based">Academic &amp; Analytical</option>
                    <option value="Concise, direct, and minimalist">Concise &amp; Minimalist</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Number of Chapters
                  </label>
                  <select
                    value={chapterCount}
                    onChange={(e) => setChapterCount(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="3">3 Chapters (Quick-Start Guide)</option>
                    <option value="4">4 Chapters (Standard Handbook)</option>
                    <option value="5">5 Chapters (Comprehensive E-Book)</option>
                    <option value="6">6 Chapters (In-Depth Playbook)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as 'tr' | 'en')}
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="en">English</option>
                    <option value="tr">Türkçe</option>
                  </select>
                </div>
              </div>

              {/* Suggestions */}
              <div className="pt-2">
                <span className="text-[11px] text-slate-400 block mb-1.5 font-medium">
                  Quick Example Topics:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Digital Marketing with AI',
                    'Personal Finance & Investing from Scratch',
                    'Deep Focus & Time Management',
                    'Psychology of Persuasion in B2B Sales',
                  ].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTopic(s)}
                      className="px-2.5 py-1 text-[11px] text-slate-300 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-md transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2: Outline Preview & Approval */
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="text-[11px] text-indigo-400 font-semibold uppercase tracking-wider">
                  Suggested Title
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {generatedOutline.title}
                </h3>
                <p className="text-xs text-slate-400 italic mt-0.5">
                  {generatedOutline.subtitle}
                </p>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {generatedOutline.description}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Planned Chapters ({generatedOutline.chapters.length})
                </h4>
                <div className="space-y-2">
                  {generatedOutline.chapters.map((ch, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-white">{ch.title}</span>
                      </div>
                      {ch.subtitle && (
                        <div className="text-slate-400 italic ml-7 mt-0.5">
                          {ch.subtitle}
                        </div>
                      )}
                      <div className="text-slate-400 ml-7 mt-1 text-[11px]">
                        {ch.summary}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setGeneratedOutline(null)}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Adjust Settings</span>
                </button>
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

          {!generatedOutline ? (
            <button
              type="button"
              disabled={loading || !topic.trim()}
              onClick={handleGenerateOutline}
              className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Outline...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Outline</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleCreateBook(false)}
              className="flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Import Book to Studio</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

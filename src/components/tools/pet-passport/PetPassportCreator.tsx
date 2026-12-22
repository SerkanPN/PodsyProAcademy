'use client';

import React, { useState, useRef } from 'react';
import {
  Upload,
  MapPin,
  RefreshCw,
  Loader2,
  Plane,
  Camera,
  Plus,
  Trash2,
  Settings,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';

type Subject = {
  id: string;
  name: string;
  type: 'character' | 'object';
  data: string;
  mimeType: string;
  url: string;
};

type Adventure = {
  id: string;
  prompt: string;
  description: string;
  imageUrl?: string;
  loading: boolean;
  error?: string;
  aspectRatio: string;
};

type Toast = {
  id: string;
  message: string;
  type: 'error' | 'success';
};

const ASPECT_RATIOS = [
  '1:1', '9:16', '16:9', '3:4', '4:3', '3:2', '2:3', '5:4', '4:5', '21:9', '4:1', '1:4', '8:1', '1:8',
];

const RESOLUTIONS = ['512px', '1K', '2K', '4K'];

const SUGGESTIONS = [
  'My pet sitting on a boat in the Ha Long Bay karst islands.',
  'My pet exploring the red torii gates of the Fushimi Inari Shrine.',
  "My pet in front of the 'leaning' houses of Amsterdam.",
];

const staticFilesUrl = 'https://www.gstatic.com/aistudio/starter-apps/pet_passport/';

interface TemplateImage {
  id: string;
  imageUrl: string;
  location: string;
  template_description: string;
  aspect_ratio: string;
}

const TEMPLATE_IMAGES: TemplateImage[] = [
  {
    id: '1',
    imageUrl: staticFilesUrl + 'example_snoo.png',
    location: 'Durdle Door, Dorset',
    template_description: 'Snoo wearing sunglasses',
    aspect_ratio: '3:4',
  },
  {
    id: '2',
    imageUrl: staticFilesUrl + 'example_nigel.png',
    location: 'Lapland, Finland',
    template_description: 'Nigel with a christmas hat and scarf',
    aspect_ratio: '3:4',
  },
  {
    id: '3',
    imageUrl: staticFilesUrl + 'example_multi.png',
    location: 'Richmond Park, London',
    template_description: 'Nigel and Dougie enjoying a picnic',
    aspect_ratio: '3:4',
  },
];

export function PetPassportCreator() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [destinations, setDestinations] = useState<Adventure[]>([]);
  const [currentDestination, setCurrentDestination] = useState('');
  const [currentDescription, setCurrentDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [selectedAspectRatio, setSelectedAspectRatio] = useState('3:4');
  const [selectedResolution, setSelectedResolution] = useState('1K');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadType, setUploadType] = useState<'character' | 'object'>('character');

  const addToast = (message: string, type: 'error' | 'success' = 'error') => {
    const id = String(Date.now() + Math.random());
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      addToast('Please upload a valid image file (.png, .jpg, .jpeg, or .webp)', 'error');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];

      const newSubject: Subject = {
        id: String(Date.now()),
        name:
          uploadType === 'character'
            ? `Pet ${subjects.filter((s) => s.type === 'character').length + 1}`
            : `Object ${subjects.filter((s) => s.type === 'object').length + 1}`,
        type: uploadType,
        data: base64Data,
        mimeType: file.type,
        url: base64String,
      };

      setSubjects((prev) => [...prev, newSubject]);
      setHasStarted(true);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removeSubject = (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const updateSubjectName = (id: string, name: string) => {
    setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, name } : s)));
  };

  const generateAdventure = async (destination: string, description: string) => {
    if (subjects.length === 0) return;

    const newAdventure: Adventure = {
      id: String(Date.now()),
      prompt: destination,
      description,
      loading: true,
      aspectRatio: selectedAspectRatio,
    };

    setDestinations((prev) => [newAdventure, ...prev]);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/tools/pet-passport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination,
          description,
          subjects: subjects.map(({ name, type, data, mimeType }) => ({
            name,
            type,
            data,
            mimeType,
          })),
          aspectRatio: selectedAspectRatio,
          resolution: selectedResolution,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error ${response.status}`);
      }

      const data = await response.json();
      const finalImageUrl = data.imageUrl || '';

      if (finalImageUrl) {
        setDestinations((prev) =>
          prev.map((adv) =>
            adv.id === newAdventure.id ? { ...adv, imageUrl: finalImageUrl, loading: false } : adv
          )
        );
        addToast('Travel postcard generated!', 'success');
      } else {
        throw new Error('No image generated');
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate image';
      addToast(errorMessage, 'error');
      setDestinations((prev) =>
        prev.map((adv) =>
          adv.id === newAdventure.id ? { ...adv, loading: false, error: errorMessage } : adv
        )
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentDestination.trim() && !isGenerating) {
      generateAdventure(currentDestination.trim(), currentDescription.trim());
      setCurrentDestination('');
      setCurrentDescription('');
    }
  };

  const handleRestart = () => {
    setSubjects([]);
    setDestinations([]);
    setCurrentDestination('');
    setCurrentDescription('');
    setHasStarted(false);
  };

  const characterCount = subjects.filter((s) => s.type === 'character').length;
  const objectCount = subjects.filter((s) => s.type === 'object').length;

  const toastOverlay = (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-xs font-bold transition-all ${
            toast.type === 'success' ? 'bg-emerald-50 text-emerald-950' : 'bg-rose-50 text-rose-950'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => removeToast(toast.id)}
            className="ml-1 opacity-60 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );

  if (!hasStarted) {
    return (
      <div className="min-h-[calc(100vh-104px)] bg-[#FDFBF7] text-[#141416]">
        {toastOverlay}
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-12">
          <header className="text-center mb-14">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full border-2 border-black mb-6 bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <Plane className="w-10 h-10" />
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-4 tracking-tight leading-none">
              Pet Passport
            </h1>
            <p className="text-lg md:text-xl font-serif italic opacity-80">
              Send your furry friends on a global adventure and create custom travel postcards
            </p>
          </header>

          <div className="grid md:grid-cols-3 gap-8 mb-14">
            {TEMPLATE_IMAGES.map((img, idx) => (
              <div
                key={img.id}
                className={`bg-white p-4 rounded-2xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-transform hover:scale-105 cursor-pointer ${
                  idx === 0 ? '-rotate-2' : idx === 1 ? 'rotate-1' : '-rotate-1'
                }`}
                onClick={() => {
                  setUploadType('character');
                  fileInputRef.current?.click();
                }}
              >
                <div
                  className="bg-black/5 rounded-xl border border-black/10 overflow-hidden mb-4"
                  style={{ aspectRatio: img.aspect_ratio.replace(':', '/') }}
                >
                  <img
                    src={img.imageUrl}
                    alt={img.location}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="text-center">
                  <h3 className="font-bold text-lg uppercase tracking-tight">{img.location}</h3>
                  <div className="font-serif italic text-sm opacity-70 line-clamp-2 mt-1">
                    &ldquo;{img.template_description}&rdquo;
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="max-w-md mx-auto">
            <div className="bg-white p-8 rounded-3xl border-2 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] text-center">
              <h2 className="text-2xl font-bold mb-4">Start Your Adventure</h2>
              <p className="font-serif italic opacity-70 mb-8">
                Upload a clear photo of your pet to begin their global journey.
              </p>

              <button
                type="button"
                onClick={() => {
                  setUploadType('character');
                  fileInputRef.current?.click();
                }}
                className="w-full flex items-center justify-center gap-3 py-5 px-8 rounded-2xl border-2 border-black bg-black text-white font-bold text-base uppercase tracking-wider hover:bg-black/80 transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <Upload className="w-5 h-5" />
                Upload Pet Photo
              </button>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept=".png,.jpg,.jpeg,.webp"
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-104px)] bg-[#FDFBF7] text-[#141416]">
      {toastOverlay}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Subjects & Settings */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-3xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <h2 className="text-xl font-bold mb-2">1. Upload subjects</h2>
              <p className="mb-4 text-xs font-mono opacity-50">
                {characterCount}/5 Pets · {objectCount}/14 Objects
              </p>

              <div className="space-y-3 mb-6 max-h-[400px] overflow-y-auto pr-1">
                {subjects.length === 0 && (
                  <div className="text-center py-8 border-2 border-dashed border-black/10 rounded-2xl">
                    <Camera className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    <p className="text-sm font-serif italic opacity-50">No subjects added yet</p>
                  </div>
                )}
                {subjects.map((s, idx) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 p-2 bg-black/5 rounded-xl border border-black/10 group"
                  >
                    <div className="relative w-12 h-12 shrink-0">
                      <img
                        src={s.url}
                        alt={s.name}
                        className="w-full h-full object-cover rounded-lg border border-black/20"
                      />
                      <div className="absolute -top-2 -left-2 bg-black text-white text-[10px] font-mono px-1 rounded">
                        img_{idx}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={s.name}
                        onChange={(e) => updateSubjectName(s.id, e.target.value)}
                        className="w-full bg-transparent text-sm font-bold focus:outline-none border-b border-transparent focus:border-black rounded px-1"
                      />
                      <div className="text-[10px] uppercase tracking-widest opacity-50 px-1">
                        {s.type}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSubject(s.id)}
                      className="p-2 text-red-500 opacity-60 group-hover:opacity-100 transition-opacity hover:bg-red-50 rounded-lg cursor-pointer"
                      aria-label="Remove subject"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={characterCount >= 5}
                  onClick={() => {
                    setUploadType('character');
                    fileInputRef.current?.click();
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-black font-bold text-xs uppercase tracking-wider hover:bg-black hover:text-white transition-colors disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Pet
                </button>
                <button
                  type="button"
                  disabled={objectCount >= 14}
                  onClick={() => {
                    setUploadType('object');
                    fileInputRef.current?.click();
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-black font-bold text-xs uppercase tracking-wider hover:bg-black hover:text-white transition-colors disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Object
                </button>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept=".png,.jpg,.jpeg,.webp"
                className="hidden"
              />
            </div>

            {showAdvanced && (
              <div className="bg-white p-6 rounded-3xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Edit settings
                </h2>

                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest opacity-50 mb-2">
                      Aspect Ratio
                    </label>
                    <div className="relative">
                      <select
                        value={selectedAspectRatio}
                        onChange={(e) => setSelectedAspectRatio(e.target.value)}
                        className="w-full appearance-none bg-black/5 border-2 border-black rounded-xl py-3 px-4 font-bold focus:outline-none cursor-pointer"
                      >
                        {ASPECT_RATIOS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest opacity-50 mb-2">
                      Resolution
                    </label>
                    <div className="relative">
                      <select
                        value={selectedResolution}
                        onChange={(e) => setSelectedResolution(e.target.value)}
                        className="w-full appearance-none bg-black/5 border-2 border-black rounded-xl py-3 px-4 font-bold focus:outline-none cursor-pointer"
                      >
                        {RESOLUTIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleRestart}
              className="w-full py-4 px-6 rounded-full border-2 border-black font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors flex items-center justify-center gap-2 bg-white/80 cursor-pointer"
            >
              <RefreshCw className="w-5 h-5" />
              Reset Adventure
            </button>
          </div>

          {/* Right Column: Prompt & Results */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <MapPin className="w-6 h-6" />
                  2. Plan their Adventure
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider hover:opacity-70 transition-opacity border-b border-black rounded px-1 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  {showAdvanced ? 'Hide' : 'Show'} Advanced Settings
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest opacity-50 mb-2">
                    Destination
                  </label>
                  <input
                    type="text"
                    value={currentDestination}
                    onChange={(e) => setCurrentDestination(e.target.value)}
                    placeholder="e.g. The Great Wall of China"
                    className="w-full bg-transparent border-b-2 border-black py-3 px-2 text-xl focus:outline-none focus:border-black/50 font-serif italic rounded"
                    disabled={isGenerating}
                  />
                </div>

                {showAdvanced && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest opacity-50 mb-2">
                      Scene Description
                    </label>
                    <textarea
                      value={currentDescription}
                      onChange={(e) => setCurrentDescription(e.target.value)}
                      placeholder="Describe the scene, lighting, and what the subjects are doing..."
                      className="w-full bg-black/5 border-2 border-black rounded-2xl p-4 min-h-[120px] focus:outline-none font-serif italic resize-none"
                      disabled={isGenerating}
                    />
                  </div>
                )}

                <div className="flex justify-end items-center">
                  <button
                    type="submit"
                    disabled={!currentDestination.trim() || subjects.length === 0 || isGenerating}
                    className="w-full sm:w-auto bg-black text-white px-6 sm:px-10 py-4 rounded-full font-bold uppercase tracking-widest disabled:opacity-50 hover:bg-black/80 transition-all flex items-center justify-center gap-3 cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Plane className="w-5 h-5" />
                        3. Generate holiday snap!
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="mt-8 pt-8 border-t border-black/10">
                <p className="text-sm font-bold uppercase tracking-wider opacity-60 mb-4">
                  Inspiration:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((suggestion, idx) => {
                    const petName = subjects.find((s) => s.type === 'character')?.name || 'My pet';
                    const displaySuggestion = suggestion.replace('My pet', petName);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentDestination(displaySuggestion)}
                        className="text-left text-xs py-2 px-4 rounded-full border border-black/20 hover:border-black hover:bg-black/5 transition-colors font-serif italic cursor-pointer"
                      >
                        &ldquo;{displaySuggestion}&rdquo;
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {destinations.length > 0 && (
              <div className="pt-4">
                <div className="flex justify-between items-end gap-4 mb-6">
                  <h2 className="text-3xl font-bold">Travel Album</h2>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                  {destinations.map((dest) => (
                    <div
                      key={dest.id}
                      className="bg-white p-4 rounded-2xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] min-w-0 overflow-hidden"
                    >
                      <div
                        className="bg-black/5 rounded-xl border border-black/10 overflow-hidden relative flex items-center justify-center mb-4 max-h-[600px] min-h-[120px] w-full max-w-full"
                        style={{ aspectRatio: dest.aspectRatio.replace(':', '/') }}
                      >
                        {dest.loading ? (
                          <div className="text-center p-4 sm:p-8 flex flex-col items-center justify-center w-full h-full">
                            <Loader2 className="w-8 h-8 animate-spin mb-4 opacity-50 shrink-0" />
                            <p className="font-serif italic text-sm opacity-70 break-words w-full line-clamp-3">
                              Generating snap of {dest.prompt}
                            </p>
                          </div>
                        ) : dest.error ? (
                          <div className="text-center text-red-600 px-6 py-8">
                            <p className="font-bold mb-2">Adventure Failed</p>
                            <p className="text-sm opacity-80">{dest.error}</p>
                          </div>
                        ) : dest.imageUrl ? (
                          <img
                            src={dest.imageUrl}
                            alt={dest.prompt}
                            className="w-full h-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="px-2 min-w-0">
                        <h3 className="font-bold text-lg uppercase tracking-tight break-words">
                          {dest.prompt}
                        </h3>
                        {dest.description && (
                          <p className="font-serif italic text-sm opacity-70 line-clamp-2 mt-1 break-words">
                            &ldquo;{dest.description}&rdquo;
                          </p>
                        )}
                      </div>
                      <div className="mt-4 pt-4 border-t border-black/10 flex justify-between items-center px-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">
                          Travel Postcard · {dest.aspectRatio}
                        </span>
                        <span className="text-[10px] font-mono opacity-50">
                          {new Date(Number(dest.id)).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PetPassportCreator;

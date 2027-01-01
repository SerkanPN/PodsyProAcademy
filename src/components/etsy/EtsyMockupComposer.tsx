'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Download, ImagePlus, RotateCcw, Sparkles } from 'lucide-react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';

type SceneId =
  | 'minimal-oak'
  | 'gallery-black'
  | 'studio-desk'
  | 'linen-card'
  | 'dark-museum';

type AspectId = '4:3' | '1:1';
type BadgeId = 'none' | 'digital' | 'pod';

interface EtsyMockupComposerProps {
  locale: EtsyCopyLocale;
  niche: string;
  designImageDataUrl: string | null;
  savedMockupDataUrl: string | null;
  onUpdateDesignImage: (dataUrl: string | null) => void;
  onSaveMockupAndContinue: (mockupDataUrl: string) => void;
}

export function EtsyMockupComposer({
  locale,
  niche,
  designImageDataUrl,
  savedMockupDataUrl,
  onUpdateDesignImage,
  onSaveMockupAndContinue,
}: EtsyMockupComposerProps) {
  const c = UNIFIED_COPY[locale].mockupStudio;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [scene, setScene] = useState<SceneId>('minimal-oak');
  const [aspect, setAspect] = useState<AspectId>('4:3');
  const [withMat, setWithMat] = useState(true);
  const [badge, setBadge] = useState<BadgeId>('digital');
  const [headline, setHeadline] = useState(niche || 'Minimalist Wall Art');
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (niche && !headline) {
      setHeadline(niche);
    }
  }, [niche, headline]);

  useEffect(() => {
    if (!designImageDataUrl) {
      setLoadedImage(null);
      return;
    }
    const img = new window.Image();
    img.onload = () => setLoadedImage(img);
    img.onerror = () => setLoadedImage(null);
    img.src = designImageDataUrl;
  }, [designImageDataUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = 1600;
    const height = aspect === '4:3' ? 1200 : 1600;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Background / Studio Wall
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    if (scene === 'minimal-oak') {
      bgGrad.addColorStop(0, '#EFE9E1');
      bgGrad.addColorStop(1, '#DDD2C4');
    } else if (scene === 'gallery-black') {
      bgGrad.addColorStop(0, '#F3F4F6');
      bgGrad.addColorStop(1, '#E2E4E8');
    } else if (scene === 'studio-desk') {
      bgGrad.addColorStop(0, '#ECE5DB');
      bgGrad.addColorStop(0.7, '#E0D6C9');
      bgGrad.addColorStop(1, '#CBBAA5');
    } else if (scene === 'linen-card') {
      bgGrad.addColorStop(0, '#E8DFD3');
      bgGrad.addColorStop(1, '#D5C7B4');
    } else {
      bgGrad.addColorStop(0, '#1D1E22');
      bgGrad.addColorStop(1, '#0F1013');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle gallery spotlight / vignette
    const spot = ctx.createRadialGradient(
      width * 0.45,
      height * 0.35,
      80,
      width * 0.5,
      height * 0.5,
      width * 0.8
    );
    if (scene === 'dark-museum') {
      spot.addColorStop(0, 'rgba(255,244,230,0.14)');
      spot.addColorStop(1, 'rgba(0,0,0,0.45)');
    } else {
      spot.addColorStop(0, 'rgba(255,255,255,0.42)');
      spot.addColorStop(1, 'rgba(0,0,0,0.08)');
    }
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, width, height);

    // 2. Studio desk / surface ledge when applicable
    if (scene === 'studio-desk') {
      const shelfY = height * 0.82;
      ctx.fillStyle = '#B9A389';
      ctx.fillRect(0, shelfY, width, height - shelfY);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, shelfY, width, 10);
    }

    // 3. Frame geometry
    const artAspect = loadedImage ? loadedImage.width / Math.max(1, loadedImage.height) : 0.75;
    const maxFrameH = scene === 'studio-desk' ? height * 0.7 : height * 0.78;
    const maxFrameW = width * 0.64;

    let frameW = maxFrameH * Math.min(1.15, Math.max(0.65, artAspect));
    let frameH = maxFrameH;
    if (frameW > maxFrameW) {
      frameW = maxFrameW;
      frameH = frameW / Math.min(1.15, Math.max(0.65, artAspect));
    }

    const frameX = (width - frameW) / 2;
    const frameY =
      scene === 'studio-desk'
        ? height * 0.82 - frameH - 8
        : (height - frameH) / 2;

    // Drop shadow
    ctx.save();
    ctx.shadowColor = scene === 'dark-museum' ? 'rgba(0,0,0,0.72)' : 'rgba(25,20,15,0.28)';
    ctx.shadowBlur = 55;
    ctx.shadowOffsetX = 18;
    ctx.shadowOffsetY = 28;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.restore();

    // Outer frame molding
    const borderSize = scene === 'linen-card' ? 6 : 28;
    if (scene === 'minimal-oak' || scene === 'studio-desk') {
      ctx.fillStyle = '#B7895A';
      ctx.fillRect(frameX, frameY, frameW, frameH);
      ctx.strokeStyle = '#976B3F';
      ctx.lineWidth = 4;
      ctx.strokeRect(frameX + 2, frameY + 2, frameW - 4, frameH - 4);
    } else if (scene === 'gallery-black' || scene === 'dark-museum') {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(frameX, frameY, frameW, frameH);
      ctx.strokeStyle = '#2B2B30';
      ctx.lineWidth = 4;
      ctx.strokeRect(frameX + 2, frameY + 2, frameW - 4, frameH - 4);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(frameX, frameY, frameW, frameH);
    }

    // Inner mat area
    const matPad = withMat ? Math.round(frameW * 0.085) : 0;
    const paperX = frameX + borderSize;
    const paperY = frameY + borderSize;
    const paperW = frameW - borderSize * 2;
    const paperH = frameH - borderSize * 2;

    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(paperX, paperY, paperW, paperH);

    // Subtle inner bevel around mat opening
    const artX = paperX + matPad;
    const artY = paperY + matPad;
    const artW = paperW - matPad * 2;
    const artH = paperH - matPad * 2;

    if (withMat) {
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 3;
      ctx.strokeRect(artX - 1.5, artY - 1.5, artW + 3, artH + 3);
    }

    // 4. Artwork content inside mat
    if (loadedImage) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(artX, artY, artW, artH);
      ctx.clip();

      const imgRatio = loadedImage.width / Math.max(1, loadedImage.height);
      const boxRatio = artW / Math.max(1, artH);
      let drawW = artW;
      let drawH = artH;
      let drawX = artX;
      let drawY = artY;
      if (imgRatio > boxRatio) {
        drawW = artW;
        drawH = artW / imgRatio;
        drawY = artY + (artH - drawH) / 2;
      } else {
        drawH = artH;
        drawW = artH * imgRatio;
        drawX = artX + (artW - drawW) / 2;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(artX, artY, artW, artH);
      ctx.drawImage(loadedImage, drawX, drawY, drawW, drawH);
      ctx.restore();
    } else {
      // Crisp editorial gallery print preview placeholder from active niche
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(artX, artY, artW, artH);
      ctx.strokeStyle = '#E5DFD5';
      ctx.lineWidth = 2;
      ctx.strokeRect(artX + 24, artY + 24, artW - 48, artH - 48);

      // Decorative sun/arch motif
      ctx.fillStyle = '#F1641E';
      ctx.beginPath();
      ctx.arc(artX + artW / 2, artY + artH * 0.36, Math.min(artW, artH) * 0.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#212121';
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.round(artW * 0.068)}px Georgia, serif`;
      const words = (headline || 'PODSY STUDIO PRINT').toUpperCase().split(/\s+/);
      const lines: string[] = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (test.length > 18 && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const startY = artY + artH * 0.62;
      lines.slice(0, 3).forEach((ln, idx) => {
        ctx.fillText(ln, artX + artW / 2, startY + idx * Math.round(artW * 0.085), artW - 80);
      });

      ctx.fillStyle = '#737373';
      ctx.font = `600 ${Math.round(artW * 0.028)}px system-ui, sans-serif`;
      ctx.fillText('PODSY PRO EDITION · 300 DPI', artX + artW / 2, artY + artH - 54);
    }

    // 5. Optional corner Etsy badge
    if (badge !== 'none') {
      const label = badge === 'digital' ? 'INSTANT DOWNLOAD' : 'ARCHIVAL PRINT';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      const padX = 28;
      const pillW = ctx.measureText(label).width + padX * 2;
      const pillH = 52;
      const pillX = width - pillW - 44;
      const pillY = 44;

      ctx.fillStyle = 'rgba(21, 21, 24, 0.88)';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 26);
      ctx.fill();

      ctx.fillStyle = '#F1641E';
      ctx.beginPath();
      ctx.arc(pillX + 24, pillY + pillH / 2, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + 40, pillY + pillH / 2 + 1);
    }
  }, [scene, aspect, withMat, badge, headline, loadedImage]);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateDesignImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleDownloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `podsy-mockup-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function handleSaveToPipeline() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.88);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
    onSaveMockupAndContinue(jpegUrl);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Controls */}
      <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 lg:col-span-5 dark:border-white/10 dark:bg-[#151518]">
        <div>
          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            {c.artworkLabel}
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#212121] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#111113]"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{c.uploadDesignBtn}</span>
            </button>
            {designImageDataUrl && (
              <button
                type="button"
                onClick={() => onUpdateDesignImage(null)}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{c.clearDesignBtn}</span>
              </button>
            )}
          </div>
        </div>

        {!designImageDataUrl && (
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {c.headlineLabel}
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            {c.sceneLabel}
          </label>
          <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {(Object.keys(c.scenes) as SceneId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setScene(id)}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                  scene === id
                    ? 'border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                    : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 hover:border-neutral-300 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-300'
                }`}
              >
                {c.scenes[id]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {c.aspectLabel}
            </label>
            <div className="mt-1.5 flex gap-1.5">
              {(['4:3', '1:1'] as AspectId[]).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspect(ratio)}
                  className={`flex-1 rounded-lg border py-1.5 font-mono text-xs font-bold transition ${
                    aspect === ratio
                      ? 'border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                      : 'border-neutral-200 bg-[#F5F5F5] text-neutral-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-300'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {c.badgeLabel}
            </label>
            <select
              value={badge}
              onChange={(e) => setBadge(e.target.value as BadgeId)}
              className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 py-1.5 text-xs font-semibold text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
            >
              <option value="digital">{c.badgeOptions.digital}</option>
              <option value="pod">{c.badgeOptions.pod}</option>
              <option value="none">{c.badgeOptions.none}</option>
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3.5 py-2.5 text-xs font-semibold text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200">
          <span>{c.matMarginLabel}</span>
          <input
            type="checkbox"
            checked={withMat}
            onChange={(e) => setWithMat(e.target.checked)}
            className="h-4 w-4 accent-[#F1641E]"
          />
        </label>

        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={handleSaveToPipeline}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F1641E] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314]"
          >
            {justSaved ? <Check className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            <span>{justSaved ? c.savedToast : c.saveContinueBtn}</span>
            {!justSaved && <ArrowRight className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-neutral-200 px-5 py-2 text-xs font-semibold text-[#212121] transition hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{c.downloadPngBtn}</span>
          </button>
        </div>

        {savedMockupDataUrl && (
          <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/80 p-2.5 text-[11px] font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <img
              src={savedMockupDataUrl}
              alt="Saved mockup"
              className="h-10 w-12 rounded object-cover"
            />
            <span>{c.savedToast}</span>
          </div>
        )}
      </div>

      {/* Right Live Canvas Stage */}
      <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
        <canvas
          ref={canvasRef}
          className="max-h-[540px] w-full rounded-lg border border-neutral-200 object-contain dark:border-white/10"
        />
      </div>
    </div>
  );
}

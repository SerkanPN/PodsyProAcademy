'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as fabric from 'fabric';
import { Upload, Trash2 } from 'lucide-react';

const GOOGLE_FONTS = [
  "Dancing Script", "Caveat", "Pacifico", "Satisfy", "Sacramento",
  "Montserrat", "Inter", "Space Mono", "Playfair Display", "Lora"
];

const PRINT_SIZES = [
  { value: '5.83x8.27', label: 'A5 (5.83" x 8.27")' },
  { value: '8.27x11.69', label: 'A4 (8.27" x 11.69")' },
  { value: '11.69x16.54', label: 'A3 (11.69" x 16.54")' },
  { value: '16.54x23.39', label: 'A2 (16.54" x 23.39")' },
  { value: '23.39x33.11', label: 'A1 (23.39" x 33.11")' },
  { value: '5x7', label: '5" x 7"' },
  { value: '6x8', label: '6" x 8"' },
  { value: '8x10', label: '8" x 10"' },
  { value: '9x11', label: '9" x 11"' },
  { value: '11x14', label: '11" x 14"' },
  { value: '11x17', label: '11" x 17"' },
  { value: '11.7x16.5', label: '11.7" x 16.5"' },
  { value: '12x16', label: '12" x 16"' },
  { value: '12x18', label: '12" x 18"' },
  { value: '16x20', label: '16" x 20"' },
  { value: '16x24', label: '16" x 24"' },
  { value: '16.5x23.4', label: '16.5" x 23.4"' },
  { value: '18x24', label: '18" x 24"' },
  { value: '20x30', label: '20" x 30"' },
  { value: '22x34', label: '22" x 34"' },
  { value: '23.4x33.1', label: '23.4" x 33.1"' },
  { value: '24x32', label: '24" x 32"' },
  { value: '24x36', label: '24" x 36"' },
  { value: '26x36', label: '26" x 36"' },
  { value: '28x40', label: '28" x 40"' },
  { value: '30x40', label: '30" x 40"' },
  { value: '40x50', label: '40" x 50"' },
  { value: '50x60', label: '50" x 60"' },
  { value: '60x80', label: '60" x 80"' },
  { value: '68x80', label: '68" x 80"' },
  { value: '88x104', label: '88" x 104"' },
];

const PRESETS = [
  {
    id: 'sweet-trio',
    label: 'Sweet Trio',
    desc: 'Three layered, slightly tilted vintage Polaroid frames with handwritten notes.',
    texts: {
      caption1: 'Summer Sunset',
      caption2: 'Where we laughed',
      caption3: 'Forever Us',
      footer: 'OUR UNFORGETTABLE JOURNEY'
    },
    styling: {
      bg: '#fafaf9',
      frameBg: '#ffffff',
      text: '#1c1917',
      font: 'Caveat',
      layout: 'tilted'
    }
  },
  {
    id: 'minimalist-duo',
    label: 'Minimalist Duo',
    desc: 'Two perfectly aligned, clean structural frames for a modern gallery look.',
    texts: {
      caption1: 'The Beginning',
      caption2: 'The Present',
      caption3: '',
      footer: 'THEN & NOW — EST. 2024'
    },
    styling: {
      bg: '#18181b',
      frameBg: '#f4f4f5',
      text: '#18181b',
      font: 'Montserrat',
      layout: 'duo-clean'
    }
  }
];

const DPI = 300;
const BASE_MAX_W = 550;
const BASE_MAX_H = 750;

interface PolaroidFrameState {
  imgUrl: string | null;
  caption: string;
}

interface OrientedSize {
  w: number;
  h: number;
}

function parseAndOrientSize(value: string, orientation: 'portrait' | 'landscape'): OrientedSize {
  const [w, h] = value.split('x').map(Number);
  if (orientation === 'landscape') {
    return { w: Math.max(w, h), h: Math.min(w, h) };
  }
  return { w: Math.min(w, h), h: Math.max(w, h) };
}

function fitContain(wIn: number, hIn: number, maxW: number, maxH: number) {
  const aspect = wIn / hIn;
  let width = maxW;
  let height = width / aspect;
  if (height > maxH) {
    height = maxH;
    width = height * aspect;
  }
  return { width: Math.round(width), height: Math.round(height) };
}

export default function PolaroidPosterCreator() {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgRectRef = useRef<fabric.Rect | null>(null);

  const isRebuildingRef = useRef<boolean>(false);
  
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    presets: true,
    size: false,
    photos: false,
    textFields: false,
    styling: false
  });

  const [activePreset, setActivePreset] = useState<string>('sweet-trio');

  const [canvasSize, setCanvasSize] = useState<string>('8.27x11.69');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [containerDims, setContainerDims] = useState(() => {
    const { w, h } = parseAndOrientSize('8.27x11.69', 'portrait');
    return fitContain(w, h, BASE_MAX_W, BASE_MAX_H);
  });
  const [zoom, setZoom] = useState<number>(1);

  const [frames, setFrames] = useState<PolaroidFrameState[]>([
    { imgUrl: null, caption: 'SUMMER SUNSET' },
    { imgUrl: null, caption: 'WHERE WE LAUGHED' },
    { imgUrl: null, caption: 'FOREVER US' }
  ]);
  const [footerText, setFooterText] = useState('OUR UNFORGETTABLE JOURNEY');

  const [bgColor, setBgColor] = useState('#fafaf9');
  const [frameBgColor, setFrameBgColor] = useState('#ffffff');
  const [textColor, setTextColor] = useState('#1c1917');
  const [fontFamily, setFontFamily] = useState('Caveat');
  const [layoutStyle, setLayoutStyle] = useState<string>('tilted');

  const showToast = (msg: string) => {
    const el = document.querySelector('.pol-toast') as HTMLElement;
    if (el) {
      el.innerText = msg;
      el.style.opacity = '1';
      el.style.transform = 'translateX(-50%) translateY(0)';
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateX(-50%) translateY(20px)';
      }, 2200);
    }
  };

  const toggleAccordion = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const applyPreset = (presetId: string) => {
    setActivePreset(presetId);
    const preset = PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    setFrames([
      { imgUrl: frames[0].imgUrl, caption: preset.texts.caption1 },
      { imgUrl: frames[1].imgUrl, caption: preset.texts.caption2 },
      { imgUrl: frames[2].imgUrl, caption: preset.texts.caption3 }
    ]);
    setFooterText(preset.texts.footer);

    setBgColor(preset.styling.bg);
    setFrameBgColor(preset.styling.frameBg);
    setTextColor(preset.styling.text);
    setFontFamily(preset.styling.font);
    setLayoutStyle(preset.styling.layout);

    showToast('Preset applied');
  };

  

  useEffect(() => {
    if (!canvasElRef.current) return;

    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: containerDims.width,
      height: containerDims.height,
      backgroundColor: bgColor,
      preserveObjectStacking: true,
      selection: true,
    });
    fabricRef.current = canvas;

    const bgRect = new fabric.Rect({
      left: 0,
      top: 0,
      width: containerDims.width,
      height: containerDims.height,
      fill: bgColor,
      selectable: false,
      evented: false,
    });
    canvas.add(bgRect);
    bgRectRef.current = bgRect;

    drawPolaroidStructure();

    const fontWeightsStr = ':100,100i,300,300i,400,400i,500,500i,600,600i,700,700i,800,800i,900,900i';
    const link = document.createElement('link');
    link.href = `https://fonts.googleapis.com/css?family=${GOOGLE_FONTS.map(f => f.replace(/ /g, '+') + fontWeightsStr).join('|')}&display=swap`;
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    canvas.renderAll();

    return () => {
      canvas.dispose();
    };
  }, [containerDims]);

  const createPolaroidGroup = async (
    cw: number, ch: number,
    fX: number, fY: number, fW: number, fAngle: number,
    imgUrl: string | null, captionText: string
  ): Promise<fabric.Group> => {
    const fH = fW * 1.20;

    const card = new fabric.Rect({
      left: 0,
      top: 0,
      width: fW,
      height: fH,
      rx: 4,
      ry: 4,
      fill: frameBgColor,
      shadow: new fabric.Shadow({
        color: 'rgba(0,0,0,0.15)',
        blur: 15,
        offsetX: 0,
        offsetY: 8
      }),
      selectable: false
    });

    const picPadding = fW * 0.07;
    const picW = fW - picPadding * 2;
    const picH = picW;

    const picPlaceholder = new fabric.Rect({
      left: picPadding,
      top: picPadding,
      width: picW,
      height: picH,
      fill: '#1e1e1e',
      selectable: false
    });

    const caption = new fabric.Text(captionText.toUpperCase(), {
      left: fW / 2,
      top: picPadding + picH + (fH - (picPadding + picH)) / 2,
      originX: 'center',
      originY: 'center',
      fontSize: fW * 0.08,
      fontFamily: fontFamily,
      fontWeight: 'bold',
      fill: textColor,
      selectable: false
    });

    const pGroup = new fabric.Group([card, picPlaceholder, caption], {
      left: fX,
      top: fY,
      originX: 'center',
      originY: 'center',
      angle: fAngle,
      selectable: true,
    });

    if (imgUrl) {
      try {
        const imgObj = await fabric.FabricImage.fromURL(imgUrl, { crossOrigin: 'anonymous' });
        
        const scale = Math.max(picW / imgObj.width!, picH / imgObj.height!);
        imgObj.set({
          left: picPadding,
          top: picPadding,
          scaleX: scale,
          scaleY: scale,
          selectable: false,
          evented: false
        });

        const clipRect = new fabric.Rect({
          left: picPadding,
          top: picPadding,
          width: picW,
          height: picH,
          absolutePositioned: true
        });

        imgObj.clipPath = clipRect;

        pGroup.add(imgObj);
        pGroup.bringObjectToFront(imgObj);
      } catch (err) {
        console.error("Error loading image", err);
      }
    }

    return pGroup;
  };

  const drawPolaroidStructure = async () => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    isRebuildingRef.current = true;

    const objs = canvas.getObjects().filter(o => o !== bgRectRef.current);
    objs.forEach(o => canvas.remove(o));

    const cw = containerDims.width;
    const ch = containerDims.height;

    const cx = cw / 2;
    const cy = ch * 0.40;

    if (layoutStyle === 'tilted') {
      const fW = cw * 0.38;

      const p1 = await createPolaroidGroup(cw, ch, cx - cw * 0.18, cy - 40, fW, -8, frames[0].imgUrl, frames[0].caption);
      const p2 = await createPolaroidGroup(cw, ch, cx + cw * 0.18, cy - 25, fW, 6, frames[1].imgUrl, frames[1].caption);
      const p3 = await createPolaroidGroup(cw, ch, cx, cy + 90, fW, -2, frames[2].imgUrl, frames[2].caption);

      canvas.add(p1, p2, p3);
    } else {
      const fW = cw * 0.36;

      const p1 = await createPolaroidGroup(cw, ch, cx - cw * 0.20, cy, fW, 0, frames[0].imgUrl, frames[0].caption);
      const p2 = await createPolaroidGroup(cw, ch, cx + cw * 0.20, cy, fW, 0, frames[1].imgUrl, frames[1].caption);

      canvas.add(p1, p2);
    }

    const tFooter = new fabric.Text(footerText.toUpperCase(), {
      left: cx,
      top: ch * 0.88,
      originX: 'center',
      fontSize: 12,
      fontFamily: 'Montserrat',
      fontWeight: '700',
      fill: textColor,
      charSpacing: 120,
      selectable: true,
    });
    canvas.add(tFooter);

    canvas.requestRenderAll();
    isRebuildingRef.current = false;
  };

  useEffect(() => {
    if (canvasElRef.current) {
      drawPolaroidStructure();
    }
  }, [
    frames, footerText, bgColor, frameBgColor, textColor, fontFamily, layoutStyle
  ]);

  const handlePhotoUpload = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const url = ev.target?.result as string;
      setFrames(prev => {
        const next = [...prev];
        next[index] = { ...next[index], imgUrl: url };
        return next;
      });
      showToast(`Photo ${index + 1} uploaded.`);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (index: number) => {
    setFrames(prev => {
      const next = [...prev];
      next[index] = { ...next[index], imgUrl: null };
      return next;
    });
    showToast(`Photo ${index + 1} removed.`);
  };

  const updateCaption = (index: number, val: string) => {
    setFrames(prev => {
      const next = [...prev];
      next[index] = { ...next[index], caption: val };
      return next;
    });
  };

  const handleSizeOrOrientationChange = (newSize: string, newOrient: 'portrait' | 'landscape') => {
    
    setCanvasSize(newSize);
    setOrientation(newOrient);

    const { w, h } = parseAndOrientSize(newSize, newOrient);
    const dims = fitContain(w, h, BASE_MAX_W, BASE_MAX_H);
    setContainerDims(dims);

    const canvas = fabricRef.current;
    if (!canvas) return;

    canvas.setDimensions({ width: dims.width * zoom, height: dims.height * zoom });
    if (bgRectRef.current) {
      bgRectRef.current.set({ width: dims.width, height: dims.height });
      bgRectRef.current.set('dirty', true);
    }
  };

  return (
    <div className="soundwave-poster-page">
      <style>{`
        .soundwave-poster-page {
          --panel-bg: #0d0d0d;
          --panel-border: #1e1e1e;
          --spotify-text: #ffffff;
          --spotify-subtext: #8a8a8a;
          --accent: #1DB954;
          --input-bg: #161616;
          --input-border: #262626;
          display: flex;
          height: calc(100vh - 104px); min-height: 680px;
          width: 100%;
          background: #000;
          color: var(--spotify-text);
          font-family: 'DM Sans', sans-serif;
          overflow: hidden;
        }
        .soundwave-poster-page.locked-mode #panel,
        .soundwave-poster-page.locked-mode #props-panel {
          display: none;
        }
        .soundwave-poster-page.locked-mode #canvas-area {
          padding-top: 100px;
        }
        .soundwave-poster-page #panel {
          width: 300px;
          min-width: 300px;
          background: var(--panel-bg);
          border-right: 1px solid var(--panel-border);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }
        .soundwave-poster-page #panel::-webkit-scrollbar { width: 3px; }
        .soundwave-poster-page #panel::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
        .soundwave-poster-page .panel-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 16px; border-bottom: 1px solid var(--panel-border); flex-shrink: 0;
        }
        .soundwave-poster-page .title-group { display: flex; align-items: center; gap: 8px; }
        .soundwave-poster-page .title-group h1 {
          font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin: 0;
        }
        .soundwave-poster-page .back-btn {
          background: none; border: 1px solid var(--panel-border); color: var(--spotify-subtext);
          font-size: 11px; padding: 6px 10px; border-radius: 6px; cursor: pointer; font-family: inherit;
          transition: all 0.15s;
        }
        .soundwave-poster-page .back-btn:hover { color: var(--spotify-text); border-color: #333; }

        .soundwave-poster-page .form-row { padding: 0 16px 12px; }
        .soundwave-poster-page .form-row label {
          display: block; font-size: 10px; color: var(--spotify-subtext); margin-bottom: 5px;
          text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600;
        }
        .soundwave-poster-page .form-row input[type=text],
        .soundwave-poster-page .form-row select,
        .soundwave-poster-page .form-row textarea {
          width: 100%; background: var(--input-bg); border: 1px solid var(--input-border);
          border-radius: 6px; color: var(--spotify-text); padding: 8px 10px; font-size: 12px;
          font-family: inherit; outline: none; transition: border-color 0.15s; box-sizing: border-box;
        }
        .soundwave-poster-page .form-row input[type=text]:focus,
        .soundwave-poster-page .form-row select:focus,
        .soundwave-poster-page .form-row textarea:focus { border-color: var(--accent); }
        .soundwave-poster-page .form-row select option { background: #1a1a1a; }

        .soundwave-poster-page .color-row { display: flex; gap: 8px; align-items: center; padding: 0 16px 12px; }
        .soundwave-poster-page .color-row input[type=color] {
          width: 34px; height: 30px; border: none; border-radius: 6px; padding: 2px;
          background: var(--input-bg); cursor: pointer; flex-shrink: 0;
        }
        .soundwave-poster-page .color-row input[type=text] {
          flex: 1; background: var(--input-bg); border: 1px solid var(--input-border);
          border-radius: 6px; color: var(--spotify-text); padding: 6px 8px; font-size: 11px; font-family: inherit;
        }

        .soundwave-poster-page .btn {
          border: none; border-radius: 6px; padding: 9px 14px; font-size: 12px; font-weight: 600;
          cursor: pointer; font-family: inherit; transition: opacity 0.15s;
        }
        .soundwave-poster-page .btn:hover { opacity: 0.85; }
        .soundwave-poster-page .btn-primary { background: var(--accent); color: #000; }
        .soundwave-poster-page .btn-secondary {
          background: var(--input-bg); color: var(--spotify-text); border: 1px solid var(--input-border); flex: 1;
        }

        .soundwave-poster-page .canvas-header-actions {
          display: flex; gap: 8px; margin-bottom: 24px; z-index: 50; position: relative;
        }
        .soundwave-poster-page .btn-masterpiece {
          background: linear-gradient(to right, #4f46e5, #9333ea);
          color: white;
          padding: 12px 32px;
          font-size: 14px;
          border-radius: 30px;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          box-shadow: 0 10px 25px rgba(79, 70, 229, 0.4);
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .soundwave-poster-page .btn-masterpiece:hover {
          transform: translateY(-2px);
          box-shadow: 0 15px 30px rgba(79, 70, 229, 0.6);
        }

        .soundwave-poster-page #canvas-area {
          flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
          background: #0d0d0d; padding: 30px; overflow: auto; position: relative;
        }
        .soundwave-poster-page #canvas-area::before {
          content: ''; position: absolute; inset: 0;
          background: radial-gradient(ellipse at center, #1a1a1a 0%, #0d0d0d 70%); pointer-events: none;
        }
        .soundwave-poster-page #poster-wrapper {
          position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 20px;
          padding: 40px;
        }
        .soundwave-poster-page #poster-container {
          position: relative; overflow: hidden;
          box-shadow: 0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.05);
          border-radius: 4px;
          transform-origin: center center;
          transition: transform 0.15s ease-out, width 0.4s cubic-bezier(0.4,0,0.2,1), height 0.4s cubic-bezier(0.4,0,0.2,1);
        }

        .soundwave-poster-page .accordion-btn {
          width: 100%; background: none; border: none; color: var(--spotify-subtext);
          font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
          text-align: left; padding: 16px; cursor: pointer; display: flex; justify-content: space-between;
          align-items: center; border-bottom: 1px solid var(--panel-border); font-family: 'DM Sans', sans-serif;
          transition: color 0.15s;
        }
        .soundwave-poster-page .accordion-btn:hover { color: var(--spotify-text); }
        .soundwave-poster-page .accordion-btn .arrow { font-size: 9px; transition: transform 0.2s; }
        .soundwave-poster-page .accordion-btn.open .arrow { transform: rotate(180deg); }
        .soundwave-poster-page .accordion-content { display: none; padding: 14px 0; border-bottom: 1px solid var(--panel-border); }
        .soundwave-poster-page .accordion-content.open { display: block; }

        .orient-group { display: flex; gap: 8px; margin-top: 8px; }

        .review-modal-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.95); backdrop-filter: blur(15px);
          display: flex; align-items: flex-start; justify-content: center; z-index: 9999; overflow-y: auto; padding: 40px 20px;
        }
        .review-modal-content {
          max-width: 900px; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 30px;
        }
        .review-warning-box {
          background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2);
          padding: 16px 24px; border-radius: 12px; display: flex; gap: 16px; align-items: center; width: 100%;
        }
        .review-preview-img {
          width: auto; max-height: 75vh; object-fit: contain; box-shadow: 0 20px 60px rgba(0,0,0,0.8);
          border: 1px solid rgba(255,255,255,0.1); border-radius: 4px;
        }
        .review-action-area {
          width: 100%; display: flex; flex-direction: column; align-items: center; gap: 24px;
        }
        .review-checkbox-wrapper {
          display: flex; align-items: center; gap: 12px; cursor: pointer;
          background: #1a1a1a; padding: 16px 24px; border-radius: 12px; border: 1px solid #333; transition: border-color 0.2s;
          width: 100%; justify-content: center;
        }
        .review-checkbox-wrapper input[type=checkbox] { width: 24px; height: 24px; accent-color: var(--accent); cursor: pointer; }
        .review-btn-grid { display: flex; gap: 12px; width: 100%; justify-content: center; flex-wrap: wrap; }
        .review-btn-grid button {
          padding: 16px 32px; border-radius: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.1em; font-size: 14px; min-width: 240px;
        }

        .readonly-banner {
          position: fixed; top: 24px; left: 50%; transform: translateX(-50%);
          background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3);
          color: #fca5a5; padding: 16px 24px; border-radius: 16px; display: flex; align-items: center; justify-content: space-between;
          max-width: 800px; width: 90%; box-shadow: 0 10px 30px rgba(0,0,0,0.8); z-index: 1000; backdrop-filter: blur(10px);
        }
        .pol-toast {
          position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(20px);
          background: var(--accent); color: #000; padding: 10px 20px; border-radius: 24px;
          font-size: 13px; font-weight: 600; opacity: 0; transition: all 0.3s; z-index: 9999; pointer-events: none;
        }
        .file-generator-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.85); backdrop-filter: blur(10px);
          display: flex; flex-direction: column; align-items: center; justify-content: center; z-index: 10000;
        }

        .upload-compact-btn {
          display: inline-flex; align-items: center; gap: 6px; background: var(--input-bg);
          border: 1px solid var(--input-border); color: #fff; padding: 6px 12px; border-radius: 6px;
          font-size: 11px; cursor: pointer; transition: all 0.15s; font-family: inherit; font-weight: 600;
        }
        .upload-compact-btn:hover { border-color: var(--accent); }
      `}</style>

      <div id="panel" >
        <div className="panel-header">
          <div className="title-group">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <h1>Polaroid Gallery</h1>
          </div>
          
        </div>

        <button className={`accordion-btn${openSections.presets ? ' open' : ''}`} onClick={() => toggleAccordion('presets')}>
          &#127912; Templates & Presets<span className="arrow">&#9660;</span>
        </button>
        <div className={`accordion-content${openSections.presets ? ' open' : ''}`}>
          <div className="form-row">
            <label>Select Theme</label>
            <select value={activePreset} onChange={(e) => applyPreset(e.target.value)}>
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
            <p style={{ fontSize: '10px', color: 'var(--spotify-subtext)', marginTop: '8px', lineHeight: '1.4' }}>
              {PRESETS.find(p => p.id === activePreset)?.desc}
            </p>
          </div>
        </div>

        <button className={`accordion-btn${openSections.size ? ' open' : ''}`} onClick={() => toggleAccordion('size')}>
          &#128208; Canvas Size<span className="arrow">&#9660;</span>
        </button>
        <div className={`accordion-content${openSections.size ? ' open' : ''}`}>
          <div className="form-row">
            <label>Print Size</label>
            <select value={canvasSize} onChange={(e) => handleSizeOrOrientationChange(e.target.value, orientation)}>
              {PRINT_SIZES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <div className="orient-group">
              <button 
                className={`btn ${orientation === 'portrait' ? 'btn-primary' : 'btn-secondary'}`} 
                onClick={() => handleSizeOrOrientationChange(canvasSize, 'portrait')}
              >
                Portrait
              </button>
              <button 
                className={`btn ${orientation === 'landscape' ? 'btn-primary' : 'btn-secondary'}`} 
                onClick={() => handleSizeOrOrientationChange(canvasSize, 'landscape')}
              >
                Landscape
              </button>
            </div>
          </div>
        </div>

        <button className={`accordion-btn${openSections.photos ? ' open' : ''}`} onClick={() => toggleAccordion('photos')}>
          &#128247; Upload Photos<span className="arrow">&#9660;</span>
        </button>
        <div className={`accordion-content${openSections.photos ? ' open' : ''}`}>
          {frames.slice(0, layoutStyle === 'tilted' ? 3 : 2).map((frame, idx) => (
            <div className="form-row" key={`photo-ctrl-${idx}`} style={{ borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px', marginBottom: '12px' }}>
              <label style={{ color: 'var(--accent)', fontWeight: 'bold' }}>Polaroid Frame {idx + 1}</label>
              <div className="flex gap-2 items-center mt-2">
                <button className="upload-compact-btn" onClick={() => document.getElementById(`pol-upload-${idx}`)?.click()}>
                  <Upload className="w-3.5 h-3.5" /> Upload
                </button>
                <input type="file" id={`pol-upload-${idx}`} accept="image/*" onChange={(e) => handlePhotoUpload(idx, e)} style={{ display: 'none' }} />
                
                {frame.imgUrl && (
                  <button className="trash-btn" onClick={() => removePhoto(idx)} title="Remove Photo">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="mt-3">
                <label>Frame Caption</label>
                <input type="text" value={frame.caption} onChange={(e) => updateCaption(idx, e.target.value)} />
              </div>
            </div>
          ))}
        </div>

        <button className={`accordion-btn${openSections.textFields ? ' open' : ''}`} onClick={() => toggleAccordion('textFields')}>
          &#128294; Typography Contents<span className="arrow">&#9660;</span>
        </button>
        <div className={`accordion-content${openSections.textFields ? ' open' : ''}`}>
          <div className="form-row">
            <label>Footer Stamp</label>
            <input type="text" value={footerText} onChange={(e) => setFooterText(e.target.value)} />
          </div>
        </div>

        <button className={`accordion-btn${openSections.styling ? ' open' : ''}`} onClick={() => toggleAccordion('styling')}>
          &#127912; Styles & Colors<span className="arrow">&#9660;</span>
        </button>
        <div className={`accordion-content${openSections.styling ? ' open' : ''}`}>
          <div className="form-row">
            <label>Gallery Layout</label>
            <select value={layoutStyle} onChange={(e) => setLayoutStyle(e.target.value)}>
              <option value="tilted">Sweet Trio (3 Frames Tilted)</option>
              <option value="duo-clean">Minimalist Duo (2 Frames Straight)</option>
            </select>
          </div>
          <div className="form-row">
            <label>Handwritten Font</label>
            <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
              {GOOGLE_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div className="form-row">
            <label>Canvas Background</label>
            <div className="color-row">
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
              <input type="text" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <label>Polaroid Card Color</label>
            <div className="color-row">
              <input type="color" value={frameBgColor} onChange={(e) => setFrameBgColor(e.target.value)} />
              <input type="text" value={frameBgColor} onChange={(e) => setFrameBgColor(e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <label>Ink Text Color</label>
            <div className="color-row">
              <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
              <input type="text" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      <div id="canvas-area" ref={containerRef} >
        

        <div id="poster-wrapper">
          <div id="poster-container" style={{ 
            width: containerDims.width * zoom, 
            height: containerDims.height * zoom
          }}>
            <canvas ref={canvasElRef} />
          </div>
        </div>
      </div>

      <div className="pol-toast" style={{
        position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%) translateY(20px)',
        background: 'var(--accent)', color: '#000', padding: '10px 20px', borderRadius: '24px',
        fontSize: '13px', fontWeight: 600, opacity: 0, transition: 'all 0.3s', zIndex: 9999, pointerEvents: 'none'
      }}>Done</div>
    </div>
  );
}

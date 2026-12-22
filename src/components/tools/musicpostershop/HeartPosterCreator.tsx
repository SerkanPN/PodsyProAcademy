'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as fabric from 'fabric';


const GOOGLE_FONTS = [
  "Dancing Script", "Caveat", "Pacifico", "Satisfy", "Sacramento",
  "Montserrat", "Inter", "Space Mono", "Playfair Display", "Lora", "Prata"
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
    id: 'unconditional-vows',
    label: 'Unconditional Vows',
    desc: 'Deep red typographic heart containing your personal wedding vows.',
    texts: {
      title: 'EMILY & MICHAEL',
      date: 'OCTOBER 24, 2026',
      sub: 'OUR WEDDING VOWS',
      body: 'I EMILY, TAKE YOU MICHAEL, TO BE MY WEDDED HUSBAND, TO HAVE AND TO HOLD FROM THIS DAY FORWARD, FOR BETTER, FOR WORSE, FOR RICHER, FOR POORER, IN SICKNESS AND IN HEALTH, TO LOVE AND TO CHERISH, TILL DEATH DO US PART. I PROMISE TO TRUST YOU, HONOR YOU, AND LAUGH WITH YOU IN ALL CIRCUMSTANCES. OUR ADVENTURE HAS ONLY JUST BEGUN. I GAVE YOU MY HEART IN THE VERY FIRST SECOND, AND I PROMISE TO KEEP HOLDING YOUR HAND THROUGH EVERY STORM AND SUNSET.',
      footer: 'FOREVER & ALWAYS'
    },
    styling: {
      bg: '#fcfbf7', 
      heartColor: '#991b1b', 
      textColor: '#1c1917',
      font: 'Playfair Display'
    }
  },
  {
    id: 'first-dance-lyrics',
    label: 'First Dance Lyrics',
    desc: 'Charcoal minimalist heart containing the full lyrics of your wedding song.',
    texts: {
      title: 'SARAH & JOHN',
      date: 'SEPTEMBER 12, 2024',
      sub: 'PERFECT BY ED SHEERAN',
      body: 'I FOUND A LOVE FOR ME. DARLING, JUST DIVE RIGHT IN AND FOLLOW MY LEAD. I FOUND A GIRL, BEAUTIFUL AND SWEET. I NEVER KNEW YOU WERE THE SOMEONE WAITING FOR ME. COZ WE WERE JUST KIDS WHEN WE FELL IN LOVE, NOT KNOWING WHAT IT WAS. I WILL NOT GIVE YOU UP THIS TIME. BUT DARLING, JUST KISS ME SLOW, YOUR HEART IS ALL I OWN, AND IN YOUR EYES, YOU ARE HOLDING MINE. BABY, I AM DANCING IN THE DARK WITH YOU BETWEEN MY ARMS, BAREFOOT ON THE GRASS, LISTENING TO OUR FAVORITE SONG.',
      footer: 'THE FIRST DANCE'
    },
    styling: {
      bg: '#fafafa', 
      heartColor: '#171717', 
      textColor: '#262626',
      font: 'Montserrat'
    }
  },
  {
    id: 'mothers-appreciation',
    label: "A Mother's Love",
    desc: "Soft rose palette for thank-you letters and Mother's Day gifts.",
    texts: {
      title: 'DEAREST MOM',
      date: 'MOTHER\'S DAY 2025',
      sub: 'A TRIBUTE TO YOUR LOVE',
      body: 'THANK YOU FOR THE ENDLESS SACRIFICES, THE UNCONDITIONAL LOVE, AND THE WARM HUGS THAT MAKE EVERYTHING BETTER. YOU HAVE BEEN MY ANCHOR IN EVERY STORM AND MY LARGEST INSPIRATION IN LIFE. EVERY SINGLE SUCCESS I COMPLETED BELONGS TO YOUR FAITH IN ME. I PROMISE TO BRING GLORY TO YOUR NAME AND TO HOLD YOUR WISDOM IN EVERY CORNER OF MY HEART. THANK YOU FOR BEING MY HERO AND MY COZIEST COMPASS.',
      footer: 'WE LOVE YOU TO THE MOON & BACK'
    },
    styling: {
      bg: '#fff5f5', 
      heartColor: '#be123c', 
      textColor: '#4c0519',
      font: 'Caveat'
    }
  }
];

const DPI = 300;
const BASE_MAX_W = 550;
const BASE_MAX_H = 750;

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

export default function HeartPosterCreator() {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgRectRef = useRef<fabric.Rect | null>(null);

  const isRebuildingRef = useRef<boolean>(false);
  
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    presets: true,
    size: false,
    textFields: false,
    styling: false
  });

  const [activePreset, setActivePreset] = useState<string>('unconditional-vows');

  const [canvasSize, setCanvasSize] = useState<string>('8.27x11.69');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [containerDims, setContainerDims] = useState(() => {
    const { w, h } = parseAndOrientSize('8.27x11.69', 'portrait');
    return fitContain(w, h, BASE_MAX_W, BASE_MAX_H);
  });
  const [zoom, setZoom] = useState<number>(1);

  const [titleText, setTitleText] = useState('EMILY & MICHAEL');
  const [dateText, setDateText] = useState('OCTOBER 24, 2026');
  const [subText, setSubText] = useState('OUR WEDDING VOWS');
  const [bodyText, setBodyText] = useState('I EMILY, TAKE YOU MICHAEL, TO BE MY WEDDED HUSBAND, TO HAVE AND TO HOLD FROM THIS DAY FORWARD, FOR BETTER, FOR WORSE, FOR RICHER, FOR POORER, IN SICKNESS AND IN HEALTH, TO LOVE AND TO CHERISH, TILL DEATH DO US PART. I PROMISE TO TRUST YOU, HONOR YOU, AND LAUGH WITH YOU IN ALL CIRCUMSTANCES. OUR ADVENTURE HAS ONLY JUST BEGUN. I GAVE YOU MY HEART IN THE VERY FIRST SECOND, AND I PROMISE TO KEEP HOLDING YOUR HAND THROUGH EVERY STORM AND SUNSET.');
  const [footerText, setFooterText] = useState('FOREVER & ALWAYS');

  const [bgColor, setBgColor] = useState('#fcfbf7');
  const [heartColor, setHeartColor] = useState('#991b1b');
  const [textColor, setTextColor] = useState('#1c1917');
  const [fontFamily, setFontFamily] = useState('Playfair Display');

  const showToast = (msg: string) => {
    const el = document.querySelector('.heart-toast') as HTMLElement;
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

    setTitleText(preset.texts.title);
    setDateText(preset.texts.date);
    setSubText(preset.texts.sub);
    setBodyText(preset.texts.body);
    setFooterText(preset.texts.footer);

    setBgColor(preset.styling.bg);
    setHeartColor(preset.styling.heartColor);
    setTextColor(preset.styling.textColor);
    setFontFamily(preset.styling.font);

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

    drawHeartStructure();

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

  const drawHeartStructure = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    isRebuildingRef.current = true;

    const objs = canvas.getObjects().filter(o => o !== bgRectRef.current);
    objs.forEach(o => canvas.remove(o));

    const cw = containerDims.width;
    const ch = containerDims.height;

    const cx = cw / 2;
    const cy = ch * 0.40;

    const drawText = (txt: string, yPos: number, size: number, weight: string, color: string, spacing = 80) => {
      const obj = new fabric.Text(txt.toUpperCase(), {
        left: cx,
        top: yPos,
        originX: 'center',
        fontSize: size,
        fontFamily: fontFamily,
        fontWeight: weight,
        fill: color,
        charSpacing: spacing,
        selectable: true,
      });
      canvas.add(obj);
      return obj;
    };

    const drawTypographyHeart = () => {
      const heartW = cw * 0.58;
      const heartH = heartW;

      const heartSVGPath = 'M 12 21.35 l -1.45 -1.32 C 5.4 15.36 2 12.28 2 8.5 C 2 5.42 4.42 3 7.5 3 c 1.74 0 3.41 0.81 4.5 2.09 C 13.09 3.81 14.76 3 16.5 3 C 19.58 3 22 5.42 22 8.5 c 0 3.78 -3.4 6.86 -8.55 11.54 L 12 21.35 z';
      
      const clipPath = new fabric.Path(heartSVGPath, {
        left: cx,
        top: cy,
        width: 24,
        height: 24,
        originX: 'center',
        originY: 'center',
        scaleX: heartW / 20,
        scaleY: heartH / 20,
        absolutePositioned: true
      });

      const cleanText = bodyText.toUpperCase().replace(/\n/g, ' ').trim();
      const repetitions = Math.max(3, Math.ceil(4000 / (cleanText.length || 1)));
      const repeatingText = Array(repetitions).fill(cleanText).join(' ');

      const textBlock = new fabric.Textbox(repeatingText, {
        left: cx,
        top: cy,
        width: heartW * 1.35, 
        originX: 'center',
        originY: 'center',
        textAlign: 'justify',
        fontSize: heartW * 0.038, 
        fontFamily: fontFamily,
        fontWeight: '700',
        fill: heartColor,
        lineHeight: 1.15,
        selectable: true,
      });

      textBlock.clipPath = clipPath;

      canvas.add(textBlock);
    };

    drawTypographyHeart();

    drawText(titleText, ch * 0.74, 18, '900', textColor, 100);
    drawText(subText, ch * 0.78, 11, '600', textColor, 80);
    drawText(dateText, ch * 0.82, 10, '500', textColor, 60);

    const sepLine = new fabric.Line([cw * 0.35, ch * 0.85, cw * 0.65, ch * 0.85], {
      stroke: heartColor,
      strokeWidth: 1.5,
      selectable: false
    });
    canvas.add(sepLine);

    drawText(footerText, ch * 0.88, 10, '700', textColor, 100);

    canvas.requestRenderAll();
    isRebuildingRef.current = false;
  };

  useEffect(() => {
    if (canvasElRef.current) {
      drawHeartStructure();
    }
  }, [
    titleText, dateText, subText, bodyText, 
    footerText, bgColor, heartColor, textColor, fontFamily
  ]);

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
        .heart-toast {
          position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(20px);
          background: var(--accent); color: #000; padding: 10px 20px; border-radius: 24px;
          font-size: 13px; font-weight: 600; opacity: 0; transition: all 0.3s; z-index: 9999; pointer-events: none;
        }
        .file-generator-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.85); backdrop-filter: blur(10px);
          display: flex; flex-direction: column; align-items: center; justify-content: center; z-index: 10000;
        }
      `}</style>

      <div id="panel" >
        <div className="panel-header">
          <div className="title-group">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <h1>Heart Typography</h1>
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

        <button className={`accordion-btn${openSections.textFields ? ' open' : ''}`} onClick={() => toggleAccordion('textFields')}>
          &#128294; Typography Contents<span className="arrow">&#9660;</span>
        </button>
        <div className={`accordion-content${openSections.textFields ? ' open' : ''}`}>
          <div className="form-row">
            <label>Main Headline</label>
            <input type="text" value={titleText} onChange={(e) => setTitleText(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Date String</label>
            <input type="text" value={dateText} onChange={(e) => setDateText(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Sub-Headline</label>
            <input type="text" value={subText} onChange={(e) => setSubText(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Heart Mask Letters / Vows</label>
            <textarea value={bodyText} onChange={(e) => setBodyText(e.target.value)}
              style={{
                width: '100%', background: 'var(--input-bg)', border: '1px solid var(--input-border)',
                borderRadius: '6px', color: 'var(--spotify-text)', padding: '8px 10px', fontSize: '11px',
                fontFamily: 'inherit', minHeight: '130px', resize: 'vertical', outline: 'none'
              }}
            />
          </div>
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
            <label>Font Family</label>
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
            <label>Typographic Heart Color</label>
            <div className="color-row">
              <input type="color" value={heartColor} onChange={(e) => setHeartColor(e.target.value)} />
              <input type="text" value={heartColor} onChange={(e) => setHeartColor(e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <label>Main Text Color</label>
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

      <div className="heart-toast" style={{
        position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%) translateY(20px)',
        background: 'var(--accent)', color: '#000', padding: '10px 20px', borderRadius: '24px',
        fontSize: '13px', fontWeight: 600, opacity: 0, transition: 'all 0.3s', zIndex: 9999, pointerEvents: 'none'
      }}>Done</div>
    </div>
  );
}

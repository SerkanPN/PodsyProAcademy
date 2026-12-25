'use client';

import type { UnifiedOverlayLayer } from '@/lib/tools/unified-studio-types';

export function UnifiedShapeSvg({ layer }: { layer: UnifiedOverlayLayer }) {
  const kind = layer.shapeKind || 'rect';
  const fill = layer.bgOpacity > 0 ? layer.color : 'none';
  const stroke = layer.borderWidth > 0 ? layer.borderColor || layer.color : 'none';
  const sw = Math.max(0, layer.borderWidth || 0);

  if (kind === 'circle') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
        <ellipse cx="50" cy="50" rx="48" ry="48" fill={fill} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'rounded-rect' || kind === 'pill') {
    const rx = kind === 'pill' ? 50 : Math.min(40, layer.borderRadius || 12);
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
        <rect x="2" y="2" width="96" height="96" rx={rx} fill={fill} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'triangle') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
        <polygon points="50,4 96,96 4,96" fill={layer.color} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'diamond') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
        <polygon points="50,2 98,50 50,98 2,50" fill={layer.color} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'hexagon') {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3;
      return `${50 + Math.cos(a) * 47},${50 + Math.sin(a) * 47}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <polygon points={pts} fill={layer.color} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'line' || kind === 'dashed-line') {
    return (
      <svg viewBox="0 0 100 12" className="h-full w-full" preserveAspectRatio="none">
        <line
          x1="0"
          y1="6"
          x2="100"
          y2="6"
          stroke={layer.color}
          strokeWidth="4"
          strokeDasharray={kind === 'dashed-line' ? '8 5' : undefined}
        />
      </svg>
    );
  }
  if (kind === 'double-line') {
    return (
      <svg viewBox="0 0 100 20" className="h-full w-full" preserveAspectRatio="none">
        <line x1="0" y1="5" x2="100" y2="5" stroke={layer.color} strokeWidth="2.5" />
        <line x1="0" y1="15" x2="100" y2="15" stroke={layer.color} strokeWidth="2.5" />
      </svg>
    );
  }
  if (kind === 'frame-border' || kind === 'double-frame') {
    const fw = Math.max(1.2, Math.min(8, (layer.borderWidth || 3) * 0.7));
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
        <rect x="2" y="2" width="96" height="96" fill="none" stroke={layer.color} strokeWidth={fw} />
        {kind === 'double-frame' && (
          <rect x="6" y="6" width="88" height="88" fill="none" stroke={layer.color} strokeWidth={fw * 0.45} />
        )}
      </svg>
    );
  }
  if (kind === 'corner-ornament') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <path d="M10 92 L10 10 L92 10" fill="none" stroke={layer.color} strokeWidth="6" />
        <circle cx="24" cy="24" r="6" fill={layer.color} />
      </svg>
    );
  }
  if (kind === 'star') {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 === 0 ? 48 : 21;
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <polygon points={pts} fill={layer.color} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'sparkle') {
    const pts = Array.from({ length: 8 }, (_, i) => {
      const r = i % 2 === 0 ? 48 : 13;
      const a = (Math.PI * i) / 4 - Math.PI / 2;
      return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <polygon points={pts} fill={layer.color} />
      </svg>
    );
  }
  if (kind === 'heart') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <path
          d="M50 88 C18 64 4 40 16 20 C26 6 44 10 50 26 C56 10 74 6 84 20 C96 40 82 64 50 88 Z"
          fill={layer.color}
          stroke={stroke}
          strokeWidth={sw}
        />
      </svg>
    );
  }
  if (kind === 'badge' || kind === 'wax-seal') {
    const teeth = kind === 'wax-seal' ? 20 : 16;
    const inner = kind === 'wax-seal' ? 43 : 40;
    const pts = Array.from({ length: teeth * 2 }, (_, i) => {
      const r = i % 2 === 0 ? 48 : inner;
      const a = (Math.PI * i) / teeth - Math.PI / 2;
      return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <polygon points={pts} fill={layer.color} />
        <circle cx="50" cy="50" r="32" fill="none" stroke={layer.borderColor || 'rgba(255,255,255,0.75)'} strokeWidth="2.8" />
        {layer.caption && (
          <text x="50" y="53" textAnchor="middle" fill={layer.borderColor || '#FFFFFF'} fontSize="11" fontWeight="700">
            {layer.caption.slice(0, 12)}
          </text>
        )}
      </svg>
    );
  }
  if (kind === 'stamp-oval') {
    return (
      <svg viewBox="0 0 160 80" className="h-full w-full">
        <ellipse cx="80" cy="40" rx="76" ry="36" fill="none" stroke={layer.color} strokeWidth="4" />
        <ellipse cx="80" cy="40" rx="68" ry="29" fill="none" stroke={layer.color} strokeWidth="1.5" />
        <text x="80" y="45" textAnchor="middle" fill={layer.color} fontSize="13" fontWeight="700" letterSpacing="1.5">
          {(layer.caption || 'ARCHIVE EDITION').toUpperCase()}
        </text>
      </svg>
    );
  }
  if (kind === 'ribbon') {
    return (
      <svg viewBox="0 0 200 50" className="h-full w-full" preserveAspectRatio="none">
        <polygon points="0,0 200,0 182,25 200,50 0,50 18,25" fill={layer.color} />
        {layer.caption && (
          <text x="100" y="30" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700" letterSpacing="2">
            {layer.caption.toUpperCase()}
          </text>
        )}
      </svg>
    );
  }
  if (kind === 'vinyl-mark') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <circle cx="50" cy="50" r="48" fill={layer.color} />
        <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="50" cy="50" r="33" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="50" cy="50" r="26" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="50" cy="50" r="16" fill="#F1641E" />
        <circle cx="50" cy="50" r="4.5" fill="#FFFFFF" />
      </svg>
    );
  }
  if (kind === 'cassette-reel') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <circle cx="50" cy="50" r="48" fill={layer.color} />
        <circle cx="50" cy="50" r="20" fill="#FFFFFF" />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const a = (deg * Math.PI) / 180;
          return <circle key={deg} cx={50 + Math.cos(a) * 14} cy={50 + Math.sin(a) * 14} r="3.5" fill={layer.color} />;
        })}
      </svg>
    );
  }
  if (kind === 'film-strip') {
    return (
      <svg viewBox="0 0 280 48" className="h-full w-full" preserveAspectRatio="none">
        <rect x="0" y="0" width="280" height="48" fill={layer.color} />
        {Array.from({ length: 14 }, (_, i) => (
          <g key={i}>
            <rect x={i * 20 + 5} y="5" width="10" height="9" fill="#FFFFFF" />
            <rect x={i * 20 + 5} y="34" width="10" height="9" fill="#FFFFFF" />
          </g>
        ))}
      </svg>
    );
  }
  if (kind === 'barcode') {
    const bars = [2, 1, 3, 1, 2, 1, 1, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2];
    let x = 0;
    const total = bars.reduce((a, v, i) => a + v + (i % 2 === 0 ? 1 : 0.8), 0);
    return (
      <div className="flex h-full w-full flex-col">
        <svg viewBox={`0 0 ${total} 30`} className="w-full flex-1" preserveAspectRatio="none">
          {bars.map((bw, idx) => {
            const rx = x;
            x += bw + (idx % 2 === 0 ? 1 : 0.8);
            return <rect key={idx} x={rx} y="0" width={bw} height="30" fill={layer.color} />;
          })}
        </svg>
        {layer.caption && (
          <div
            className="truncate text-center font-mono text-[9px] font-semibold tracking-widest"
            style={{ color: layer.color }}
          >
            {layer.caption}
          </div>
        )}
      </div>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
      <rect x="0" y="0" width="100" height="100" fill={fill} stroke={stroke} strokeWidth={sw} />
    </svg>
  );
}

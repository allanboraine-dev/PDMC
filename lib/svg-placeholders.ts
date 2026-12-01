/**
 * Embedded SVG data-URI tactical evidence illustrations.
 * Guarantees 100% offline/online rendering with zero external URL dependencies.
 */

function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const SVG_FLOOD_DAMAGE = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e3a8a"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0369a1"/>
      <stop offset="100%" stop-color="#0c4a6e"/>
    </linearGradient>
  </defs>
  <rect width="800" height="270" fill="url(#sky)"/>
  <rect y="270" width="800" height="180" fill="url(#water)"/>
  <path d="M0,285 Q100,268 200,285 T400,285 T600,285 T800,285" fill="none" stroke="#38bdf8" stroke-width="3" opacity="0.7"/>
  <path d="M0,320 Q120,305 240,320 T480,320 T720,320 T800,320" fill="none" stroke="#7dd3fc" stroke-width="2" opacity="0.5"/>
  <rect x="130" y="195" width="170" height="90" fill="#334155" stroke="#64748b" stroke-width="2"/>
  <polygon points="115,195 215,140 315,195" fill="#475569" stroke="#94a3b8" stroke-width="2"/>
  <rect x="165" y="220" width="35" height="35" fill="#fbbf24" opacity="0.8"/>
  <rect x="235" y="220" width="35" height="35" fill="#fbbf24" opacity="0.6"/>
  <rect x="460" y="215" width="190" height="75" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
  <polygon points="445,215 555,165 665,215" fill="#334155"/>
  <rect x="24" y="20" width="310" height="34" rx="6" fill="#dc2626" opacity="0.92"/>
  <text x="40" y="42" fill="#ffffff" font-family="monospace" font-size="14" font-weight="bold">FIELD EVIDENCE // ORANGE RIVER FLOOD</text>
  <text x="24" y="426" fill="#bae6fd" font-family="monospace" font-size="13">KAI !GARIB · -28.7667, 20.6167 · WATER +1.8m</text>
</svg>
`);

export const SVG_STORMWATER_WASHOUT = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <rect width="800" height="450" fill="#1e293b"/>
  <rect y="0" width="800" height="190" fill="#0f172a"/>
  <polygon points="0,250 320,250 280,340 480,355 530,250 800,250 800,450 0,450" fill="#334155"/>
  <polygon points="280,250 530,250 490,365 260,350" fill="#0284c7" opacity="0.85"/>
  <path d="M285,265 L495,265" stroke="#f59e0b" stroke-width="6" stroke-dasharray="18 12"/>
  <rect x="210" y="210" width="22" height="55" fill="#f59e0b"/>
  <rect x="560" y="210" width="22" height="55" fill="#f59e0b"/>
  <line x1="221" y1="220" x2="571" y2="220" stroke="#ef4444" stroke-width="5" stroke-dasharray="14 10"/>
  <rect x="24" y="20" width="335" height="34" rx="6" fill="#d97706" opacity="0.95"/>
  <text x="40" y="42" fill="#ffffff" font-family="monospace" font-size="14" font-weight="bold">FIELD EVIDENCE // CULVERT WASHOUT</text>
  <text x="24" y="426" fill="#cbd5e1" font-family="monospace" font-size="13">SOL PLAATJE · GALESHEWE R31 · SUBSIDENCE</text>
</svg>
`);

export const SVG_VELDFIRE_PERIMETER = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <linearGradient id="smoke" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1c1917"/>
      <stop offset="60%" stop-color="#451a03"/>
      <stop offset="100%" stop-color="#7c2d12"/>
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#smoke)"/>
  <ellipse cx="420" cy="210" rx="280" ry="90" fill="#57534e" opacity="0.45"/>
  <path d="M0,330 Q140,295 280,320 T560,310 T800,335 L800,450 L0,450 Z" fill="#1c1917"/>
  <path d="M90,330 Q120,240 155,330 Q190,210 230,330 Q265,250 300,330 Q350,190 400,330 Q450,245 495,330 Q545,215 595,330 Q640,260 690,330" fill="#ea580c" opacity="0.9"/>
  <path d="M120,330 Q150,265 180,330 Q215,245 250,330 Q340,235 410,330 Q470,270 525,330 Q575,250 620,330" fill="#facc15" opacity="0.85"/>
  <rect x="24" y="20" width="335" height="34" rx="6" fill="#dc2626" opacity="0.92"/>
  <text x="40" y="42" fill="#ffffff" font-family="monospace" font-size="14" font-weight="bold">FIELD EVIDENCE // VELDFIRE PERIMETER</text>
  <text x="24" y="426" fill="#fed7aa" font-family="monospace" font-size="13">EMTHANJENI · 14KM FRONT · WIND 55 KM/H</text>
</svg>
`);

export const SVG_RELIEF_STAGING = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <rect width="800" height="450" fill="#0f172a"/>
  <rect y="310" width="800" height="140" fill="#1e293b"/>
  <polygon points="80,310 160,220 240,310" fill="#2563eb" stroke="#93c5fd" stroke-width="2"/>
  <polygon points="270,310 350,220 430,310" fill="#2563eb" stroke="#93c5fd" stroke-width="2"/>
  <rect x="490" y="220" width="220" height="90" rx="6" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
  <rect x="510" y="245" width="180" height="18" fill="#1e3a8a"/>
  <circle cx="540" cy="315" r="20" fill="#334155" stroke="#94a3b8" stroke-width="4"/>
  <circle cx="660" cy="315" r="20" fill="#334155" stroke="#94a3b8" stroke-width="4"/>
  <rect x="24" y="20" width="345" height="34" rx="6" fill="#16a34a" opacity="0.92"/>
  <text x="40" y="42" fill="#ffffff" font-family="monospace" font-size="14" font-weight="bold">FIELD EVIDENCE // RELIEF STAGING</text>
  <text x="24" y="426" fill="#bbf7d0" font-family="monospace" font-size="13">KAMIESBERG · TANKERS &amp; FAMILY TENTS</text>
</svg>
`);

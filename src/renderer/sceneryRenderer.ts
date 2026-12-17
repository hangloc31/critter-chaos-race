import type { ThemeMode } from '../types/race';

const DAY_INK = '#4a2e1d';
const NIGHT_INK = '#1e293b';

let redLogoImg: HTMLImageElement | null = null;

function getRedLogoImage(): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!redLogoImg) {
    redLogoImg = new Image();
    redLogoImg.src = '/cb-centres-red-logo.png';
  }
  return redLogoImg.complete && redLogoImg.naturalWidth > 0 ? redLogoImg : null;
}

/**
 * Draws the iconic CB Centres circular "cb" monogram icon cleanly in vector.
 */
function drawCbMonogram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  lineWidth: number
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer "C" circle arc (open on the right)
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0.22 * Math.PI, 1.72 * Math.PI);
  ctx.stroke();

  // Inner vertical stem of "b"
  const stemX = cx - r * 0.08;
  ctx.beginPath();
  ctx.moveTo(stemX, cy - r * 0.82);
  ctx.lineTo(stemX, cy + r * 0.56);
  ctx.stroke();

  // Inner "b" circular bowl
  const bowlR = r * 0.44;
  ctx.beginPath();
  ctx.arc(stemX + bowlR, cy + r * 0.08, bowlR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Style 1: Iconic Red & Teal CB Centres flagship facade (with 3 glass storefronts).
 */
function drawCbRedCenter(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w: number,
  h: number,
  theme: ThemeMode,
  isGrand = false
): void {
  const isDay = theme === 'day';
  const ink = isDay ? DAY_INK : NIGHT_INK;
  const topY = groundY - h;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Upper red crown behind teal bar
  ctx.fillStyle = isDay ? '#ef4444' : '#991b1b';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + w * 0.1, topY - 12, w * 0.8, 15, [5, 5, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Signature turquoise/teal top canopy bar
  ctx.fillStyle = isDay ? '#14b8a6' : '#0d9488';
  ctx.beginPath();
  ctx.roundRect(x - 4, topY - 3, w + 8, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Main bold crimson-red facade matched closely to official CB Centres red (#b80f12)
  const facadeGrad = ctx.createLinearGradient(x, topY + 6, x, groundY);
  if (isDay) {
    facadeGrad.addColorStop(0, '#c01216');
    facadeGrad.addColorStop(0.65, '#b60e12');
    facadeGrad.addColorStop(1, '#990c10');
  } else {
    facadeGrad.addColorStop(0, '#9e1014');
    facadeGrad.addColorStop(1, '#6f0b0e');
  }
  ctx.fillStyle = facadeGrad;
  ctx.beginPath();
  ctx.roundRect(x, topY + 6, w, h - 6, [4, 4, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Official red CB CENTRES logo centered cleanly on the red facade
  const awningY = topY + h * 0.64;
  const logoAreaTop = topY + 8;
  const logoAreaH = Math.max(24, awningY - logoAreaTop - 2);
  const logoImg = getRedLogoImage();
  if (logoImg) {
    const logoSize = Math.min(w - 14, logoAreaH);
    const lx = x + (w - logoSize) / 2;
    const ly = logoAreaTop + (logoAreaH - logoSize) / 2;
    ctx.save();
    if (!isDay) {
      ctx.globalAlpha = 0.92;
    }
    ctx.beginPath();
    ctx.roundRect(lx, ly, logoSize, logoSize, 4);
    ctx.clip();
    ctx.drawImage(logoImg, lx, ly, logoSize, logoSize);
    ctx.restore();
  } else {
    // Fallback vector monogram while image loads
    const monoR = isGrand ? 16 : 13;
    const monoY = topY + h * 0.3;
    drawCbMonogram(ctx, x + w / 2, monoY, monoR, '#ffffff', isGrand ? 2.6 : 2.2);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${isGrand ? 11 : 9.5}px "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CB CENTRES', x + w / 2, monoY + monoR + 9);
  }

  // Dark-red overhang awning bar above ground-floor glass
  ctx.fillStyle = isDay ? '#8a0b0e' : '#450a0a';
  ctx.fillRect(x - 3, awningY, w + 6, 7);
  ctx.strokeRect(x - 3, awningY, w + 6, 7);

  // 3 Glass storefront windows
  const winTop = awningY + 9;
  const winH = Math.max(16, groundY - winTop - 4);
  const pad = 7;
  const gap = 5;
  const winW = (w - pad * 2 - gap * 2) / 3;

  for (let i = 0; i < 3; i++) {
    const wx = x + pad + i * (winW + gap);
    ctx.fillStyle = isDay ? '#dff4ff' : '#fde68a';
    ctx.strokeStyle = isDay ? '#7f1d1d' : '#fef08a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(wx, winTop, winW, winH, 2.5);
    ctx.fill();
    ctx.stroke();

    // Subtle glass reflection / interior light streak
    ctx.fillStyle = isDay
      ? 'rgba(255, 255, 255, 0.55)'
      : 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(wx + 3, winTop + 2);
    ctx.lineTo(wx + 9, winTop + 2);
    ctx.lineTo(wx + 4, winTop + winH - 2);
    ctx.lineTo(wx + 1, winTop + winH - 2);
    ctx.closePath();
    ctx.fill();
  }

  // Steps at bottom
  ctx.fillStyle = isDay ? '#475569' : '#334155';
  ctx.fillRect(x - 2, groundY - 4, w + 4, 4);

  // Little potted shrubs on corners
  ctx.fillStyle = isDay ? '#22c55e' : '#15803d';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + 2, groundY - 7, 5, 0, Math.PI * 2);
  ctx.arc(x + w - 2, groundY - 7, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Style 2: Tall modern white CB Centres multi-story building with red top lettering & red ground louvres.
 */
function drawCbWhiteTower(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w: number,
  h: number,
  theme: ThemeMode
): void {
  const isDay = theme === 'day';
  const ink = isDay ? DAY_INK : NIGHT_INK;
  const topY = groundY - h;

  ctx.save();
  ctx.lineJoin = 'round';

  // Main white/cool-cream tower body
  ctx.fillStyle = isDay ? '#ffffff' : '#334155';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, topY, w, h, [5, 5, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Subtle side depth panel
  ctx.fillStyle = isDay ? '#e2e8f0' : '#1e293b';
  ctx.fillRect(x + w - 10, topY + 2, 9, h - 2);

  // Top fascia signboard with bold red "CB CENTRES"
  ctx.fillStyle = isDay ? '#fff5f5' : '#f8fafc';
  ctx.fillRect(x + 3, topY + 4, w - 15, 16);
  ctx.fillStyle = '#c81e1e';
  ctx.font = '800 8.8px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CB CENTRES', x + (w - 10) / 2, topY + 12.5);

  // Neat rows of windows (3 floors x 3 cols)
  const cols = 3;
  const rows = 3;
  const gridTop = topY + 25;
  const gridH = h - 54;
  const colW = (w - 22) / cols;
  const rowH = Math.max(12, gridH / rows);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + 7 + c * colW;
      const wy = gridTop + r * rowH;
      const litAtNight = (r + c * 2) % 3 !== 0;
      ctx.fillStyle = isDay
        ? '#bae6fd'
        : litAtNight
          ? '#fde68a'
          : '#1e293b';
      ctx.strokeStyle = isDay ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(wx, wy, Math.max(8, colW - 5), Math.max(7, rowH - 5), 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Signature red slatted awning/gate at ground floor
  const gateH = 22;
  const gateY = groundY - gateH;
  ctx.fillStyle = isDay ? '#dc2626' : '#b91c1c';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - 3, gateY, w + 2, 9, 2);
  ctx.fill();
  ctx.stroke();

  // Vertical red slats
  ctx.strokeStyle = isDay ? '#fca5a5' : '#ef4444';
  ctx.lineWidth = 1.2;
  for (let sx = x + 2; sx < x + w - 4; sx += 6) {
    ctx.beginPath();
    ctx.moveTo(sx, gateY + 1);
    ctx.lineTo(sx, gateY + 8);
    ctx.stroke();
  }

  // Ground floor entrance glass
  ctx.fillStyle = isDay ? '#e0f2fe' : '#fef08a';
  ctx.fillRect(x + 8, gateY + 9, w - 24, gateH - 9);

  ctx.restore();
}

/**
 * Cute pastel neighborhood houses interspersed along the street.
 */
function drawPastelHouse(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w: number,
  h: number,
  variant: 0 | 1 | 2,
  theme: ThemeMode
): void {
  const isDay = theme === 'day';
  const ink = isDay ? DAY_INK : NIGHT_INK;
  const topY = groundY - h;

  const palettes = [
    {
      wallDay: '#fef3c7',
      wallNight: '#3b3248',
      roofDay: '#f87171',
      roofNight: '#7f1d1d',
    },
    {
      wallDay: '#d1fae5',
      wallNight: '#283845',
      roofDay: '#60a5fa',
      roofNight: '#1e3a5f',
    },
    {
      wallDay: '#fce7f3',
      wallNight: '#3d2c42',
      roofDay: '#fb923c',
      roofNight: '#7c2d12',
    },
  ];
  const pal = palettes[variant];

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;

  // House body
  ctx.fillStyle = isDay ? pal.wallDay : pal.wallNight;
  ctx.beginPath();
  ctx.roundRect(x, topY + 16, w, h - 16, [3, 3, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Roof style by variant
  ctx.fillStyle = isDay ? pal.roofDay : pal.roofNight;
  if (variant === 0) {
    // Classic cozy pitched triangle roof
    ctx.beginPath();
    ctx.moveTo(x - 6, topY + 19);
    ctx.lineTo(x + w / 2, topY - 4);
    ctx.lineTo(x + w + 6, topY + 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Cute rounded flat/trapezoid roof
    ctx.beginPath();
    ctx.moveTo(x - 5, topY + 19);
    ctx.lineTo(x + 5, topY + 4);
    ctx.lineTo(x + w - 5, topY + 4);
    ctx.lineTo(x + w + 5, topY + 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Windows (glowing warm yellow at night!)
  const winW = 14;
  const winH = 14;
  const winY = topY + 26;
  const winPositions = w >= 66 ? [x + 11, x + w - 25] : [x + (w - winW) / 2];

  for (let i = 0; i < winPositions.length; i++) {
    const wx = winPositions[i];
    ctx.fillStyle = isDay ? '#bae6fd' : '#fde68a';
    ctx.beginPath();
    ctx.roundRect(wx, winY, winW, winH, 3);
    ctx.fill();
    ctx.stroke();
    // Window crossbars
    ctx.strokeStyle = isDay ? '#ffffff' : '#d97706';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(wx + winW / 2, winY);
    ctx.lineTo(wx + winW / 2, winY + winH);
    ctx.moveTo(wx, winY + winH / 2);
    ctx.lineTo(wx + winW, winY + winH / 2);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
  }

  // Cute arched front door
  const doorW = 15;
  const doorH = 21;
  ctx.fillStyle = isDay ? '#a16207' : '#78350f';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - doorW / 2, groundY - doorH, doorW, doorH, [7, 7, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Cafe striped awning for variant 2
  if (variant === 2) {
    ctx.fillStyle = isDay ? '#fb7185' : '#9f1239';
    ctx.beginPath();
    ctx.roundRect(x + 6, topY + 44, w - 12, 7, 3);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  theme: ThemeMode
): void {
  const isDay = theme === 'day';
  const ink = isDay ? DAY_INK : NIGHT_INK;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Trunk
  ctx.fillStyle = isDay ? '#9a6b48' : '#47362b';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4, -22, 8, 22, 2);
  ctx.fill();
  ctx.stroke();

  // Fluffy foliage canopy: stroke first, then fill on top to hide internal overlapping lines!
  const puffs = [
    { cx: 0, cy: -32, r: 16 },
    { cx: -11, cy: -24, r: 11 },
    { cx: 11, cy: -24, r: 11 },
  ];

  // 1. Outer outline pass
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.6;
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2. Solid fill pass on top (cleanly covers internal overlaps!)
  ctx.fillStyle = isDay ? '#86efac' : '#1e4e4a';
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Soft pastel highlight puff on top-left
  ctx.fillStyle = isDay ? 'rgba(220, 252, 231, 0.55)' : 'rgba(94, 234, 212, 0.14)';
  ctx.beginPath();
  ctx.arc(-5, -36, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawStreetLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  theme: ThemeMode
): void {
  const isDay = theme === 'day';
  ctx.save();
  ctx.strokeStyle = isDay ? '#64748b' : '#94a3b8';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.lineTo(x, groundY - 46);
  ctx.quadraticCurveTo(x, groundY - 52, x + 8, groundY - 52);
  ctx.stroke();

  // Warm glowing aura at night (cheap translucent circle, zero shadowBlur!)
  if (!isDay) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
    ctx.beginPath();
    ctx.arc(x + 8, groundY - 49, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = isDay ? '#fef3c7' : '#fef08a';
  ctx.beginPath();
  ctx.arc(x + 8, groundY - 49, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

interface StreetSlot {
  offset: number;
  draw: (ctx: CanvasRenderingContext2D, x: number, groundY: number, theme: ThemeMode) => void;
}

const STREET_CYCLE_WIDTH = 1040;

const STREET_SLOTS: StreetSlot[] = [
  { offset: 30, draw: (ctx, x, y, t) => drawPastelHouse(ctx, x, y, 68, 76, 0, t) },
  { offset: 120, draw: (ctx, x, y, t) => drawTree(ctx, x, y, 0.95, t) },
  { offset: 155, draw: (ctx, x, y, t) => drawStreetLamp(ctx, x, y, t) },
  { offset: 185, draw: (ctx, x, y, t) => drawCbRedCenter(ctx, x, y, 134, 96, t, false) },
  { offset: 344, draw: (ctx, x, y, t) => drawTree(ctx, x, y, 0.85, t) },
  { offset: 378, draw: (ctx, x, y, t) => drawPastelHouse(ctx, x, y, 72, 84, 1, t) },
  { offset: 470, draw: (ctx, x, y, t) => drawPastelHouse(ctx, x, y, 66, 74, 2, t) },
  { offset: 560, draw: (ctx, x, y, t) => drawStreetLamp(ctx, x, y, t) },
  { offset: 590, draw: (ctx, x, y, t) => drawTree(ctx, x, y, 1.0, t) },
  { offset: 630, draw: (ctx, x, y, t) => drawCbWhiteTower(ctx, x, y, 92, 112, t) },
  { offset: 748, draw: (ctx, x, y, t) => drawTree(ctx, x, y, 0.88, t) },
  { offset: 782, draw: (ctx, x, y, t) => drawPastelHouse(ctx, x, y, 70, 78, 0, t) },
  { offset: 874, draw: (ctx, x, y, t) => drawPastelHouse(ctx, x, y, 66, 80, 1, t) },
  { offset: 966, draw: (ctx, x, y, t) => drawStreetLamp(ctx, x, y, t) },
  { offset: 998, draw: (ctx, x, y, t) => drawTree(ctx, x, y, 0.9, t) },
];

/**
 * Renders the smoothly scrolling parallax street of pastel houses & CB Centres campuses.
 */
export function drawStreetParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scrollPx: number,
  theme: ThemeMode
): void {
  const parallaxX = scrollPx * 0.52;
  const startCycle = Math.floor((parallaxX - 200) / STREET_CYCLE_WIDTH);
  const endCycle = Math.ceil((parallaxX + width + 200) / STREET_CYCLE_WIDTH);

  for (let cycle = startCycle; cycle <= endCycle; cycle++) {
    const baseX = cycle * STREET_CYCLE_WIDTH - parallaxX;
    for (const slot of STREET_SLOTS) {
      const sx = baseX + slot.offset;
      if (sx < -180 || sx > width + 180) continue;
      slot.draw(ctx, sx, groundY, theme);
    }
  }
}

/**
 * Renders a grand CB Centres flagship campus anchored right behind the Finish Line!
 */
export function drawFinishCbLandmark(
  ctx: CanvasRenderingContext2D,
  finishX: number,
  groundY: number,
  theme: ThemeMode
): void {
  const buildingX = finishX + 34;
  drawCbRedCenter(ctx, buildingX, groundY, 164, 114, theme, true);
  drawTree(ctx, buildingX + 184, groundY, 1.05, theme);
}

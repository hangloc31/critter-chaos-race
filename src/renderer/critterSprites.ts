import type { DramaEventType, ThemeMode } from '../types/race';
import { getCustomImage } from './customImageCache';

export const INK = '#3d2314'; // Warm dark chocolate outline for Soft Sticker aesthetic

// Pre-rendered offscreen glow sprites (100x faster than ctx.shadowBlur per draw call!)
let neonGlowCanvas: HTMLCanvasElement | null = null;
let goldGlowCanvas: HTMLCanvasElement | null = null;

function getGlowSprite(kind: 'neon' | 'gold'): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (kind === 'neon' && neonGlowCanvas) return neonGlowCanvas;
  if (kind === 'gold' && goldGlowCanvas) return goldGlowCanvas;

  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (!gctx) return null;

  const half = size / 2;
  const grad = gctx.createRadialGradient(half, half, 12, half, half, half);
  if (kind === 'gold') {
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
    grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.2)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  } else {
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.34)');
    grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  }
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);

  if (kind === 'neon') {
    neonGlowCanvas = c;
  } else {
    goldGlowCanvas = c;
  }
  return c;
}

function drawSoftBlush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 9,
  color = '244, 134, 128'
): void {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, `rgba(${color}, 0.58)`);
  g.addColorStop(0.65, `rgba(${color}, 0.25)`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSwingLimb(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  angle: number,
  drawFn: () => void
): void {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(angle);
  drawFn();
  ctx.restore();
}

function traceMochiBody(ctx: CanvasRenderingContext2D, sx = 1, sy = 1): void {
  ctx.beginPath();
  ctx.moveTo(-22 * sx, -21 * sy);
  ctx.bezierCurveTo(-12 * sx, -36 * sy, 18 * sx, -35 * sy, 26 * sx, -18 * sy);
  ctx.bezierCurveTo(34 * sx, -7 * sy, 33 * sx, 4 * sy, 26 * sx, 10 * sy);
  ctx.bezierCurveTo(33 * sx, 20 * sy, 31 * sx, 34 * sy, 14 * sx, 37 * sy);
  ctx.bezierCurveTo(0, 39 * sy, -17 * sx, 39 * sy, -26 * sx, 33 * sy);
  ctx.bezierCurveTo(-37 * sx, 23 * sy, -34 * sx, -4 * sy, -22 * sx, -21 * sy);
  ctx.closePath();
}

function drawExpressiveEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  baseStyle: 'dash' | 'grumpy' | 'blank_wide' | 'cute_big' | 'dot' | 'panda',
  isSleeping: boolean,
  isDizzy: boolean
): void {
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = 'round';
  if (isSleeping) {
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, y + 1, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (isDizzy) {
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y - 3.5);
    ctx.lineTo(x + 3.5, y + 3.5);
    ctx.moveTo(x + 3.5, y - 3.5);
    ctx.lineTo(x - 3.5, y + 3.5);
    ctx.stroke();
  } else if (baseStyle === 'dash') {
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x + 4.5, y);
    ctx.stroke();
  } else if (baseStyle === 'grumpy') {
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 5.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x + 1, y + 1.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8c383';
    ctx.fillRect(x - 6, y - 4, 12, 4.2);
    ctx.beginPath();
    ctx.moveTo(x - 5.8, y);
    ctx.lineTo(x + 5.8, y);
    ctx.stroke();
  } else if (baseStyle === 'blank_wide') {
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y, 6.2, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x + 0.5, y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (baseStyle === 'cute_big') {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x, y, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - 1.6, y - 1.8, 2.1, 0, Math.PI * 2);
    ctx.arc(x + 1.8, y + 1.5, 1.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (baseStyle === 'panda') {
    // Soft dark eye patch + tiny shiny eye
    ctx.fillStyle = '#2d2624';
    ctx.beginPath();
    ctx.ellipse(x, y + 0.5, 6.2, 5.2, x < 12 ? -0.2 : 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 1, y - 0.8, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x, y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export interface DrawCritterOptions {
  critterId: string;
  cx: number;
  cy: number;
  scale: number;
  time: number;
  phase: number;
  drama: DramaEventType | null;
  theme: ThemeMode;
  isLeaderGlow?: boolean;
}

export function drawCritter(
  ctx: CanvasRenderingContext2D,
  opts: DrawCritterOptions
): void {
  const { critterId, cx, cy, scale, time, phase, drama, theme, isLeaderGlow } = opts;

  const isSleeping = drama === 'sleep';
  const isSlipping = drama === 'banana_slip';
  const isUfo = drama === 'ufo_beam';
  const isFast =
    drama === 'chili_fire' || drama === 'rocket' || drama === 'boba_boost';

  const legAngle = isSleeping ? 0 : Math.sin(phase) * 0.65;
  const armAngle = isSleeping ? 0 : Math.sin(phase + Math.PI) * 0.55;
  const hop = isSleeping
    ? 0
    : isUfo
      ? Math.sin(time * 4 + phase * 0.1) * 5 - 15 * scale
      : Math.abs(Math.sin(phase)) * -7 * scale;
  const stretchY = isSleeping
    ? 1 + Math.sin(time * 2.5) * 0.03
    : isUfo
      ? 1.03
      : 1 + Math.sin(phase * 2) * 0.045;
  const squashX = 2 - stretchY;
  const tilt = isSlipping
    ? Math.sin(time * 14) * 0.45
    : isFast
      ? 0.13
      : isSleeping
        ? -0.05
        : Math.sin(phase) * 0.05;

  // Ground shadow
  ctx.fillStyle =
    theme === 'day' ? 'rgba(128, 92, 58, 0.17)' : 'rgba(56, 189, 248, 0.22)';
  ctx.beginPath();
  ctx.ellipse(
    cx,
    cy + 42 * scale,
    (isUfo ? 24 : 34) * scale,
    7.5 * scale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy + hop);
  ctx.rotate(tilt);
  ctx.scale(scale * squashX, scale * stretchY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Fast pre-rendered glow aura behind critter (zero ctx.shadowBlur overhead!)
  if (isLeaderGlow) {
    const glow = getGlowSprite('gold');
    if (glow) ctx.drawImage(glow, -62, -62, 124, 124);
  } else if (theme === 'neon') {
    const glow = getGlowSprite('neon');
    if (glow) ctx.drawImage(glow, -56, -56, 112, 112);
  }

  // Classic cartoon rocket mounted cleanly behind back (no belly straps!)
  if (drama === 'rocket') {
    drawRocketBehind(ctx, time);
  }

  const customImg = getCustomImage(critterId);
  if (customImg) {
    // Draw user-uploaded custom critter/meme cleanly rounded
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-34, -36, 68, 72, 16);
    ctx.clip();
    ctx.drawImage(customImg, -34, -36, 68, 72);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-34, -36, 68, 72, 16);
    ctx.stroke();
  } else {
    switch (critterId) {
      case 'capybara':
        drawCapybara(ctx, legAngle, armAngle, isSleeping, isSlipping);
        break;
      case 'chicken':
        drawChicken(ctx, legAngle, phase, time, isSleeping);
        break;
      case 'duck':
        drawDuck(ctx, legAngle, armAngle, phase, isSleeping, isSlipping);
        break;
      case 'fat_cat':
        drawFatCat(ctx, legAngle, armAngle, time, phase, isSleeping, isSlipping);
        break;
      case 'derp_dog':
        drawDerpDog(ctx, legAngle, phase, time, isSleeping);
        break;
      case 'grumpy_tiger':
        drawGrumpyTiger(ctx, legAngle, time, phase, isSleeping, isSlipping);
        break;
      case 'panda':
      default:
        drawPanda(ctx, legAngle, armAngle, isSleeping, isSlipping);
        break;
    }
  }

  // Drama overlays on critter
  if (drama === 'boba_boost') {
    ctx.font = '24px sans-serif';
    ctx.fillText('🧋', 18, 12);
  } else if (drama === 'chili_fire') {
    drawChiliFireOverlay(ctx, time);
  } else if (drama === 'banana_slip') {
    ctx.font = '20px sans-serif';
    ctx.fillText('🍌', -10, 44);
    ctx.fillText('💫', 14 + Math.cos(time * 8) * 7, -42);
  } else if (drama === 'sleep') {
    ctx.fillStyle = theme === 'day' ? '#5c3a28' : '#7dd3fc';
    ctx.font = 'bold 14px sans-serif';
    const zOff = (time * 18 + phase * 2) % 22;
    ctx.globalAlpha = 1 - zOff / 22;
    ctx.fillText('Zzz', 24 + zOff * 0.4, -30 - zOff);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // UFO beam descending from above
  if (drama === 'ufo_beam') {
    const ufoY = Math.max(24, cy - 68 * scale) + Math.sin(time * 3) * 3;
    const beamGrad = ctx.createLinearGradient(cx, ufoY + 6, cx, cy + 44 * scale);
    beamGrad.addColorStop(0, 'rgba(74, 222, 128, 0.5)');
    beamGrad.addColorStop(1, 'rgba(74, 222, 128, 0.04)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 12 * scale, ufoY + 6);
    ctx.lineTo(cx + 12 * scale, ufoY + 6);
    ctx.lineTo(cx + 38 * scale, cy + 44 * scale);
    ctx.lineTo(cx - 38 * scale, cy + 44 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, ufoY, 24 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(cx, ufoY - 3 * scale, 10 * scale, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  }
}

function drawRocketBehind(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.save();
  ctx.translate(-32, -8);
  ctx.rotate(-0.14);

  // Roaring 3-layer jet flame
  const flicker = 1 + Math.sin(t * 42) * 0.22;
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.moveTo(-22, -7);
  ctx.quadraticCurveTo(-48 * flicker, 0, -22, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-22, -4.5);
  ctx.quadraticCurveTo(-38 * flicker, 0, -22, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(-22, -2);
  ctx.quadraticCurveTo(-29 * flicker, 0, -22, 2);
  ctx.closePath();
  ctx.fill();

  // Nozzle
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.lineTo(-23, -8.5);
  ctx.lineTo(-23, 8.5);
  ctx.lineTo(-16, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Red fins
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(-16, -9);
  ctx.lineTo(-24, -18);
  ctx.lineTo(-6, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, 9);
  ctx.lineTo(-24, 18);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // White body
  const rGrad = ctx.createLinearGradient(0, -10, 0, 10);
  rGrad.addColorStop(0, '#ffffff');
  rGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = rGrad;
  ctx.beginPath();
  ctx.roundRect(-17, -10, 28, 20, [4, 6, 6, 4]);
  ctx.fill();
  ctx.stroke();

  // Pointed red nose cone
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(10, -10);
  ctx.quadraticCurveTo(23, -5, 27, 0);
  ctx.quadraticCurveTo(23, 5, 10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cyan porthole window
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(-2, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(-3.5, -1.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChiliFireOverlay(ctx: CanvasRenderingContext2D, t: number): void {
  // 1. Hot flushed red face
  const hotGrad = ctx.createRadialGradient(10, -10, 4, 10, -10, 26);
  hotGrad.addColorStop(0, 'rgba(239, 68, 68, 0.52)');
  hotGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = hotGrad;
  ctx.beginPath();
  ctx.arc(10, -10, 26, 0, Math.PI * 2);
  ctx.fill();

  // 2. Unmistakable hand-drawn red chili pepper near mouth
  ctx.save();
  ctx.translate(22, 4 + Math.sin(t * 20) * 1.5);
  ctx.rotate(-0.35);
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.quadraticCurveTo(-13, -8, -15, -4);
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-9, -2);
  ctx.quadraticCurveTo(2, -9, 12, 3);
  ctx.quadraticCurveTo(0, 7, -9, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.ellipse(-8.5, 0.5, 3, 4.2, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.quadraticCurveTo(2, -3, 6, 0);
  ctx.stroke();
  ctx.restore();

  // 3. Blazing 3-layer flame cone shooting out of mouth
  const flameLen = 28 + Math.sin(t * 36) * 7;
  ctx.save();
  ctx.translate(31, -4);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.88)';
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.quadraticCurveTo(flameLen * 0.55, -14, flameLen, -1);
  ctx.quadraticCurveTo(flameLen * 0.55, 13, 0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(251, 146, 60, 0.92)';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.quadraticCurveTo(flameLen * 0.45, -9, flameLen * 0.78, 0);
  ctx.quadraticCurveTo(flameLen * 0.45, 9, 0, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.quadraticCurveTo(flameLen * 0.3, -4.5, flameLen * 0.5, 0);
  ctx.quadraticCurveTo(flameLen * 0.3, 4.5, 0, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 4. Steam puffs bursting from head
  const puff = (t * 2.2) % 1;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * (1 - puff)})`;
  ctx.strokeStyle = `rgba(148, 163, 184, ${0.7 * (1 - puff)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-8 - puff * 10, -36 - puff * 14, 5 + puff * 4, 0, Math.PI * 2);
  ctx.arc(4 + puff * 8, -38 - puff * 16, 4.5 + puff * 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawCapybara(
  ctx: CanvasRenderingContext2D,
  legAngle: number,
  armAngle: number,
  isSleeping: boolean,
  isSlipping: boolean
): void {
  ctx.fillStyle = '#8d624d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(12, -31, 6, 5.2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawSwingLimb(ctx, -10, 30, -legAngle, () => {
    ctx.fillStyle = '#7c533e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 10, 7.5, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  drawSwingLimb(ctx, 15, 29, legAngle, () => {
    ctx.fillStyle = '#7c533e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(2, 10, 7.5, 11, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  const grad = ctx.createLinearGradient(-20, -34, 10, 38);
  grad.addColorStop(0, '#eac49b');
  grad.addColorStop(0.65, '#dfa97c');
  grad.addColorStop(1, '#ce9466');
  ctx.fillStyle = grad;
  traceMochiBody(ctx, 1, 1);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-29, -8);
  ctx.lineTo(-33, -6);
  ctx.moveTo(-31, -1);
  ctx.lineTo(-35, 1);
  ctx.moveTo(-32, 6);
  ctx.lineTo(-35, 8);
  ctx.stroke();

  ctx.fillStyle = '#8d624d';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(-18, -26, 7.2, 6.2, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#a07259';
  ctx.beginPath();
  ctx.roundRect(12, -16, 20, 21, [9, 10, 10, 8]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(23, -8);
  ctx.lineTo(23, 0);
  ctx.moveTo(23, 0);
  ctx.lineTo(20, 3);
  ctx.moveTo(23, 0);
  ctx.lineTo(26, 2.5);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(18.5, -10, 2, 1.1, 0.35, 0, Math.PI * 2);
  ctx.ellipse(26.5, -10.5, 2, 1.1, -0.35, 0, Math.PI * 2);
  ctx.fill();

  drawSoftBlush(ctx, -2, -6, 9.5);
  drawExpressiveEye(ctx, -1, -14, 'dash', isSleeping, isSlipping);

  drawSwingLimb(ctx, 10, 14, armAngle * 0.65, () => {
    ctx.fillStyle = '#8d624d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(7, 2, 8.5, 5.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

function drawChicken(
  ctx: CanvasRenderingContext2D,
  legAngle: number,
  phase: number,
  t: number,
  isSleeping: boolean
): void {
  drawSwingLimb(ctx, -7, 24, -legAngle * 1.15, () => {
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#fb923c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 17, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(2, 17, 9, 4.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  drawSwingLimb(ctx, 11, 24, legAngle * 1.15, () => {
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#fb923c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 17, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(4, 17, 9, 4.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.fillStyle = '#fff5f5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(-28, 12, 10, 6, -0.4, 0, Math.PI * 2);
  ctx.ellipse(-26, 20, 9, 5.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(-6, -34, 9, 12, -0.35, 0, Math.PI * 2);
  ctx.ellipse(3, -36, 8, 11, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const grad = ctx.createRadialGradient(4, -6, 6, 0, 8, 38);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#fce7f3');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 12, 24, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-8, -18, 22, 24, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(2, 10, 21, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  drawSwingLimb(ctx, -12, 8, Math.sin(phase * 1.6) * 0.65 - 0.3, () => {
    ctx.fillStyle = '#fff1f2';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-10, 0, 15, 8.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(12, 1, 6.5, 7.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const jitter = isSleeping ? 0 : Math.sin(t * 28) * 1.2;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(17, -18, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1, -16, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!isSleeping) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(21 + jitter, -19, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3 - jitter, -18, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-4, -16);
    ctx.lineTo(6, -16);
    ctx.moveTo(12, -18);
    ctx.lineTo(22, -18);
    ctx.stroke();
  }

  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(11, -10);
  ctx.quadraticCurveTo(28, -18, 35, -10);
  ctx.lineTo(14, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(31, 4);
  ctx.quadraticCurveTo(18, 9, 10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.ellipse(19, -2, 5.5, 3.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawDuck(
  ctx: CanvasRenderingContext2D,
  legAngle: number,
  armAngle: number,
  phase: number,
  isSleeping: boolean,
  isSlipping: boolean
): void {
  drawSwingLimb(ctx, -9, 31, -legAngle * 0.9, () => {
    ctx.fillStyle = '#fdba74';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(2, 9, 11, 5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  drawSwingLimb(ctx, 13, 31, legAngle * 0.9, () => {
    ctx.fillStyle = '#fdba74';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(3, 9, 11, 5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  const grad = ctx.createLinearGradient(0, -25, 0, 36);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(1, '#facc15');
  ctx.fillStyle = grad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  traceMochiBody(ctx, 0.98, 0.96);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-25, 6);
  ctx.lineTo(-4, 8);
  ctx.lineTo(-8, 30);
  ctx.lineTo(-29, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, 8);
  ctx.lineTo(27, 6);
  ctx.lineTo(31, 26);
  ctx.lineTo(15, 29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawSwingLimb(ctx, -18, 12, armAngle * 0.7, () => {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-4, 4, 8, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  drawExpressiveEye(ctx, 1, -13, 'blank_wide', isSleeping, isSlipping);
  drawExpressiveEye(ctx, 18, -13, 'blank_wide', isSleeping, isSlipping);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(20, -6);
  ctx.lineTo(27, -7);
  ctx.moveTo(23, -8.5);
  ctx.lineTo(24, -4.5);
  ctx.stroke();

  ctx.fillStyle = '#fed7aa';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(22, -2, 16, 8.5, 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(21, -5, 1.3, 0, Math.PI * 2);
  ctx.arc(26, -4.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(2, -26);
  ctx.rotate(-0.08 + Math.sin(phase) * 0.04);
  ctx.fillStyle = '#fcd34d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, 22, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.roundRect(-22, -6, 44, 6.5, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(0, 1, 36, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFatCat(
  ctx: CanvasRenderingContext2D,
  legAngle: number,
  armAngle: number,
  t: number,
  phase: number,
  isSleeping: boolean,
  isSlipping: boolean
): void {
  drawSwingLimb(ctx, -28, 22, Math.sin(t * 7 + phase * 0.1) * 0.28, () => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18, -4, -22, -18);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  });

  drawSwingLimb(ctx, -10, 31, -legAngle * 0.85, () => {
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 8, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  drawSwingLimb(ctx, 16, 31, legAngle * 0.85, () => {
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(2, 8, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-21, -20);
  ctx.lineTo(-17, -38);
  ctx.lineTo(-3, -29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -30);
  ctx.lineTo(19, -39);
  ctx.lineTo(23, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fda4af';
  ctx.beginPath();
  ctx.moveTo(-17, -23);
  ctx.lineTo(-15, -33);
  ctx.lineTo(-7, -27);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -28);
  ctx.lineTo(17, -34);
  ctx.lineTo(20, -22);
  ctx.closePath();
  ctx.fill();

  const grad = ctx.createLinearGradient(-28, -28, 20, 36);
  grad.addColorStop(0, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  traceMochiBody(ctx, 1.04, 0.98);
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#fffdf7';
  ctx.beginPath();
  ctx.ellipse(12, 16, 28, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.roundRect(-8, -36, 4.5, 11, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(0, -37, 4.5, 12, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-26, 4, 14, 4.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-26, 15, 14, 4.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  traceMochiBody(ctx, 1.04, 0.98);
  ctx.stroke();

  drawSoftBlush(ctx, -1, -5, 8);
  drawSoftBlush(ctx, 25, -5, 7);
  drawExpressiveEye(ctx, 3, -13, 'cute_big', isSleeping, isSlipping);
  drawExpressiveEye(ctx, 21, -13, 'cute_big', isSleeping, isSlipping);
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.ellipse(13, -8.5, 2.8, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(13, -6.5);
  ctx.lineTo(10, -4);
  ctx.moveTo(13, -6.5);
  ctx.lineTo(16, -4);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.lineTo(-18, -12);
  ctx.moveTo(-6, -6);
  ctx.lineTo(-18, -5);
  ctx.moveTo(27, -10);
  ctx.lineTo(39, -12);
  ctx.moveTo(27, -6);
  ctx.lineTo(39, -5);
  ctx.stroke();

  drawSwingLimb(ctx, 14, 15, armAngle * 0.6, () => {
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(4, 2, 7.5, 5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

function drawDerpDog(
  ctx: CanvasRenderingContext2D,
  legAngle: number,
  phase: number,
  t: number,
  isSleeping: boolean
): void {
  drawSwingLimb(ctx, -32, 8, Math.sin(t * 14) * 0.45, () => {
    ctx.fillStyle = '#d49a45';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-7, -3, 9, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  drawSwingLimb(ctx, -18, 28, -legAngle * 1.1, () => {
    ctx.fillStyle = '#c98e3a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 15, 5);
    ctx.fill();
    ctx.stroke();
  });
  drawSwingLimb(ctx, 14, 28, legAngle * 1.1, () => {
    ctx.fillStyle = '#c98e3a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 15, 5);
    ctx.fill();
    ctx.stroke();
  });

  drawSwingLimb(ctx, -14, -24, Math.sin(phase) * 0.25, () => {
    ctx.fillStyle = '#c98e3a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-7, -4, 10, 5.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  const grad = ctx.createLinearGradient(0, -28, 0, 34);
  grad.addColorStop(0, '#dfa54f');
  grad.addColorStop(1, '#c48632');
  ctx.fillStyle = grad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-32, -26, 66, 58, [26, 28, 22, 24]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(8, -14, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(23, -15, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!isSleeping) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(10, -14, 2.2, 0, Math.PI * 2);
    ctx.arc(24, -15, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(2, -14);
    ctx.lineTo(14, -14);
    ctx.moveTo(18, -15);
    ctx.lineTo(28, -15);
    ctx.stroke();
  }

  ctx.fillStyle = '#1e1b18';
  ctx.beginPath();
  ctx.ellipse(33, -10, 8.5, 6, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(31, -12, 2.5, 1.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(32, -1);
  ctx.quadraticCurveTo(14, 9, -2, 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(4, 3);
  ctx.lineTo(8, -5);
  ctx.lineTo(12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(15, 4);
  ctx.lineTo(18, -2);
  ctx.lineTo(21, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawGrumpyTiger(
  ctx: CanvasRenderingContext2D,
  legAngle: number,
  t: number,
  phase: number,
  isSleeping: boolean,
  isSlipping: boolean
): void {
  drawSwingLimb(ctx, -30, 22, Math.sin(t * 6 + phase * 0.1) * 0.25, () => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18, 2, -20, -12);
    ctx.stroke();
    ctx.strokeStyle = '#f8b96f';
    ctx.lineWidth = 5.5;
    ctx.stroke();
  });

  drawSwingLimb(ctx, -11, 31, -legAngle * 0.8, () => {
    ctx.fillStyle = '#fff5e6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 8, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  drawSwingLimb(ctx, 15, 31, legAngle * 0.8, () => {
    ctx.fillStyle = '#fff5e6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(2, 8, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.fillStyle = '#f6b365';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(-14, -30, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16, -30, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const grad = ctx.createLinearGradient(0, -32, 0, 38);
  grad.addColorStop(0, '#f8c383');
  grad.addColorStop(1, '#eaa054');
  ctx.fillStyle = grad;
  traceMochiBody(ctx, 1.08, 1.0);
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#fff8ee';
  ctx.beginPath();
  ctx.ellipse(10, 18, 24, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(12, -12, 18, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(-26, -2, 14, 3.2, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-28, 10, 15, 3.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-26, 22, 13, 3.2, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-2, -35, 16, 4, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(1, -28, 11, 3.5, 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  traceMochiBody(ctx, 1.08, 1.0);
  ctx.stroke();

  drawExpressiveEye(ctx, 4, -15, 'grumpy', isSleeping, isSlipping);
  drawExpressiveEye(ctx, 20, -15, 'grumpy', isSleeping, isSlipping);
  ctx.fillStyle = '#fca5a5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, -8);
  ctx.lineTo(16, -8);
  ctx.lineTo(12.5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12.5, -4);
  ctx.lineTo(12.5, 0);
  ctx.moveTo(12.5, 0);
  ctx.lineTo(9.5, 2.5);
  ctx.moveTo(12.5, 0);
  ctx.lineTo(15.5, 2.5);
  ctx.stroke();
}

function drawPanda(
  ctx: CanvasRenderingContext2D,
  legAngle: number,
  armAngle: number,
  isSleeping: boolean,
  isSlipping: boolean
): void {
  // Cute dark puff tail
  ctx.fillStyle = '#2d2624';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(-28, 22, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dark panda legs
  drawSwingLimb(ctx, -8, 29, -legAngle * 0.9, () => {
    ctx.fillStyle = '#2d2624';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-7, 0, 14, 15, 6);
    ctx.fill();
    ctx.stroke();
  });
  drawSwingLimb(ctx, 12, 29, legAngle * 0.9, () => {
    ctx.fillStyle = '#2d2624';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-7, 0, 14, 15, 6);
    ctx.fill();
    ctx.stroke();
  });

  // Round black ears
  ctx.fillStyle = '#2d2624';
  ctx.beginPath();
  ctx.arc(-15, -31, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(15, -31, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream-white chubby panda body (We Bare Bears style)
  const grad = ctx.createLinearGradient(-15, -34, 15, 36);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = grad;
  traceMochiBody(ctx, 0.97, 1.02);
  ctx.fill();

  // Classic panda shoulder band
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#2d2624';
  ctx.beginPath();
  ctx.ellipse(-4, 7, 42, 10, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  traceMochiBody(ctx, 0.97, 1.02);
  ctx.stroke();

  // Rosy blush + iconic panda eye patches + nose + smile
  drawSoftBlush(ctx, -1, -5, 7.5);
  drawExpressiveEye(ctx, 4, -14, 'panda', isSleeping, isSlipping);
  drawExpressiveEye(ctx, 21, -14, 'panda', isSleeping, isSlipping);
  ctx.fillStyle = '#2d2624';
  ctx.beginPath();
  ctx.ellipse(14, -8.5, 4.4, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, -5.8);
  ctx.lineTo(14, -3.5);
  ctx.arc(11.5, -3.5, 2.5, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16.5, -3.5, 2.5, 0, Math.PI);
  ctx.stroke();

  // Swinging dark panda arm
  drawSwingLimb(ctx, 4, 6, armAngle * 0.85, () => {
    ctx.fillStyle = '#2d2624';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 13, 21, 6.5);
    ctx.fill();
    ctx.stroke();
  });
}

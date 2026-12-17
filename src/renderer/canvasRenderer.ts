import { TRACK_LENGTH } from '../engine/raceEngine';
import type { Racer, ThemeMode } from '../types/race';
import { drawCritter } from './critterSprites';
import { drawFinishCbLandmark, drawStreetParallax } from './sceneryRenderer';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

export class CanvasRenderer {
  private particles: Particle[] = [];

  public resetParticles(): void {
    this.particles.length = 0;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    racers: Racer[],
    cameraX: number,
    theme: ThemeMode,
    time: number,
    isRacing: boolean
  ): void {
    ctx.clearRect(0, 0, width, height);

    const skyHeight = Math.max(138, height * 0.28);
    const minimapBarHeight = 44;
    const trackTop = skyHeight;
    const trackBottom = height - minimapBarHeight;
    const trackHeight = Math.max(160, trackBottom - trackTop);

    // World-to-screen horizontal mapping: ~320 world units visible across viewport width
    const visibleWorldSpan = Math.max(240, Math.min(360, width * 0.28));
    const pxPerUnit = width / visibleWorldSpan;
    const worldToScreenX = (worldX: number) => (worldX - cameraX) * pxPerUnit + width * 0.14;

    this.drawBackdrop(ctx, width, height, skyHeight, trackTop, trackHeight, cameraX, pxPerUnit, worldToScreenX, theme, time);

    // Smart auto-scaling for 2 to 200+ participants
    const count = racers.length;
    const baseScale =
      count <= 8
        ? 0.92
        : count <= 20
          ? 0.74
          : count <= 50
            ? 0.58
            : count <= 120
              ? 0.46
              : 0.38;

    // Update & draw particles
    this.updateAndDrawParticles(ctx);

    // Depth sort by laneY so overlapping critters stack naturally
    const sortedForDraw = [...racers].sort((a, b) => a.laneY - b.laneY);

    // Draw visible racers
    const labelDrawList: Array<{
      racer: Racer;
      sx: number;
      sy: number;
      scale: number;
    }> = [];

    for (const racer of sortedForDraw) {
      const sx = worldToScreenX(racer.progress);
      if (sx < -90 || sx > width + 90) continue;

      const sy = trackTop + 34 + racer.laneY * Math.max(40, trackHeight - 76);
      const isTop3 = racer.rank <= 3;
      const scale = isTop3 && count > 25 ? baseScale * 1.18 : baseScale;

      if (isRacing) {
        this.spawnRacerParticles(racer, sx, sy, scale, theme);
      }

      drawCritter(ctx, {
        critterId: racer.critterId,
        cx: sx,
        cy: sy,
        scale,
        time,
        phase: isRacing ? racer.wobblePhase : time * 3.5 + racer.wobbleSeed,
        drama: racer.activeDrama?.type ?? null,
        theme,
        isLeaderGlow: racer.rank === 1,
      });

      // Always show name tags for <= 24 racers, OR for Top 5 & any racer with active drama in huge crowds
      if (count <= 24 || racer.rank <= 5 || racer.activeDrama !== null) {
        labelDrawList.push({ racer, sx, sy, scale });
      }
    }

    // Draw name pills on top of all critters so they are never obscured
    for (const item of labelDrawList) {
      this.drawNamePill(ctx, item.racer, item.sx, item.sy, item.scale, theme);
    }

    // Bottom progress minimap
    this.drawMinimap(ctx, width, height, minimapBarHeight, racers, theme);
  }

  private drawBackdrop(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    skyHeight: number,
    trackTop: number,
    trackHeight: number,
    cameraX: number,
    pxPerUnit: number,
    worldToScreenX: (worldX: number) => number,
    theme: ThemeMode,
    time: number
  ): void {
    const scrollPx = cameraX * pxPerUnit;

    if (theme === 'day') {
      // Watercolor pastel sky
      const sky = ctx.createLinearGradient(0, 0, 0, skyHeight);
      sky.addColorStop(0, '#c6e8f8');
      sky.addColorStop(0.7, '#eef8fc');
      sky.addColorStop(1, '#fff9eb');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, skyHeight);

      // Soft clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      const cloudSpan = width + 240;
      for (let i = 0; i < 6; i++) {
        const cx =
          (((i * 270 - scrollPx * 0.14) % cloudSpan) + cloudSpan) % cloudSpan - 120;
        const cy = 34 + (i % 3) * 26;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 8, 26, 0, Math.PI * 2);
        ctx.arc(cx + 46, cy, 19, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rolling pastel sage hills behind the street
      ctx.fillStyle = '#c4e8c2';
      ctx.beginPath();
      ctx.moveTo(0, skyHeight);
      for (let x = 0; x <= width + 60; x += 48) {
        const y =
          skyHeight - 24 + Math.sin((x + scrollPx * 0.22) * 0.012) * 11;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, skyHeight + 8);
      ctx.lineTo(0, skyHeight + 8);
      ctx.closePath();
      ctx.fill();

      // Pastel neighborhood houses & CB Centres campuses along the skyline!
      drawStreetParallax(ctx, width, skyHeight - 4, scrollPx, theme);

      // Cute low wooden fence in front of street
      const fenceSpacing = 54;
      const fenceOff = -((scrollPx * 0.65) % fenceSpacing);
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#d6bfa0';
      ctx.lineWidth = 1.3;
      ctx.fillRect(0, skyHeight - 9, width, 3.5);
      for (let x = fenceOff; x < width + fenceSpacing; x += fenceSpacing) {
        ctx.beginPath();
        ctx.roundRect(x, skyHeight - 17, 7, 17, 2.5);
        ctx.fill();
        ctx.stroke();
      }

      // Warm cream-sand pastel track
      const trackGrad = ctx.createLinearGradient(0, trackTop, 0, height);
      trackGrad.addColorStop(0, '#faecc8');
      trackGrad.addColorStop(0.5, '#f6e0b3');
      trackGrad.addColorStop(1, '#efd096');
      ctx.fillStyle = trackGrad;
      ctx.fillRect(0, trackTop, width, height - trackTop);

      // Soft green grass lip
      ctx.fillStyle = '#9dd49a';
      ctx.fillRect(0, trackTop, width, 7);

      // Horizontal lane dashes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([22, 20]);
      ctx.lineDashOffset = scrollPx;
      const laneCount = 5;
      for (let i = 1; i < laneCount; i++) {
        const y = trackTop + (trackHeight * i) / laneCount;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    } else {
      // Cozy Neon Night sky
      const sky = ctx.createLinearGradient(0, 0, 0, skyHeight);
      sky.addColorStop(0, '#090d1f');
      sky.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, skyHeight);

      // Twinkling stars
      ctx.fillStyle = '#fef3c7';
      for (let i = 0; i < 42; i++) {
        const sx =
          (((i * 97 - scrollPx * 0.06) % width) + width) % width;
        const sy = ((i * 43) % Math.max(30, skyHeight - 28)) + 12;
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.1 + i));
        ctx.fillRect(sx, sy, 2.2, 2.2);
      }
      ctx.globalAlpha = 1;

      // Cozy lit night street with pastel houses & CB Centres campuses!
      drawStreetParallax(ctx, width, skyHeight - 2, scrollPx, theme);

      // Dark night track
      const trackGrad = ctx.createLinearGradient(0, trackTop, 0, height);
      trackGrad.addColorStop(0, '#121b30');
      trackGrad.addColorStop(1, '#0b1120');
      ctx.fillStyle = trackGrad;
      ctx.fillRect(0, trackTop, width, height - trackTop);

      // Soft glowing horizon border
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, trackTop);
      ctx.lineTo(width, trackTop);
      ctx.stroke();

      // Glowing lane dashes
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([24, 22]);
      ctx.lineDashOffset = scrollPx;
      const laneCount = 5;
      for (let i = 1; i < laneCount; i++) {
        const y = trackTop + (trackHeight * i) / laneCount;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Distance milestone markers (START, 25%, 50%, 75%)
    const milestones = [
      { pos: 0, label: 'XUẤT PHÁT' },
      { pos: 250, label: '25%' },
      { pos: 500, label: '50%' },
      { pos: 750, label: '75%' },
    ];
    for (const m of milestones) {
      const mx = worldToScreenX(m.pos);
      if (mx < -60 || mx > width + 60) continue;
      ctx.strokeStyle =
        theme === 'day'
          ? 'rgba(120, 86, 52, 0.25)'
          : 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, trackTop + 8);
      ctx.lineTo(mx, trackTop + trackHeight);
      ctx.stroke();

      ctx.fillStyle =
        theme === 'day' ? 'rgba(61, 35, 20, 0.65)' : 'rgba(125, 211, 252, 0.8)';
      ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.label, mx, trackTop + 22);
    }

    // Checkered Finish Line + Grand CB Centres Flagship Campus at TRACK_LENGTH!
    const finishX = worldToScreenX(TRACK_LENGTH);
    if (finishX > -220 && finishX < width + 180) {
      drawFinishCbLandmark(ctx, finishX, trackTop - 2, theme);
    }
    if (finishX > -40 && finishX < width + 60) {
      const sq = 12;
      const rows = Math.ceil(trackHeight / sq);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#1e293b';
          ctx.fillRect(finishX + c * sq, trackTop + r * sq, sq, sq);
        }
      }
      // Finish flag banner at top
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(finishX - 24, trackTop - 28, 72, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏁 ĐÍCH', finishX + 12, trackTop - 16);
    }
  }

  private spawnRacerParticles(
    racer: Racer,
    sx: number,
    sy: number,
    scale: number,
    theme: ThemeMode
  ): void {
    if (this.particles.length > 260) return;

    const drama = racer.activeDrama?.type ?? null;
    if (drama === 'rocket') {
      this.particles.push({
        x: sx - 44 * scale,
        y: sy - 6 * scale + (Math.random() - 0.5) * 8,
        vx: -3.8 - Math.random() * 2,
        vy: (Math.random() - 0.5) * 1.1,
        life: 1,
        size: (5 + Math.random() * 6) * scale,
        color:
          Math.random() > 0.35 ? 'rgba(241, 245, 249, 0.85)' : '#fb923c',
      });
    } else if (drama === 'chili_fire') {
      this.particles.push({
        x: sx + 38 * scale,
        y: sy - 4 * scale + (Math.random() - 0.5) * 10,
        vx: 2.0 + Math.random() * 1.6,
        vy: -0.5 + (Math.random() - 0.5) * 1.3,
        life: 1,
        size: (4 + Math.random() * 4) * scale,
        color: Math.random() > 0.4 ? '#ef4444' : '#facc15',
      });
    } else if (drama === 'boba_boost' && Math.random() < 0.35) {
      this.particles.push({
        x: sx - 26 * scale,
        y: sy + (Math.random() - 0.5) * 18,
        vx: -2.2,
        vy: (Math.random() - 0.5) * 0.8,
        life: 1,
        size: 4.5 * scale,
        color: Math.random() > 0.5 ? '#f9a8d4' : '#6b4423',
      });
    } else if (!drama && racer.rank <= 15 && Math.random() < 0.14) {
      this.particles.push({
        x: sx - 22 * scale,
        y: sy + 36 * scale,
        vx: -1.4 - Math.random(),
        vy: -0.3 - Math.random() * 0.4,
        life: 1,
        size: 4 * scale,
        color:
          theme === 'day'
            ? 'rgba(255, 250, 240, 0.8)'
            : 'rgba(125, 211, 252, 0.45)',
      });
    }
  }

  private updateAndDrawParticles(ctx: CanvasRenderingContext2D): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.size * p.life), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawNamePill(
    ctx: CanvasRenderingContext2D,
    racer: Racer,
    sx: number,
    sy: number,
    scale: number,
    theme: ThemeMode
  ): void {
    const medal =
      racer.rank === 1
        ? '👑 '
        : racer.rank === 2
          ? '🥈 '
          : racer.rank === 3
            ? '🥉 '
            : '';
    const displayName =
      racer.name.length > 16 ? racer.name.slice(0, 15) + '…' : racer.name;
    const label = `${medal}${displayName}`;

    ctx.font =
      racer.rank <= 3
        ? 'bold 12px "Be Vietnam Pro", sans-serif'
        : '600 10.5px "Be Vietnam Pro", sans-serif';
    const tw = ctx.measureText(label).width;
    const pillW = tw + 14;
    const pillH = racer.rank <= 3 ? 21 : 18;
    const pillX = sx - pillW / 2;
    const pillY = sy - 46 * scale - pillH - 2;

    if (racer.rank === 1) {
      ctx.fillStyle = 'rgba(202, 138, 4, 0.92)';
      ctx.strokeStyle = '#fef08a';
    } else if (racer.rank === 2) {
      ctx.fillStyle = 'rgba(71, 85, 105, 0.9)';
      ctx.strokeStyle = '#e2e8f0';
    } else if (racer.rank === 3) {
      ctx.fillStyle = 'rgba(154, 52, 18, 0.9)';
      ctx.strokeStyle = '#fdba74';
    } else {
      ctx.fillStyle =
        theme === 'day'
          ? 'rgba(61, 35, 20, 0.76)'
          : 'rgba(15, 23, 42, 0.82)';
      ctx.strokeStyle =
        theme === 'day'
          ? 'rgba(253, 230, 138, 0.7)'
          : 'rgba(56, 189, 248, 0.65)';
    }

    ctx.lineWidth = racer.rank <= 3 ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, sx, pillY + pillH / 2 + 0.5);
  }

  private drawMinimap(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    barHeight: number,
    racers: Racer[],
    theme: ThemeMode
  ): void {
    const topY = height - barHeight;
    ctx.fillStyle =
      theme === 'day'
        ? 'rgba(255, 251, 235, 0.88)'
        : 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, topY, width, barHeight);

    ctx.strokeStyle =
      theme === 'day'
        ? 'rgba(180, 140, 95, 0.35)'
        : 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.lineTo(width, topY);
    ctx.stroke();

    const padX = Math.max(24, width * 0.05);
    const barW = Math.max(120, width - padX * 2);
    const barY = topY + barHeight / 2;

    // Progress rail
    ctx.fillStyle =
      theme === 'day' ? 'rgba(180, 140, 95, 0.28)' : 'rgba(51, 65, 85, 0.8)';
    ctx.beginPath();
    ctx.roundRect(padX, barY - 4, barW, 8, 4);
    ctx.fill();

    // Finish flag dot
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(padX + barW, barY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Dots for every racer (Top 3 highlighted larger & brighter)
    for (const r of racers) {
      const ratio = Math.max(0, Math.min(1, r.progress / TRACK_LENGTH));
      const dx = padX + ratio * barW;
      const dy = barY + (r.laneY - 0.5) * 14;
      const isTop3 = r.rank <= 3;

      ctx.fillStyle =
        r.rank === 1
          ? '#facc15'
          : r.rank === 2
            ? '#e2e8f0'
            : r.rank === 3
              ? '#fb923c'
              : theme === 'day'
                ? 'rgba(120, 80, 45, 0.55)'
                : 'rgba(56, 189, 248, 0.55)';

      ctx.beginPath();
      ctx.arc(dx, dy, isTop3 ? 5.2 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (isTop3) {
        ctx.strokeStyle = '#3d2314';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  }
}

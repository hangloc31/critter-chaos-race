import { useEffect, useRef } from 'react';
import { drawCritter } from '../renderer/critterSprites';
import type { ThemeMode } from '../types/race';

interface CritterPreviewProps {
  critterId: string;
  size?: number;
  theme?: ThemeMode;
  animate?: boolean;
  className?: string;
}

export function CritterPreview({
  critterId,
  size = 56,
  theme = 'day',
  animate = false,
  className = '',
}: CritterPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    const render = (now: number) => {
      const t = now / 1000;
      ctx.clearRect(0, 0, size, size);
      drawCritter(ctx, {
        critterId,
        cx: size / 2,
        cy: size * 0.54,
        scale: size / 105,
        time: t,
        phase: animate ? t * 9 : 0.4,
        drama: null,
        theme,
      });
      if (animate) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [critterId, size, theme, animate]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`shrink-0 ${className}`}
    />
  );
}

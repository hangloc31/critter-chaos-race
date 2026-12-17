import {
  Moon,
  Play,
  RotateCcw,
  Settings,
  Square,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BUILT_IN_CRITTERS,
  type CommentaryMessage,
  type RacePhase,
  type Racer,
  type ThemeMode,
} from '../types/race';

interface TopHudProps {
  phase: RacePhase;
  countdownValue: number | null;
  remainingSeconds: number;
  topRacers: Racer[];
  totalRacers: number;
  commentary: CommentaryMessage | null;
  theme: ThemeMode;
  muted: boolean;
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
}

const CRITTER_EMOJI = new Map<string, string>(
  BUILT_IN_CRITTERS.map((c) => [c.id, c.emoji])
);

export function TopHud({
  phase,
  countdownValue,
  remainingSeconds,
  topRacers,
  totalRacers,
  commentary,
  theme,
  muted,
  onStart,
  onStop,
  onReset,
  onToggleTheme,
  onToggleMute,
  onOpenSettings,
}: TopHudProps) {
  const isDay = theme === 'day';
  const isHype = phase === 'racing' && remainingSeconds <= 5;

  const glassCard = isDay
    ? 'bg-white/80 text-amber-950 border-amber-900/15 shadow-lg shadow-amber-900/10'
    : 'bg-slate-900/80 text-slate-100 border-sky-400/25 shadow-lg shadow-black/40';

  const iconBtn = isDay
    ? 'bg-white/85 hover:bg-white text-amber-950 border-amber-900/15'
    : 'bg-slate-900/85 hover:bg-slate-800 text-slate-100 border-sky-400/25';

  const formatTimer = (sec: number) => {
    const clamped = Math.max(0, sec);
    return clamped < 10 ? clamped.toFixed(1) + 's' : Math.ceil(clamped) + 's';
  };

  return (
    <>
      {/* Top Bar Overlay */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-4">
        {/* Top-Left: Company Brand Logo + Compact Live Top 5 Leaderboard */}
        <div className="pointer-events-none flex flex-col gap-2.5">
          <div
            className={`pointer-events-auto w-36 rounded-2xl border bg-white/90 px-3 py-2 backdrop-blur-md transition sm:w-56 ${
              isDay
                ? 'border-amber-900/15 shadow-lg shadow-amber-900/10'
                : 'border-white/40 shadow-lg shadow-black/40'
            }`}
          >
            <img
              src="/cb-centres-logo.png"
              alt="CB CENTRES — Create a better life"
              className="block h-auto w-full object-contain"
              draggable={false}
            />
          </div>

          <div
            className={`pointer-events-auto hidden w-56 rounded-2xl border p-2.5 backdrop-blur-md transition sm:block ${glassCard}`}
          >
            <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-bold uppercase tracking-wider opacity-75">
              <span className="flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                Top Dẫn Đầu
              </span>
              <span>{totalRacers} bé</span>
            </div>
            <div className="space-y-1">
              {topRacers.slice(0, 5).map((r, idx) => {
                const medal =
                  idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
                const emoji = CRITTER_EMOJI.get(r.critterId) ?? '🖼️';
                const pct = Math.min(100, Math.round((r.progress / 1000) * 100));
                return (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold ${
                      idx === 0
                        ? isDay
                          ? 'bg-amber-200/75 text-amber-950'
                          : 'bg-amber-500/25 text-amber-200'
                        : ''
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <span className="w-4 shrink-0 text-center">{medal}</span>
                      <span className="shrink-0">{emoji}</span>
                      <span className="truncate">{r.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] opacity-75">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top-Center: Timer & Live Commentary */}
        <div className="pointer-events-none flex flex-1 flex-col items-center gap-2">
          <div
            className={`pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-2 backdrop-blur-md transition ${glassCard} ${
              isHype ? 'animate-hype-pulse !border-rose-500 !bg-rose-600 !text-white' : ''
            }`}
          >
            <span className="font-display text-sm font-semibold tracking-tight sm:text-base">
              🐾 Đường Đua CB
            </span>
            <span className="h-4 w-px bg-current opacity-20" />
            <span className="font-mono text-lg font-extrabold tabular-nums sm:text-xl">
              {formatTimer(remainingSeconds)}
            </span>
          </div>

          {commentary && phase === 'racing' && (
            <div
              key={commentary.id}
              className={`animate-pop-in max-w-xl rounded-full border px-4 py-1.5 text-center text-xs font-semibold shadow-lg backdrop-blur-md sm:text-sm ${
                commentary.tone === 'hype'
                  ? 'border-rose-400 bg-rose-600/95 text-white'
                  : commentary.tone === 'boost'
                    ? isDay
                      ? 'border-amber-400 bg-amber-50/95 text-amber-950'
                      : 'border-amber-400/60 bg-amber-950/90 text-amber-100'
                    : isDay
                      ? 'border-sky-300 bg-white/95 text-slate-800'
                      : 'border-sky-400/50 bg-slate-900/90 text-sky-100'
              }`}
            >
              {commentary.text}
            </div>
          )}
        </div>

        {/* Top-Right: Controls & Slide-out Settings Trigger */}
        <div className="pointer-events-auto flex items-center gap-2">
          {phase === 'idle' || phase === 'finished' ? (
            <button
              type="button"
              onClick={onStart}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-orange-500/30 transition hover:brightness-105 active:scale-95 sm:text-sm"
            >
              <Play className="h-4 w-4 fill-current" />
              <span className="hidden sm:inline">Bắt đầu</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStop}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-500/30 transition hover:bg-rose-600 active:scale-95 sm:text-sm"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span className="hidden sm:inline">Dừng</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            title="Đặt lại vạch xuất phát"
            className={`cursor-pointer rounded-xl border p-2.5 backdrop-blur-md transition active:scale-95 ${iconBtn}`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDay ? 'Chuyển sang Neon Đêm' : 'Chuyển sang Màu nước Ban ngày'}
            className={`cursor-pointer rounded-xl border p-2.5 backdrop-blur-md transition active:scale-95 ${iconBtn}`}
          >
            {isDay ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-300" />}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            className={`cursor-pointer rounded-xl border p-2.5 backdrop-blur-md transition active:scale-95 ${iconBtn}`}
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-rose-500" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Mở thanh cài đặt (S)"
            className={`relative flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold backdrop-blur-md transition active:scale-95 sm:text-sm ${iconBtn}`}
          >
            <Settings className="h-4 w-4" />
            <span className="hidden md:inline">Cài đặt</span>
            <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              {totalRacers}
            </span>
          </button>
        </div>
      </div>

      {/* Big Center Call-To-Action when Idle */}
      {phase === 'idle' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <button
            type="button"
            onClick={onStart}
            className="pointer-events-auto group flex cursor-pointer items-center gap-3 rounded-full border-4 border-white/80 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-8 py-4 font-display text-xl font-bold text-white shadow-2xl shadow-orange-500/40 transition hover:scale-105 active:scale-95 sm:text-2xl"
          >
            <Play className="h-7 w-7 fill-current transition group-hover:translate-x-0.5" />
            XUẤT PHÁT NGAY!
          </button>
        </div>
      )}

      {/* Big 3-2-1-GO! Countdown Overlay */}
      {phase === 'countdown' && countdownValue !== null && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div
            key={countdownValue}
            className="animate-pop-in font-display text-8xl font-extrabold text-white drop-shadow-[0_6px_18px_rgba(61,35,20,0.65)] sm:text-9xl"
          >
            {countdownValue > 0 ? countdownValue : 'CHẠY! 🏁'}
          </div>
        </div>
      )}
    </>
  );
}

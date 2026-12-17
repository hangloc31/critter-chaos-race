import { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  Download,
  RotateCcw,
  Search,
  Trophy,
  UserMinus,
  X,
} from 'lucide-react';
import type { Racer, ThemeMode } from '../types/race';
import { buildRankingsCsv, formatRankingsText } from '../utils/participants';
import { CritterPreview } from './CritterPreview';

interface ResultModalProps {
  open: boolean;
  rankings: Racer[];
  theme: ThemeMode;
  onClose: () => void;
  onRaceAgain: () => void;
  onEliminateAndRace: (count: 1 | 3) => void;
}

export function ResultModal({
  open,
  rankings,
  theme,
  onClose,
  onRaceAgain,
  onEliminateAndRace,
}: ResultModalProps) {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  // Fire celebratory confetti when modal opens!
  useEffect(() => {
    if (!open || rankings.length === 0) return;
    setSearch('');

    const fire = (particleRatio: number, opts: confetti.Options) => {
      void confetti({
        origin: { y: 0.6 },
        ...opts,
        particleCount: Math.floor(140 * particleRatio),
      });
    };

    fire(0.35, { spread: 60, startVelocity: 48 });
    fire(0.25, { spread: 100, decay: 0.91, scalar: 0.9 });
    const t = window.setTimeout(() => {
      fire(0.3, { spread: 80, origin: { x: 0.2, y: 0.65 } });
      fire(0.3, { spread: 80, origin: { x: 0.8, y: 0.65 } });
    }, 350);

    return () => clearTimeout(t);
  }, [open, rankings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rankings;
    return rankings.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || String(r.rank).includes(q)
    );
  }, [rankings, search]);

  if (!open || rankings.length === 0) return null;

  const isDay = theme === 'day';
  const top1 = rankings[0];
  const top2 = rankings[1];
  const top3 = rankings[2];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatRankingsText(rankings));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleExportCsv = () => {
    const csv = buildRankingsCsv(rankings);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ket-qua-duong-dua-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canEliminate1 = rankings.length > 2;
  const canEliminate3 = rankings.length > 4;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-md sm:p-6">
      <div
        className={`animate-pop-in flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${
          isDay
            ? 'border-amber-200 bg-gradient-to-b from-amber-50 to-white text-amber-950'
            : 'border-sky-400/30 bg-gradient-to-b from-slate-900 to-slate-950 text-slate-100'
        }`}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-current/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-7 w-7 text-amber-500" />
            <div>
              <h2 className="font-display text-xl font-extrabold sm:text-2xl">
                🎉 KẾT QUẢ CHUNG CUỘC
              </h2>
              <p className="text-xs opacity-70">
                Tổng cộng {rankings.length} thí sinh tham gia tranh tài
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-current/15 p-2 opacity-75 transition hover:opacity-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Highlighted Podium Top 1 - 2 - 3 */}
        <div className="grid grid-cols-3 items-end gap-2.5 px-4 pb-4 pt-5 sm:gap-4 sm:px-8">
          {/* 2nd Place (Left) */}
          <div className="flex flex-col items-center">
            {top2 && (
              <>
                <CritterPreview critterId={top2.critterId} size={74} theme={theme} animate />
                <div className="mt-1 w-full rounded-t-2xl border-2 border-slate-300 bg-gradient-to-b from-slate-200 to-slate-300/80 px-2 py-3 text-center text-slate-900 shadow-md">
                  <div className="text-2xl">🥈</div>
                  <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                    Giải Nhì
                  </div>
                  <div className="mt-0.5 truncate font-display text-sm font-extrabold sm:text-base">
                    {top2.name}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 1st Place (Center - Tallest & Glowing!) */}
          <div className="flex flex-col items-center">
            {top1 && (
              <>
                <div className="mb-0.5 animate-bounce text-3xl">👑</div>
                <CritterPreview critterId={top1.critterId} size={92} theme={theme} animate />
                <div className="mt-1 w-full rounded-t-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-300 via-yellow-300 to-amber-400 px-2 py-5 text-center text-amber-950 shadow-xl shadow-amber-500/30">
                  <div className="text-3xl">🥇</div>
                  <div className="text-xs font-extrabold uppercase tracking-wider">
                    Quán Quân
                  </div>
                  <div className="mt-1 truncate font-display text-base font-extrabold sm:text-xl">
                    {top1.name}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 3rd Place (Right) */}
          <div className="flex flex-col items-center">
            {top3 && (
              <>
                <CritterPreview critterId={top3.critterId} size={68} theme={theme} animate />
                <div className="mt-1 w-full rounded-t-2xl border-2 border-orange-300 bg-gradient-to-b from-orange-200 to-amber-300/80 px-2 py-2.5 text-center text-orange-950 shadow-md">
                  <div className="text-2xl">🥉</div>
                  <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                    Giải Ba
                  </div>
                  <div className="mt-0.5 truncate font-display text-sm font-extrabold sm:text-base">
                    {top3.name}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Full Rankings List + Search */}
        <div className="flex min-h-0 flex-1 flex-col border-t border-current/10 px-4 py-3 sm:px-6">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider opacity-75">
              Bảng xếp hạng đầy đủ ({filtered.length})
            </span>
            <div className="relative w-56 sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm nhanh theo tên hoặc hạng..."
                className={`w-full rounded-xl border py-1.5 pl-8 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDay
                    ? 'border-amber-900/15 bg-white text-amber-950'
                    : 'border-slate-700 bg-slate-800 text-slate-100'
                }`}
              />
            </div>
          </div>

          <div className="custom-scroll flex-1 space-y-1 overflow-y-auto pr-1">
            {filtered.map((r) => {
              const isTop1 = r.rank === 1;
              const isTop2 = r.rank === 2;
              const isTop3 = r.rank === 3;
              const rowClass = isTop1
                ? 'border-amber-400 bg-amber-400/20 font-bold'
                : isTop2
                  ? 'border-slate-300 bg-slate-300/20 font-bold'
                  : isTop3
                    ? 'border-orange-400 bg-orange-400/20 font-bold'
                    : 'border-transparent bg-current/[0.03]';

              return (
                <div
                  key={r.id}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${rowClass}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-9 shrink-0 text-center font-mono font-extrabold">
                      {isTop1 ? '🥇' : isTop2 ? '🥈' : isTop3 ? '🥉' : `#${r.rank}`}
                    </span>
                    <CritterPreview critterId={r.critterId} size={34} theme={theme} />
                    <span className="truncate">{r.name}</span>
                  </div>
                  <span className="shrink-0 font-mono text-xs opacity-70">
                    {Math.min(100, Math.round((r.progress / 1000) * 100))}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-current/10 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-current/15 px-3 py-2 text-xs font-bold transition hover:bg-current/5"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-500" />
                  Đã copy!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy kết quả
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-current/15 px-3 py-2 text-xs font-bold transition hover:bg-current/5"
            >
              <Download className="h-4 w-4" />
              Xuất CSV
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {canEliminate1 && (
              <button
                type="button"
                onClick={() => onEliminateAndRace(1)}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-rose-500/25 transition hover:bg-rose-600 active:scale-95 sm:text-sm"
              >
                <UserMinus className="h-4 w-4" />
                Loại Top 1 &amp; Đua tiếp
              </button>
            )}
            {canEliminate3 && (
              <button
                type="button"
                onClick={() => onEliminateAndRace(3)}
                className="hidden cursor-pointer items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-bold text-white shadow-md transition hover:bg-purple-700 active:scale-95 sm:flex sm:text-sm"
              >
                <UserMinus className="h-4 w-4" />
                Loại Top 3
              </button>
            )}
            <button
              type="button"
              onClick={onRaceAgain}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-orange-500/30 transition hover:brightness-105 active:scale-95 sm:text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              Đua lại ngay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

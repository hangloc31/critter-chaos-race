import { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Music,
  RotateCcw,
  Shuffle,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  BUILT_IN_CRITTERS,
  type BgmVibe,
  type ChaosLevel,
  type CustomCritter,
  type PresetList,
  type RaceConfig,
  type WinnerRecord,
} from '../types/race';
import {
  generateQuickParticipants,
  parseExcelArrayBuffer,
  parseParticipantText,
  shuffleList,
} from '../utils/participants';
import { CritterPreview } from './CritterPreview';

type DrawerTab = 'list' | 'critters' | 'race' | 'audio';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  participants: string[];
  onChangeParticipants: (list: string[]) => void;
  config: RaceConfig;
  onChangeConfig: (patch: Partial<RaceConfig>) => void;
  presets: PresetList[];
  onSavePreset: (name: string, list: string[]) => void;
  onDeletePreset: (id: string) => void;
  customCritters: CustomCritter[];
  onAddCustomCritter: (critter: CustomCritter) => void;
  onDeleteCustomCritter: (id: string) => void;
  winnersHistory: WinnerRecord[];
  onRestoreWinners: () => void;
  onClearWinners: () => void;
  customTrackName: string | null;
  onUploadCustomAudio: (file: File) => void;
  onPreviewAudio: () => void;
}

export function SettingsDrawer({
  open,
  onClose,
  participants,
  onChangeParticipants,
  config,
  onChangeConfig,
  presets,
  onSavePreset,
  onDeletePreset,
  customCritters,
  onAddCustomCritter,
  onDeleteCustomCritter,
  winnersHistory,
  onRestoreWinners,
  onClearWinners,
  customTrackName,
  onUploadCustomAudio,
  onPreviewAudio,
}: SettingsDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('list');
  const [textInput, setTextInput] = useState(participants.join('\n'));
  const [presetName, setPresetName] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTextInput(participants.join('\n'));
  }, [participants]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const isDay = config.theme === 'day';

  const applyTextList = (raw: string) => {
    setTextInput(raw);
    const parsed = parseParticipantText(raw);
    if (parsed.length >= 2) {
      onChangeParticipants(parsed);
    }
  };

  const handleListFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isExcel = /\.(xlsx|xls)$/i.test(file.name);
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const parsed = isExcel
          ? parseExcelArrayBuffer(reader.result as ArrayBuffer)
          : parseParticipantText(String(reader.result ?? ''));

        if (parsed.length >= 2) {
          setTextInput(parsed.join('\n'));
          onChangeParticipants(parsed);
          setImportNotice(`✅ Đã nhập ${parsed.length} thí sinh từ "${file.name}"`);
        } else {
          setImportNotice('⚠️ File cần có tối thiểu 2 tên hợp lệ.');
        }
      } catch {
        setImportNotice('⚠️ Không đọc được file, vui lòng kiểm tra định dạng.');
      }
      setTimeout(() => setImportNotice(null), 3500);
    };

    if (isExcel) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file, 'utf-8');
    }
    e.target.value = '';
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl) return;
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 18) || 'Thú riêng';
      const newCritter: CustomCritter = {
        id: `custom_${Date.now()}`,
        name: cleanName,
        dataUrl,
      };
      onAddCustomCritter(newCritter);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUploadCustomAudio(file);
    onChangeConfig({ bgmVibe: 'custom' });
    e.target.value = '';
  };

  const toggleCritter = (id: string) => {
    const current = new Set(config.enabledCritterIds);
    if (current.has(id)) {
      if (current.size <= 1) return; // Keep at least 1 critter active
      current.delete(id);
    } else {
      current.add(id);
    }
    onChangeConfig({ enabledCritterIds: Array.from(current) });
  };

  const allCritterIds = [
    ...BUILT_IN_CRITTERS.map((c) => c.id),
    ...customCritters.map((c) => c.id),
  ];

  const handleSavePresetClick = () => {
    const parsed = parseParticipantText(textInput);
    const trimmedName = presetName.trim();
    if (!trimmedName || parsed.length < 2) return;
    onSavePreset(trimmedName, parsed);
    setPresetName('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const panelBg = isDay
    ? 'bg-amber-50/95 text-amber-950 border-amber-900/15'
    : 'bg-slate-900/95 text-slate-100 border-sky-400/20';

  const cardBg = isDay
    ? 'bg-white/85 border-amber-900/10'
    : 'bg-slate-800/80 border-slate-700';

  const subtleBtn = isDay
    ? 'bg-white hover:bg-amber-100/70 border-amber-900/15 text-amber-950'
    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100';

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/35 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Slide-out Right Drawer */}
      <aside
        className={`fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out ${panelBg} ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-current/10 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold">⚙️ Cài đặt Đường Đua</h2>
            <p className="text-xs opacity-70">
              Phím tắt: <kbd className="rounded bg-current/10 px-1">Space</kbd> Chạy •{' '}
              <kbd className="rounded bg-current/10 px-1">M</kbd> Tiếng •{' '}
              <kbd className="rounded bg-current/10 px-1">S</kbd> Cài đặt
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`cursor-pointer rounded-xl border p-2 transition ${subtleBtn}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 gap-1 border-b border-current/10 p-2 text-xs font-bold">
          {[
            { id: 'list' as const, label: 'Danh sách', icon: Users },
            { id: 'critters' as const, label: 'Thú đua', icon: Sparkles },
            { id: 'race' as const, label: 'Cuộc đua', icon: Sliders },
            { id: 'audio' as const, label: 'Âm thanh', icon: Music },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl py-2 transition ${
                  active
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'opacity-70 hover:bg-current/5 hover:opacity-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="custom-scroll flex-1 space-y-4 overflow-y-auto p-4">
          {/* TAB 1: PARTICIPANTS */}
          {tab === 'list' && (
            <>
              <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                    Danh sách thí sinh ({participants.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeParticipants(shuffleList(participants))}
                      className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${subtleBtn}`}
                    >
                      <Shuffle className="h-3 w-3" />
                      Trộn
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${subtleBtn}`}
                    >
                      <Upload className="h-3 w-3" />
                      Excel/CSV
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv,.txt"
                      className="hidden"
                      onChange={handleListFileUpload}
                    />
                  </div>
                </div>

                {importNotice && (
                  <div className="mb-2 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold">
                    {importNotice}
                  </div>
                )}

                <textarea
                  value={textInput}
                  onChange={(e) => applyTextList(e.target.value)}
                  rows={7}
                  placeholder="Nhập mỗi dòng 1 tên (tối thiểu 2 người)..."
                  className={`custom-scroll w-full rounded-xl border p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                    isDay
                      ? 'border-amber-900/15 bg-amber-50/50 text-amber-950'
                      : 'border-slate-600 bg-slate-900 text-slate-100'
                  }`}
                />

                {/* Quick Generate Buttons for All-Hands */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold opacity-70">Tạo nhanh:</span>
                  {[15, 50, 100, 200].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onChangeParticipants(generateQuickParticipants(n))}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold transition ${subtleBtn}`}
                    >
                      {n} người
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets */}
              <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider opacity-75">
                  Lưu danh sách mẫu (Presets)
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="VD: Team Design, All-Hands Q4..."
                    className={`flex-1 rounded-xl border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                      isDay
                        ? 'border-amber-900/15 bg-amber-50/50'
                        : 'border-slate-600 bg-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleSavePresetClick}
                    className="flex cursor-pointer items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
                  >
                    {savedNotice ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                    Lưu
                  </button>
                </div>

                {presets.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {presets.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-xl border border-current/10 px-2.5 py-1.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => onChangeParticipants(p.participants)}
                          className="flex flex-1 cursor-pointer items-center justify-between pr-2 text-left font-semibold hover:text-amber-500"
                        >
                          <span className="truncate">{p.name}</span>
                          <span className="opacity-65">{p.participants.length} người</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePreset(p.id)}
                          className="cursor-pointer rounded p-1 text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Winners History */}
              {winnersHistory.length > 0 && (
                <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                      🏆 Đã thắng ({winnersHistory.length})
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={onRestoreWinners}
                        className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${subtleBtn}`}
                      >
                        <RotateCcw className="h-3 w-3" />
                        Thêm lại
                      </button>
                      <button
                        type="button"
                        onClick={onClearWinners}
                        className="cursor-pointer rounded-lg border border-rose-500/30 px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {winnersHistory.map((w, idx) => (
                      <span
                        key={`${w.name}_${idx}`}
                        className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-300"
                      >
                        Lượt {w.round}: {w.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: CRITTERS */}
          {tab === 'critters' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                  Đang bật {config.enabledCritterIds.length}/{allCritterIds.length} loài
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ enabledCritterIds: allCritterIds })}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold ${subtleBtn}`}
                  >
                    Bật tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="flex cursor-pointer items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-white hover:bg-amber-600"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Ảnh riêng
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {BUILT_IN_CRITTERS.map((c) => {
                  const enabled = config.enabledCritterIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCritter(c.id)}
                      className={`flex cursor-pointer flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                        enabled
                          ? isDay
                            ? 'border-amber-500 bg-amber-100/70 shadow-sm'
                            : 'border-sky-400 bg-sky-500/15 shadow-sm'
                          : `${cardBg} opacity-50 grayscale`
                      }`}
                    >
                      <CritterPreview critterId={c.id} size={62} theme={config.theme} />
                      <div className="mt-1 text-xs font-bold">{c.name}</div>
                      <div className="mt-0.5 line-clamp-1 text-[10px] opacity-70">
                        {c.tagline}
                      </div>
                    </button>
                  );
                })}

                {customCritters.map((c) => {
                  const enabled = config.enabledCritterIds.includes(c.id);
                  return (
                    <div
                      key={c.id}
                      className={`relative flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                        enabled
                          ? isDay
                            ? 'border-amber-500 bg-amber-100/70'
                            : 'border-sky-400 bg-sky-500/15'
                          : `${cardBg} opacity-50 grayscale`
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onDeleteCustomCritter(c.id)}
                        className="absolute right-1.5 top-1.5 cursor-pointer rounded-full bg-rose-500/90 p-1 text-white hover:bg-rose-600"
                        title="Xóa ảnh này"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCritter(c.id)}
                        className="flex cursor-pointer flex-col items-center"
                      >
                        <img
                          src={c.dataUrl}
                          alt={c.name}
                          className="h-14 w-14 rounded-xl object-cover"
                        />
                        <div className="mt-1.5 max-w-[120px] truncate text-xs font-bold">
                          {c.name}
                        </div>
                        <div className="text-[10px] opacity-70">Ảnh tự tải</div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 3: RACE & THEME */}
          {tab === 'race' && (
            <>
              <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                    Thời gian đua
                  </span>
                  <span className="font-mono text-sm font-extrabold text-amber-500">
                    {config.durationSeconds} giây
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={90}
                  step={5}
                  value={config.durationSeconds}
                  onChange={(e) =>
                    onChangeConfig({ durationSeconds: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500"
                />
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {[15, 25, 45, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onChangeConfig({ durationSeconds: sec })}
                      className={`cursor-pointer rounded-xl border py-1.5 text-xs font-bold transition ${
                        config.durationSeconds === sec
                          ? 'border-amber-500 bg-amber-500 text-white'
                          : subtleBtn
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider opacity-75">
                  Mức độ Drama &quot;Lầy&quot;
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'off', label: '😇 Tắt', desc: 'Chạy thuần túy' },
                      { id: 'normal', label: '😂 Vừa', desc: 'Vui & cân bằng' },
                      { id: 'chaos', label: '🔥 Siêu Lầy', desc: 'Drama liên tục!' },
                    ] as Array<{ id: ChaosLevel; label: string; desc: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeConfig({ chaosLevel: item.id })}
                      className={`cursor-pointer rounded-xl border p-2.5 text-center transition ${
                        config.chaosLevel === item.id
                          ? 'border-amber-500 bg-amber-500 text-white'
                          : subtleBtn
                      }`}
                    >
                      <div className="text-xs font-bold">{item.label}</div>
                      <div className="mt-0.5 text-[10px] opacity-80">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider opacity-75">
                  Giao diện đường đua
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ theme: 'day' })}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                      config.theme === 'day'
                        ? 'border-amber-500 bg-amber-100 text-amber-950'
                        : subtleBtn
                    }`}
                  >
                    <div className="text-sm font-bold">🎨 Màu nước Ban ngày</div>
                    <div className="mt-0.5 text-[11px] opacity-75">
                      Pastel ấm áp, dễ nhìn trên máy chiếu
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ theme: 'neon' })}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                      config.theme === 'neon'
                        ? 'border-sky-400 bg-slate-800 text-sky-100'
                        : subtleBtn
                    }`}
                  >
                    <div className="text-sm font-bold">🌙 Neon Sticker Đêm</div>
                    <div className="mt-0.5 text-[11px] opacity-75">
                      Nền tối nổi bật sticker phát sáng
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* TAB 4: AUDIO */}
          {tab === 'audio' && (
            <>
              <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                    Phong cách Nhạc nền
                  </span>
                  <button
                    type="button"
                    onClick={onPreviewAudio}
                    className="flex cursor-pointer items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-600"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe thử
                  </button>
                </div>

                <div className="space-y-2">
                  {(
                    [
                      {
                        id: 'arcade',
                        title: '🎮 Arcade Vui Nhộn',
                        desc: 'Nhịp 138 BPM sôi động kiểu Nintendo Party',
                      },
                      {
                        id: 'intense',
                        title: '⚡ Kịch Tính Đua Xe',
                        desc: 'Synthwave 148 BPM dồn dập, cực cháy',
                      },
                      {
                        id: 'lofi',
                        title: '☕ Chill Lo-fi Nhẹ Nhàng',
                        desc: 'Vui tươi, thư giãn cho họp sáng',
                      },
                    ] as Array<{ id: BgmVibe; title: string; desc: string }>
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onChangeConfig({ bgmVibe: v.id })}
                      className={`w-full cursor-pointer rounded-xl border p-2.5 text-left transition ${
                        config.bgmVibe === v.id
                          ? 'border-amber-500 bg-amber-500/15'
                          : subtleBtn
                      }`}
                    >
                      <div className="text-xs font-bold">{v.title}</div>
                      <div className="text-[11px] opacity-70">{v.desc}</div>
                    </button>
                  ))}
                </div>

                <div className="mt-3 border-t border-current/10 pt-3">
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed py-2.5 text-xs font-bold transition ${subtleBtn}`}
                  >
                    <Upload className="h-4 w-4" />
                    {customTrackName
                      ? `Đang chọn MP3: ${customTrackName}`
                      : 'Tải nhạc MP3 / WAV riêng của bạn'}
                  </button>
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={handleAudioUpload}
                  />
                  <p className="mt-1.5 text-[11px] opacity-70">
                    ✨ Tự động tăng tốc nhịp nhạc (1.2x) ở 5 giây cuối cùng để tăng độ kịch tính!
                  </p>
                </div>
              </div>

              <div className={`space-y-3 rounded-2xl border p-3.5 ${cardBg}`}>
                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold">
                    <span>🎵 Âm lượng Nhạc nền</span>
                    <span>{Math.round(config.bgmVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.bgmVolume}
                    onChange={(e) =>
                      onChangeConfig({ bgmVolume: Number(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold">
                    <span>🔊 Âm lượng Hiệu ứng (SFX)</span>
                    <span>{Math.round(config.sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.sfxVolume}
                    onChange={(e) =>
                      onChangeConfig({ sfxVolume: Number(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

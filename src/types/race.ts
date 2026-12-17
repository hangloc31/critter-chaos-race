export type BuiltInCritterId =
  | 'capybara'
  | 'chicken'
  | 'duck'
  | 'fat_cat'
  | 'derp_dog'
  | 'grumpy_tiger'
  | 'panda';

export interface BuiltInCritterInfo {
  id: BuiltInCritterId;
  name: string;
  emoji: string;
  tagline: string;
  accentColor: string;
}

export const BUILT_IN_CRITTERS: BuiltInCritterInfo[] = [
  {
    id: 'capybara',
    name: 'Capybara Tỉnh Bơ',
    emoji: '🦫',
    tagline: 'Chạy đua nhưng tâm bất biến',
    accentColor: '#d99b66',
  },
  {
    id: 'chicken',
    name: 'Gà Mắt Lồi',
    emoji: '🐔',
    tagline: 'Vừa chạy vừa la thất thanh',
    accentColor: '#ef4444',
  },
  {
    id: 'duck',
    name: 'Vịt Mũ Rơm',
    emoji: '🦆',
    tagline: 'Ngơ ngác nhưng quyết làm Vua Hải Tặc',
    accentColor: '#eab308',
  },
  {
    id: 'fat_cat',
    name: 'Mèo Béo Xám',
    emoji: '🐱',
    tagline: 'Tròn ủng nhưng lăn cực nhanh',
    accentColor: '#94a3b8',
  },
  {
    id: 'derp_dog',
    name: 'Chó Ngáo',
    emoji: '🐶',
    tagline: 'Răng vẩu cười tươi quên đường về',
    accentColor: '#d49a45',
  },
  {
    id: 'grumpy_tiger',
    name: 'Hổ Quạu',
    emoji: '🐯',
    tagline: 'Mặt quạu nhưng chạy rất gắt',
    accentColor: '#f59e0b',
  },
  {
    id: 'panda',
    name: 'Gấu Trúc Béo',
    emoji: '🐼',
    tagline: 'Mũm mĩm tương phản cực nổi',
    accentColor: '#334155',
  },
];

export interface CustomCritter {
  id: string;
  name: string;
  dataUrl: string;
}

export type DramaEventType =
  | 'sleep'
  | 'chili_fire'
  | 'banana_slip'
  | 'ufo_beam'
  | 'rocket'
  | 'boba_boost';

export type ChaosLevel = 'off' | 'normal' | 'chaos';
export type ThemeMode = 'day' | 'neon';
export type BgmVibe = 'arcade' | 'intense' | 'lofi' | 'custom';
export type RacePhase = 'idle' | 'countdown' | 'racing' | 'finished';

export interface ActiveDrama {
  type: DramaEventType;
  remaining: number;
  duration: number;
  speedMultiplier: number;
}

export interface Racer {
  id: string;
  name: string;
  critterId: string; // BuiltInCritterId or CustomCritter.id
  laneY: number; // 0..1 normalized vertical position on track
  progress: number; // 0..1000
  baseSpeed: number;
  currentSpeed: number;
  wobbleSeed: number;
  wobblePhase: number;
  surgeTimer: number;
  surgeMultiplier: number;
  activeDrama: ActiveDrama | null;
  dramaCooldown: number;
  finishTime: number | null;
  rank: number;
}

export interface CommentaryMessage {
  id: string;
  text: string;
  tone: 'boost' | 'hazard' | 'hype' | 'finish';
  createdAt: number;
}

export interface RaceConfig {
  durationSeconds: number;
  chaosLevel: ChaosLevel;
  theme: ThemeMode;
  bgmVibe: BgmVibe;
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  enabledCritterIds: string[];
}

export interface PresetList {
  id: string;
  name: string;
  participants: string[];
  updatedAt: number;
}

export interface WinnerRecord {
  round: number;
  name: string;
  critterId: string;
  timestamp: number;
}

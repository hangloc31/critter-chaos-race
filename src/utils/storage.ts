import {
  BUILT_IN_CRITTERS,
  type CustomCritter,
  type PresetList,
  type RaceConfig,
  type WinnerRecord,
} from '../types/race';
import { DEFAULT_PARTICIPANTS } from './participants';

const KEYS = {
  CONFIG: 'ccr_config_v1',
  PARTICIPANTS: 'ccr_participants_v1',
  PRESETS: 'ccr_presets_v1',
  CUSTOM_CRITTERS: 'ccr_custom_critters_v1',
  WINNERS: 'ccr_winners_v1',
} as const;

export const DEFAULT_CONFIG: RaceConfig = {
  durationSeconds: 25,
  chaosLevel: 'normal',
  theme: 'day',
  bgmVibe: 'arcade',
  bgmVolume: 0.45,
  sfxVolume: 0.7,
  muted: false,
  enabledCritterIds: BUILT_IN_CRITTERS.map((c) => c.id),
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadConfig(): RaceConfig {
  const loaded = safeRead<Partial<RaceConfig>>(KEYS.CONFIG, {});
  const merged: RaceConfig = { ...DEFAULT_CONFIG, ...loaded };
  if (!Array.isArray(merged.enabledCritterIds) || merged.enabledCritterIds.length === 0) {
    merged.enabledCritterIds = BUILT_IN_CRITTERS.map((c) => c.id);
  }
  return merged;
}

export function saveConfig(config: RaceConfig): void {
  safeWrite(KEYS.CONFIG, config);
}

export function loadParticipants(): string[] {
  const list = safeRead<string[]>(KEYS.PARTICIPANTS, DEFAULT_PARTICIPANTS);
  return Array.isArray(list) && list.length >= 2 ? list : DEFAULT_PARTICIPANTS;
}

export function saveParticipants(participants: string[]): void {
  safeWrite(KEYS.PARTICIPANTS, participants);
}

export function loadPresets(): PresetList[] {
  return safeRead<PresetList[]>(KEYS.PRESETS, []);
}

export function savePresets(presets: PresetList[]): void {
  safeWrite(KEYS.PRESETS, presets);
}

export function loadCustomCritters(): CustomCritter[] {
  return safeRead<CustomCritter[]>(KEYS.CUSTOM_CRITTERS, []);
}

export function saveCustomCritters(critters: CustomCritter[]): void {
  safeWrite(KEYS.CUSTOM_CRITTERS, critters);
}

export function loadWinners(): WinnerRecord[] {
  return safeRead<WinnerRecord[]>(KEYS.WINNERS, []);
}

export function saveWinners(winners: WinnerRecord[]): void {
  safeWrite(KEYS.WINNERS, winners);
}

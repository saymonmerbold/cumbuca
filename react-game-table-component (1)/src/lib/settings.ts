import type { Difficulty } from "./vinte";

export type Settings = {
  difficulty: Difficulty;
  highContrast: boolean;
  largeText: boolean;
  reduceMotion: boolean;
  suitLetters: boolean;
  sound: boolean;
};

const KEY = "vexo_settings_v1";

export const DEFAULT_SETTINGS: Settings = {
  difficulty: "medio",
  highContrast: false,
  largeText: false,
  reduceMotion: false,
  suitLetters: false,
  sound: true,
};

let cache: Settings | null = null;

export function loadSettings(): Settings {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      cache = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
      return cache;
    }
  } catch {
    /* usa padrão */
  }
  cache = { ...DEFAULT_SETTINGS };
  return cache;
}

export function saveSettings(s: Settings) {
  cache = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* sem armazenamento */
  }
}

/** Leitura síncrona para módulos fora do React (sons, cartas). */
export function getSettings(): Settings {
  return loadSettings();
}

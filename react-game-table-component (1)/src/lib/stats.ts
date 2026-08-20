/** Estatísticas por perfil: XP, nível, contadores e histórico de partidas. */

export type Mode = "solo" | "local" | "online";

export const MODE_LABEL: Record<Mode, string> = {
  solo: "Solo",
  local: "Local",
  online: "Online",
};

export type MatchRecord = {
  date: number;
  mode: Mode;
  players: number;
  won: boolean;
  score: number;
  winner: string;
};

export type Equipped = {
  avatar?: string;
  frame?: string;
  back?: string;
};

export type PlayerStats = {
  xp: number;
  fichas: number;
  games: number;
  wins: number;
  streak: number;
  bestStreak: number;
  perfect: number;
  nullified: number;
  specials: number;
  bombs: number;
  unlocked: string[];
  owned: string[];
  equipped: Equipped;
  history: MatchRecord[];
};

export const EMPTY_STATS: PlayerStats = {
  xp: 0,
  fichas: 30,
  games: 0,
  wins: 0,
  streak: 0,
  bestStreak: 0,
  perfect: 0,
  nullified: 0,
  specials: 0,
  bombs: 0,
  unlocked: [],
  owned: [],
  equipped: {},
  history: [],
};

const KEY = "vexo_stats_v1";

export function statsKey(profile: { name: string; avatar: string }): string {
  return `${profile.name}#${profile.avatar}`;
}

function loadMap(): Record<string, PlayerStats> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, PlayerStats>;
  } catch {
    return {};
  }
}

function saveMap(m: Record<string, PlayerStats>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* sem armazenamento */
  }
}

export function getStats(key: string): PlayerStats {
  const found = loadMap()[key];
  return found ? { ...EMPTY_STATS, ...found } : { ...EMPTY_STATS };
}

export function updateStats(key: string, mutate: (s: PlayerStats) => void): PlayerStats {
  const m = loadMap();
  const s: PlayerStats = { ...EMPTY_STATS, ...(m[key] ?? {}) };
  mutate(s);
  m[key] = s;
  saveMap(m);
  return s;
}

export const LEVEL_NAMES = [
  "Novato",
  "Aprendiz",
  "Jogador",
  "Estrategista",
  "Tático",
  "Mestre",
  "Grão-Mestre",
  "Lenda do VEXO",
];

export type LevelInfo = {
  level: number;
  name: string;
  xp: number;
  into: number;
  need: number;
};

export function levelInfo(xp: number): LevelInfo {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 40)) + 1;
  const cur = 40 * (level - 1) * (level - 1);
  const next = 40 * level * level;
  const name = LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)] as string;
  return { level, name, xp, into: xp - cur, need: next - cur };
}

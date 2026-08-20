/** Conquistas do VEXO — desbloqueadas pelas estatísticas do perfil. */

import { levelInfo, type PlayerStats } from "./stats";

export type AchievementDef = {
  id: string;
  icon: string;
  name: string;
  desc: string;
  test: (s: PlayerStats) => boolean;
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first_match",
    icon: "🎴",
    name: "Primeira Mão",
    desc: "Termine sua primeira partida.",
    test: (s) => s.games >= 1,
  },
  {
    id: "first_win",
    icon: "🏆",
    name: "Campeão da Mesa",
    desc: "Vença uma partida pela primeira vez.",
    test: (s) => s.wins >= 1,
  },
  {
    id: "perfect",
    icon: "🎯",
    name: "Na Mosca",
    desc: "Vença fechando em exatos 20 pontos.",
    test: (s) => s.perfect >= 1,
  },
  {
    id: "nullify10",
    icon: "⚔",
    name: "Carrasco",
    desc: "Anule 10 cartas (de adversários ou da própria mesa).",
    test: (s) => s.nullified >= 10,
  },
  {
    id: "bomb5",
    icon: "💣",
    name: "Demolidor",
    desc: "Plante 5 bombas na mesa dos outros.",
    test: (s) => s.bombs >= 5,
  },
  {
    id: "special20",
    icon: "✨",
    name: "Faz-Tudo",
    desc: "Jogue 20 cartas especiais.",
    test: (s) => s.specials >= 20,
  },
  {
    id: "streak3",
    icon: "🔥",
    name: "Em Chamas",
    desc: "Vença 3 partidas seguidas.",
    test: (s) => s.bestStreak >= 3,
  },
  {
    id: "games10",
    icon: "♟",
    name: "Veterano",
    desc: "Complete 10 partidas.",
    test: (s) => s.games >= 10,
  },
  {
    id: "games25",
    icon: "🎖",
    name: "Mestre da Mesa",
    desc: "Complete 25 partidas.",
    test: (s) => s.games >= 25,
  },
  {
    id: "wins10",
    icon: "👑",
    name: "Lenda do VEXO",
    desc: "Acumule 10 vitórias.",
    test: (s) => s.wins >= 10,
  },
  {
    id: "level5",
    icon: "⭐",
    name: "Ascensão",
    desc: "Alcance o nível 5.",
    test: (s) => levelInfo(s.xp).level >= 5,
  },
];

/** Devolve os ids ainda não desbloqueados que já foram conquistados. */
export function checkUnlocked(s: PlayerStats): string[] {
  return ACHIEVEMENTS.filter((a) => !s.unlocked.includes(a.id) && a.test(s)).map((a) => a.id);
}

export function byId(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

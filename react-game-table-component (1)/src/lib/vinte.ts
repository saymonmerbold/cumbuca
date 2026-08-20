/** Dados puros do VEXO: constantes, cartas e baralho. Sem lógica de turno. */

export const TARGET_SCORE = 20;
export const HAND_SIZE = 5;

export type Difficulty = "facil" | "medio" | "dificil";

/** Cartas turbo — só entram no baralho da Partida Personalizada. */
export type TurboId = "plus10" | "minus10" | "plus20" | "minus20" | "jackpot99" | "wildzero";

export const TURBO: Record<TurboId, { name: string; icon: string; desc: string; value: number; kind: "pos" | "neg" }> = {
  plus10: { name: "Turbo +10", icon: "🔟", desc: "Vale +10 pontos.", value: 10, kind: "pos" },
  minus10: { name: "Turbo −10", icon: "🔻", desc: "Vale −10 pontos.", value: -10, kind: "neg" },
  plus20: { name: "Mega +20", icon: "⭐", desc: "Vale +20 pontos — fecha a partida sozinha!", value: 20, kind: "pos" },
  minus20: { name: "Mega −20", icon: "💀", desc: "Vale −20 pontos — devastador.", value: -20, kind: "neg" },
  jackpot99: { name: "Jackpot +99", icon: "💎", desc: "Vale +99: estoura na hora, use com cuidado!", value: 99, kind: "pos" },
  wildzero: { name: "Zero Selvagem", icon: "🃏", desc: "Vale 0 mas ocupa espaço. Piada visual.", value: 0, kind: "pos" },
};

/** Eventos que a Partida Personalizada pode disparar aleatoriamente. */
export type EventId =
  | "inversao"
  | "ventania"
  | "sortegrande"
  | "escassez"
  | "maolimpa"
  | "gemeo";

export const EVENTS: Record<EventId, { name: string; icon: string; desc: string }> = {
  inversao: {
    name: "Inversão Cósmica",
    icon: "🔄",
    desc: "Todas as pontuações das mesas viram o inverso: 12 pts vira 8 (20 − 12).",
  },
  ventania: {
    name: "Ventania",
    icon: "🌪",
    desc: "Cada jogador descarta 2 cartas da mão e compra 2 novas.",
  },
  sortegrande: {
    name: "Sorte Grande",
    icon: "🍀",
    desc: "Todos compram +1 carta imediatamente.",
  },
  escassez: {
    name: "Escassez",
    icon: "🏜",
    desc: "Todos descartam 1 carta da mão — o baralho está pobre.",
  },
  maolimpa: {
    name: "Mão Limpa",
    icon: "🧹",
    desc: "Todos descartam a mão inteira e compram 5 novas cartas.",
  },
  gemeo: {
    name: "Gêmeo Dourado",
    icon: "👯",
    desc: "Cartas em pares na sua mesa (mesmo valor) valem +1 extra cada.",
  },
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  facil: "Fácil",
  medio: "Médio",
  dificil: "Difícil",
};

export type SpecialId =
  | "compra2"
  | "escudo"
  | "santuario"
  | "roubo"
  | "prisao"
  | "bomba"
  | "ocultacao"
  | "troca";

export type SpecialDef = {
  id: SpecialId;
  name: string;
  short: string;
  icon: string;
  desc: string;
  copies: number;
};

export const SPECIALS: Record<SpecialId, SpecialDef> = {
  compra2: {
    id: "compra2",
    name: "Ritmo Duplo",
    short: "Combo",
    icon: "⚡",
    desc: "Jogue +1 carta neste turno.",
    copies: 4,
  },
  escudo: {
    id: "escudo",
    name: "Escudo",
    short: "Escudo",
    icon: "🛡",
    desc: "Protege 1 carta sua. Absorve 1 ataque, roubo, prisão ou bomba e depois é descartado.",
    copies: 3,
  },
  santuario: {
    id: "santuario",
    name: "Santuário",
    short: "Santuário",
    icon: "⛩",
    desc: "Proteção máxima e permanente: a carta nunca mais pode ser alvo.",
    copies: 2,
  },
  roubo: {
    id: "roubo",
    name: "Roubo",
    short: "Roubo",
    icon: "🪝",
    desc: "Pegue 1 carta positiva de um adversário (sem Santuário) e coloque na sua mesa.",
    copies: 3,
  },
  prisao: {
    id: "prisao",
    name: "Prisão",
    short: "Prisão",
    icon: "⛓",
    desc: "Prende 1 carta de um adversário: ela vale 0 pontos até escapar.",
    copies: 2,
  },
  bomba: {
    id: "bomba",
    name: "Bomba",
    short: "Bomba",
    icon: "💣",
    desc: "Planta em 1 carta de um adversário: explode no início do próximo turno dele.",
    copies: 2,
  },
  ocultacao: {
    id: "ocultacao",
    name: "Ocultação",
    short: "Ocultar",
    icon: "🙈",
    desc: "Coloque 1 carta da sua mão virada para baixo na mesa. Ninguém vê, ninguém ataca.",
    copies: 2,
  },
  troca: {
    id: "troca",
    name: "Troca Total",
    short: "Troca",
    icon: "🔄",
    desc: "Troque toda a sua mão com a de um adversário.",
    copies: 2,
  },
};

export type Card = {
  uid: string;
  kind: "pos" | "neg" | "special";
  value: number;
  special?: SpecialId;
};

export function cardLabel(c: Card): string {
  if (c.kind === "pos") return `+${c.value}`;
  if (c.kind === "neg") return `−${Math.abs(c.value)}`;
  return c.special ? SPECIALS[c.special].name : "Especial";
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}

export type DeckOptions = {
  /** Copias de cada carta turbo a incluir (default 0 = ausente). */
  turbo?: Partial<Record<TurboId, number>>;
  /** Sem embaralhar (útil para testes). */
  noShuffle?: boolean;
};

/** Baralho base: 40 positivas, 40 negativas e 20 especiais (100 cartas). Turbo é opcional. */
export function buildDeck(opts: DeckOptions = {}): Card[] {
  const deck: Card[] = [];
  for (let v = 1; v <= 5; v++) {
    for (let n = 0; n < 8; n++) deck.push({ uid: `pos-${v}-${n}`, kind: "pos", value: v });
    for (let n = 0; n < 8; n++) deck.push({ uid: `neg-${v}-${n}`, kind: "neg", value: -v });
  }
  (Object.keys(SPECIALS) as SpecialId[]).forEach((id) => {
    for (let n = 0; n < SPECIALS[id].copies; n++) {
      deck.push({ uid: `spe-${id}-${n}`, kind: "special", value: 0, special: id });
    }
  });
  const turbo = opts.turbo ?? {};
  (Object.keys(turbo) as TurboId[]).forEach((id) => {
    const qty = turbo[id] ?? 0;
    const def = TURBO[id];
    for (let n = 0; n < qty; n++) {
      deck.push({ uid: `turbo-${id}-${n}`, kind: def.kind, value: def.value });
    }
  });
  return opts.noShuffle ? deck : shuffle(deck);
}

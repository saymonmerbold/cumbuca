/**
 * Motor do VEXO — regras puras e imutáveis.
 * Fluxo: GameState + Move => novo GameState. Nada aqui conhece a interface.
 */

import {
  buildDeck,
  cardLabel,
  shuffle,
  EVENTS,
  HAND_SIZE,
  SPECIALS,
  TARGET_SCORE,
  type Card,
  type Difficulty,
  type EventId,
  type SpecialId,
  type TurboId,
} from "./vinte";

export { SPECIALS, TARGET_SCORE, cardLabel, EVENTS };
export type { Card, Difficulty, SpecialId, EventId, TurboId };

export type PlayOption = { key: string; label: string };

export type Move =
  | { kind: "play"; idx: number; option: PlayOption }
  | { kind: "hide"; idx: number };

export type TableSlot = {
  card: Card;
  bomb: number | null;
  sanctuary: boolean;
  shield: boolean;
  prison: boolean;
  prisonRounds: number;
  hidden: boolean;
};

export type PlayerState = {
  id: number;
  name: string;
  hand: Card[];
  table: TableSlot[];
};

/**
 * Regras opcionais da Partida Personalizada.
 * Todas têm padrão "clássico" (não interferem).
 */
export type CustomRules = {
  /** 20 clássico ou qualquer outro alvo (ex.: 30, 50). */
  target?: number;
  /** Chance % de disparar um evento no início de cada turno. */
  eventChance?: number;
  /** Quais eventos podem sortear (default = todos). */
  eventsPool?: EventId[];
  /** Cópias extras de cartas turbo (+10, +99, etc.) no baralho. */
  turbo?: Partial<Record<TurboId, number>>;
  /** Tamanho da mão (default 5). */
  handSize?: number;
  /** Ativa o modo daltônico já na partida (via settings global). */
  daltonismoDica?: boolean;
};

export type Team = {
  id: number;
  name: string;
  color: string;
  members: number[];
};

export type GameState = {
  players: PlayerState[];
  turn: number;
  phase: "playing" | "finished";
  hidingFor: number | null;
  deck: Card[];
  discard: Card[];
  bots: Record<number, boolean>;
  avatars: Record<number, string>;
  extraPlays: number;
  flash: string | null;
  log: string[];
  winner: number | null;
  finalStarter: number | null;
  difficulty: Difficulty;
  target: number;
  handSize: number;
  teams: Team[] | null;
  winnerTeam: number | null;
  rules: CustomRules;
  eventLog: { id: EventId; turn: number }[];
};

function newSlot(card: Card): TableSlot {
  return {
    card,
    bomb: null,
    sanctuary: false,
    shield: false,
    prison: false,
    prisonRounds: 0,
    hidden: false,
  };
}

export function scoreOf(p: PlayerState): number {
  return p.table.reduce((sum, sl) => sum + (sl.prison ? 0 : sl.card.value), 0);
}

/** Pontuação com bônus de eventos ativos (ex.: Gêmeo Dourado). */
export function scoreWithEvents(p: PlayerState, s: GameState): number {
  let base = scoreOf(p);
  if (s.eventLog.some((e) => e.id === "gemeo")) {
    const seen = new Map<number, number>();
    for (const sl of p.table) {
      if (sl.prison || sl.hidden || sl.card.kind === "special") continue;
      seen.set(sl.card.value, (seen.get(sl.card.value) ?? 0) + 1);
    }
    seen.forEach((n) => {
      if (n >= 2) base += n;
    });
  }
  return base;
}

export function teamOf(state: GameState, pid: number): Team | null {
  return state.teams?.find((t) => t.members.includes(pid)) ?? null;
}

export function teamScore(state: GameState, teamId: number): number {
  const t = state.teams?.find((x) => x.id === teamId);
  if (!t) return 0;
  return t.members.reduce((s, pid) => {
    const p = state.players[pid];
    return p ? s + scoreWithEvents(p, state) : s;
  }, 0);
}

const TEAM_COLORS = ["oklch(0.68 0.16 25)", "oklch(0.65 0.14 215)", "oklch(0.7 0.16 150)", "oklch(0.72 0.14 305)"];
const TEAM_NAMES = ["Time Rubi", "Time Cobalto", "Time Esmeralda", "Time Ametista"];

/** Distribui jogadores em N times de forma alternada, para intercalar humano/bot. */
export function buildTeams(count: number, playerCount: number): Team[] {
  const teams: Team[] = Array.from({ length: count }, (_, i) => ({
    id: i,
    name: TEAM_NAMES[i] ?? `Time ${i + 1}`,
    color: TEAM_COLORS[i] ?? "oklch(0.7 0.1 155)",
    members: [],
  }));
  for (let p = 0; p < playerCount; p++) {
    const t = teams[p % count];
    if (t) t.members.push(p);
  }
  return teams;
}

export function createGame(
  seats: { name: string; bot: boolean; avatar: string }[],
  difficulty: Difficulty,
  extra?: { teams?: Team[]; rules?: CustomRules },
): GameState {
  const rules = extra?.rules ?? {};
  const target = rules.target ?? TARGET_SCORE;
  const handSize = rules.handSize ?? HAND_SIZE;
  const deck = buildDeck({ turbo: rules.turbo });
  const players: PlayerState[] = seats.map((s, i) => ({
    id: i,
    name: s.name,
    hand: deck.splice(0, handSize),
    table: [],
  }));
  const bots: Record<number, boolean> = {};
  const avatars: Record<number, string> = {};
  seats.forEach((s, i) => {
    bots[i] = s.bot;
    avatars[i] = s.avatar;
  });
  const teams = extra?.teams ?? null;
  return {
    players,
    turn: 0,
    phase: "playing",
    hidingFor: null,
    deck,
    discard: [],
    bots,
    avatars,
    extraPlays: 0,
    flash: teams ? `🎴 ${teams.length} times na mesa!` : "🎴 Boa partida!",
    log: [
      teams
        ? `🎴 Partida em times iniciada · alvo ${target} · ${teams.length} × ${teams[0]?.members.length ?? 1}.`
        : `🎴 Partida iniciada com ${players.length} jogadores · alvo ${target}.`,
    ],
    winner: null,
    finalStarter: null,
    difficulty,
    target,
    handSize,
    teams,
    winnerTeam: null,
    rules,
    eventLog: [],
  };
}

/** Opções legais para uma carta da mão. Sempre devolve ao menos 1 opção. */
export function playOptions(card: Card, me: PlayerState, others: PlayerState[]): PlayOption[] {
  const my = scoreOf(me);

  if (card.kind === "pos") {
    const over = my + card.value > TARGET_SCORE;
    return [
      {
        key: "self",
        label: over
          ? `Colocar na sua mesa (${cardLabel(card)}) — vai passar de ${TARGET_SCORE}!`
          : `Colocar na sua mesa (${cardLabel(card)})`,
      },
    ];
  }

  if (card.kind === "neg") {
    const opts: PlayOption[] = [];
    for (const o of others) {
      o.table.forEach((sl, ti) => {
        if (
          sl.card.kind === "pos" &&
          sl.card.value === -card.value &&
          !sl.hidden &&
          !sl.sanctuary
        ) {
          opts.push({
            key: `atk:${o.id}:${ti}`,
            label: sl.shield
              ? `⚔ Anular ${cardLabel(sl.card)} de ${o.name} (quebra o Escudo)`
              : `⚔ Anular ${cardLabel(sl.card)} de ${o.name}`,
          });
        }
      });
    }
    const canSelfCancel = (sl: PlayerState["table"][number]) =>
      !sl.hidden && !sl.sanctuary && !sl.shield && !sl.prison && sl.card.kind !== "special";
    const oppTwin = me.table.some((sl) => canSelfCancel(sl) && sl.card.value === -card.value);
    const negTwin = me.table.some(
      (sl) => canSelfCancel(sl) && sl.card.kind === "neg" && sl.card.value === card.value,
    );
    opts.push({
      key: "self",
      label:
        oppTwin || negTwin
          ? `✂ Colocar na sua mesa e anular ${oppTwin ? `+${Math.abs(card.value)}` : cardLabel(card)}`
          : `Colocar na sua mesa (${cardLabel(card)}) — reduz seus pontos`,
    });
    return opts;
  }

  const id = card.special as SpecialId;
  const opts: PlayOption[] = [];
  const done = () => (opts.length === 0 ? [{ key: "discard", label: "Descartar (sem alvo válido)" }] : opts);

  switch (id) {
    case "compra2":
      return [{ key: "combo", label: "⚡ Jogar +1 carta neste turno" }];
    case "escudo":
      me.table.forEach((sl, i) => {
        if (!sl.shield && !sl.sanctuary && !sl.hidden)
          opts.push({ key: `own:${i}`, label: `🛡 Proteger ${cardLabel(sl.card)} na sua mesa` });
      });
      return done();
    case "santuario":
      me.table.forEach((sl, i) => {
        if (!sl.sanctuary && !sl.hidden)
          opts.push({ key: `own:${i}`, label: `⛩ Santificar ${cardLabel(sl.card)} na sua mesa` });
      });
      return done();
    case "roubo":
      for (const o of others) {
        o.table.forEach((sl, ti) => {
          if (sl.card.kind === "pos" && !sl.hidden && !sl.sanctuary) {
            opts.push({
              key: `steal:${o.id}:${ti}`,
              label: sl.shield
                ? `🪝 Roubar ${cardLabel(sl.card)} de ${o.name} (quebra o Escudo)`
                : `🪝 Roubar ${cardLabel(sl.card)} de ${o.name}`,
            });
          }
        });
      }
      return done();
    case "prisao":
      for (const o of others) {
        o.table.forEach((sl, ti) => {
          if (sl.card.kind === "pos" && !sl.hidden && !sl.sanctuary && !sl.prison) {
            opts.push({
              key: `prison:${o.id}:${ti}`,
              label: sl.shield
                ? `⛓ Prender ${cardLabel(sl.card)} de ${o.name} (quebra o Escudo)`
                : `⛓ Prender ${cardLabel(sl.card)} de ${o.name} (vale 0)`,
            });
          }
        });
      }
      return done();
    case "bomba":
      for (const o of others) {
        o.table.forEach((sl, ti) => {
          if (sl.card.kind === "pos" && !sl.hidden && !sl.sanctuary && sl.bomb === null) {
            opts.push({
              key: `bomb:${o.id}:${ti}`,
              label: sl.shield
                ? `💣 Plantar bomba em ${cardLabel(sl.card)} de ${o.name} (quebra o Escudo)`
                : `💣 Plantar bomba em ${cardLabel(sl.card)} de ${o.name}`,
            });
          }
        });
      }
      return done();
    case "ocultacao":
      return [{ key: "hide", label: "🙈 Escolher carta da mão para ocultar" }];
    case "troca":
      for (const o of others) opts.push({ key: `swap:${o.id}`, label: `🔄 Trocar de mão com ${o.name}` });
      return done();
    default:
      return done();
  }
}

function drawUpToFull(s: GameState, pid: number) {
  const p = s.players[pid] as PlayerState;
  while (p.hand.length < s.handSize) {
    if (!drawOne(s, pid)) break;
  }
}

function drawOne(s: GameState, pid: number): boolean {
  const p = s.players[pid] as PlayerState;
  if (s.deck.length === 0) {
    if (s.discard.length === 0) return false;
    s.deck = shuffle(s.discard);
    s.discard = [];
    s.log.push("🔁 O descarte foi embaralhado e virou um novo baralho.");
  }
  const c = s.deck.pop();
  if (!c) return false;
  p.hand.push(c);
  return true;
}

/** Dispara um evento aleatório, respeitando as regras da partida. */
function maybeTriggerEvent(s: GameState) {
  const chance = s.rules.eventChance ?? 0;
  if (chance <= 0) return;
  if (Math.random() * 100 >= chance) return;
  const pool = (s.rules.eventsPool && s.rules.eventsPool.length > 0
    ? s.rules.eventsPool
    : (Object.keys(EVENTS) as EventId[]));
  const id = pool[Math.floor(Math.random() * pool.length)] as EventId;
  applyEvent(s, id);
}

function applyEvent(s: GameState, id: EventId) {
  const def = EVENTS[id];
  s.eventLog.push({ id, turn: s.turn });
  s.flash = `${def.icon} ${def.name}!`;
  s.log.push(`${def.icon} EVENTO — ${def.name}: ${def.desc}`);
  switch (id) {
    case "inversao": {
      // pontuação invertida em relação ao alvo. Reordenamos as cartas
      // trocando positivas por negativas equivalentes na mesa de cada jogador.
      for (const p of s.players) {
        p.table = p.table.map((sl) => {
          if (sl.card.kind === "special" || sl.hidden || sl.sanctuary || sl.shield || sl.prison) {
            return sl;
          }
          const flipped: Card = { ...sl.card, value: -sl.card.value, kind: sl.card.value > 0 ? "neg" : "pos" };
          return { ...sl, card: flipped };
        });
      }
      break;
    }
    case "ventania": {
      for (const p of s.players) {
        const removed = p.hand.splice(0, Math.min(2, p.hand.length));
        s.discard.push(...removed);
        drawOne(s, p.id);
        drawOne(s, p.id);
      }
      break;
    }
    case "sortegrande": {
      for (const p of s.players) drawOne(s, p.id);
      break;
    }
    case "escassez": {
      for (const p of s.players) {
        if (p.hand.length > 0) {
          const c = p.hand.pop();
          if (c) s.discard.push(c);
        }
      }
      break;
    }
    case "maolimpa": {
      for (const p of s.players) {
        s.discard.push(...p.hand);
        p.hand = [];
        for (let i = 0; i < s.handSize; i++) drawOne(s, p.id);
      }
      break;
    }
    case "gemeo": {
      /* passivo: entra no eventLog e altera scoreWithEvents */
      break;
    }
  }
}

function turnStart(s: GameState) {
  maybeTriggerEvent(s);
  const p = s.players[s.turn] as PlayerState;
  for (let i = p.table.length - 1; i >= 0; i--) {
    const sl = p.table[i] as TableSlot;
    if (sl.bomb !== null) {
      sl.bomb -= 1;
      if (sl.bomb <= 0) {
        s.discard.push(sl.card);
        p.table.splice(i, 1);
        s.flash = `💥 Bomba explodiu ${cardLabel(sl.card)} de ${p.name}!`;
        s.log.push(`💥 A bomba explodiu e destruiu ${cardLabel(sl.card)} de ${p.name}.`);
        continue;
      }
    }
    if (sl.prison) {
      sl.prisonRounds -= 1;
      if (sl.prisonRounds <= 0) {
        sl.prison = false;
        s.log.push(`⛓ ${cardLabel(sl.card)} de ${p.name} escapou da prisão.`);
      }
    }
  }
}

function endGame(s: GameState) {
  s.phase = "finished";
  s.hidingFor = null;
  s.extraPlays = 0;

  if (s.teams && s.teams.length > 0) {
    // vitória em times: soma dos membros mais perto do alvo sem estourar.
    const ranked = s.teams.map((t) => ({ id: t.id, sc: teamScore(s, t.id) }));
    const under = ranked.filter((r) => r.sc <= s.target);
    const pool = under.length > 0 ? under : ranked;
    let best = -Infinity;
    let winnerT = 0;
    for (const r of pool) {
      if (r.sc > best) {
        best = r.sc;
        winnerT = r.id;
      }
    }
    s.winnerTeam = winnerT;
    // um vencedor individual (o líder do time) mantém a UI de vitória:
    const team = s.teams.find((t) => t.id === winnerT);
    if (team && team.members.length > 0) s.winner = team.members[0] ?? null;
    s.flash = `🏆 ${team?.name ?? "Time"} venceu!`;
    s.log.push(`🏁 Fim de jogo! ${team?.name ?? "Time"} venceu com ${best} pontos.`);
    return;
  }

  const ranked = s.players.map((p, i) => ({ i, sc: scoreWithEvents(p, s) }));
  const under = ranked.filter((r) => r.sc <= s.target);
  const pool = under.length > 0 ? under : ranked;
  let best = -Infinity;
  let winner = 0;
  for (const r of pool) {
    if (r.sc > best) {
      best = r.sc;
      winner = r.i;
    }
  }
  s.winner = winner;
  const wp = s.players[winner] as PlayerState;
  s.flash = `🏆 ${wp.name} venceu!`;
  s.log.push(`🏁 Fim de jogo! ${wp.name} venceu com ${best} pontos.`);
}

function finishTurn(s: GameState, pid: number) {
  const p = s.players[pid] as PlayerState;
  const sc = scoreWithEvents(p, s);
  const closed = s.teams
    ? teamScore(s, teamOf(s, pid)?.id ?? -1) === s.target
    : sc === s.target;
  if (closed && s.finalStarter === null) {
    s.finalStarter = pid;
    s.flash = `🎯 ${p.name} fechou ${s.target}! Último turno dos demais`;
    s.log.push(`🎯 ${p.name} chegou a exatamente ${s.target}! Cada adversário ainda tem um último turno.`);
  }
  if (s.extraPlays > 0) {
    s.extraPlays -= 1;
    s.log.push(`⚡ ${p.name} emendou uma jogada extra.`);
    return;
  }
  const n = s.players.length;
  const next = (pid + 1) % n;
  if (s.finalStarter !== null && next === s.finalStarter) {
    endGame(s);
    return;
  }
  s.turn = next;
  turnStart(s);
}

function breakShield(s: GameState, ownerName: string): boolean {
  s.flash = `🛡 Escudo de ${ownerName} absorveu o golpe!`;
  s.log.push(`🛡 O Escudo de ${ownerName} absorveu o ataque e foi descartado.`);
  return true;
}

/**
 * Coloca uma carta na própria mesa. Regras de anulação instantânea:
 *  · +N sobre −N (sinais opostos e mesmo módulo) — as duas somem.
 *  · −N sobre −N (duas negativas de mesmo valor) — as duas somem.
 * Anulação nunca atinge cartas protegidas, presas ou ocultas.
 */
function placeOnOwnTable(s: GameState, pid: number, card: Card) {
  const p = s.players[pid] as PlayerState;
  const canTarget = (sl: TableSlot) =>
    !sl.hidden && !sl.sanctuary && !sl.shield && !sl.prison && sl.card.kind !== "special";

  const oppositeIdx =
    card.kind !== "special"
      ? p.table.findIndex((sl) => canTarget(sl) && sl.card.value === -card.value)
      : -1;
  const negTwinIdx =
    oppositeIdx < 0 && card.kind === "neg"
      ? p.table.findIndex((sl) => canTarget(sl) && sl.card.kind === "neg" && sl.card.value === card.value)
      : -1;
  const matchIdx = oppositeIdx >= 0 ? oppositeIdx : negTwinIdx;

  if (matchIdx >= 0) {
    const gone = p.table.splice(matchIdx, 1)[0] as TableSlot;
    s.discard.push(gone.card, card);
    s.flash = `✂ Anulação! ${cardLabel(card)} cancelou ${cardLabel(gone.card)}`;
    s.log.push(
      `✂ ${p.name} anulou ${cardLabel(gone.card)} da própria mesa com ${cardLabel(card)} (${scoreOf(p)} pts).`,
    );
    return;
  }

  p.table.push(newSlot(card));
  if (card.kind === "pos") {
    s.flash = `${cardLabel(card)} na mesa de ${p.name}`;
    s.log.push(`${p.name} jogou ${cardLabel(card)} na própria mesa (${scoreOf(p)} pts).`);
  } else {
    s.flash = `${cardLabel(card)} na própria mesa`;
    s.log.push(`${p.name} usou ${cardLabel(card)} para ajustar a pontuação (${scoreOf(p)} pts).`);
  }
}

function resolvePlay(s: GameState, pid: number, idx: number, key: string) {
  const p = s.players[pid] as PlayerState;
  const card = p.hand.splice(idx, 1)[0];
  if (!card) return;

  if (card.kind === "pos") {
    placeOnOwnTable(s, pid, card);
  } else if (card.kind === "neg") {
    if (key === "self") {
      placeOnOwnTable(s, pid, card);
    } else {
      const parts = key.split(":");
      const o = s.players[Number(parts[1])] as PlayerState;
      const ti = Number(parts[2]);
      const sl = o.table[ti];
      if (sl) {
        if (sl.shield) {
          sl.shield = false;
          breakShield(s, o.name);
          s.log.push(`${p.name} atacou ${cardLabel(sl.card)} de ${o.name} com ${cardLabel(card)}.`);
        } else {
          o.table.splice(ti, 1);
          s.flash = `${cardLabel(card)} anulou ${cardLabel(sl.card)} de ${o.name}`;
          s.log.push(`${p.name} anulou ${cardLabel(sl.card)} de ${o.name} com ${cardLabel(card)}.`);
        }
      }
    }
  } else {
    const id = card.special as SpecialId;
    const def = SPECIALS[id];
    const parts = key.split(":");
    switch (id) {
      case "compra2": {
        s.extraPlays += 1;
        s.flash = "⚡ Jogada extra!";
        s.log.push(`⚡ ${p.name} usou ${def.name}: vai jogar +1 carta neste turno.`);
        break;
      }
      case "escudo":
      case "santuario": {
        const sl = p.table[Number(parts[1])];
        if (sl) {
          if (id === "escudo") sl.shield = true;
          else sl.sanctuary = true;
          s.flash = `${def.icon} ${cardLabel(sl.card)} de ${p.name} protegida!`;
          s.log.push(`${def.icon} ${p.name} usou ${def.name} em ${cardLabel(sl.card)}.`);
        }
        break;
      }
      case "roubo": {
        const o = s.players[Number(parts[1])] as PlayerState;
        const sl = o.table[Number(parts[2])];
        if (sl) {
          if (sl.shield) {
            sl.shield = false;
            breakShield(s, o.name);
          } else {
            o.table.splice(Number(parts[2]), 1);
            placeOnOwnTable(s, pid, sl.card);
            s.flash = `🪝 ${p.name} roubou ${cardLabel(sl.card)} de ${o.name}!`;
            s.log.push(`🪝 ${p.name} roubou ${cardLabel(sl.card)} de ${o.name}.`);
          }
        }
        break;
      }
      case "prisao": {
        const o = s.players[Number(parts[1])] as PlayerState;
        const sl = o.table[Number(parts[2])];
        if (sl) {
          if (sl.shield) {
            sl.shield = false;
            breakShield(s, o.name);
          } else {
            sl.prison = true;
            sl.prisonRounds = 2;
            s.flash = `⛓ ${cardLabel(sl.card)} de ${o.name} foi presa!`;
            s.log.push(`⛓ ${p.name} prendeu ${cardLabel(sl.card)} de ${o.name}: vale 0 até escapar.`);
          }
        }
        break;
      }
      case "bomba": {
        const o = s.players[Number(parts[1])] as PlayerState;
        const sl = o.table[Number(parts[2])];
        if (sl) {
          if (sl.shield) {
            sl.shield = false;
            breakShield(s, o.name);
          } else {
            sl.bomb = 1;
            s.flash = `💣 Bomba plantada em ${cardLabel(sl.card)} de ${o.name}!`;
            s.log.push(`💣 ${p.name} plantou uma bomba em ${cardLabel(sl.card)} de ${o.name}.`);
          }
        }
        break;
      }
      case "troca": {
        const o = s.players[Number(parts[1])] as PlayerState;
        const tmp = p.hand;
        p.hand = o.hand;
        o.hand = tmp;
        s.flash = `🔄 ${p.name} trocou de mão com ${o.name}!`;
        s.log.push(`🔄 ${p.name} usou Troca Total com ${o.name}.`);
        break;
      }
      case "ocultacao": {
        s.discard.push(card);
        s.hidingFor = pid;
        s.flash = "🙈 Escolha a carta para ocultar";
        s.log.push(`🙈 ${p.name} usou Ocultação — vai virar uma carta da mão para baixo.`);
        return; // aguarda o movimento "hide"
      }
      default: {
        s.log.push(`${p.name} descartou ${def.name} (sem alvo válido).`);
        break;
      }
    }
  }

  s.discard.push(card);
  drawUpToFull(s, pid);
  finishTurn(s, pid);
}

/** Aplica um movimento e devolve um novo estado (ou o mesmo, se inválido). */
export function applyMove(state: GameState, pid: number, move: Move): GameState {
  if (state.phase !== "playing" || state.turn !== pid) return state;
  if (state.hidingFor !== null && (move.kind !== "hide" || state.hidingFor !== pid)) return state;

  if (move.kind === "hide") {
    if (state.hidingFor !== pid) return state;
    const s = structuredClone(state);
    const p = s.players[pid] as PlayerState;
    const card = p.hand.splice(move.idx, 1)[0];
    if (!card) return state;
    const sl = newSlot(card);
    sl.hidden = true;
    p.table.push(sl);
    s.hidingFor = null;
    s.flash = "🙈 Carta ocultada na mesa!";
    s.log.push(`🙈 ${p.name} colocou uma carta virada para baixo na mesa.`);
    drawUpToFull(s, pid);
    finishTurn(s, pid);
    return s;
  }

  const s = structuredClone(state);
  resolvePlay(s, pid, move.idx, move.option.key);
  return s;
}

/* ---------------- bots ---------------- */

function evalCandidate(state: GameState, pid: number, idx: number, option: PlayOption): number {
  const next = applyMove(state, pid, { kind: "play", idx, option });
  if (next.phase === "finished") {
    return next.winner === pid ? 1_000_000 : -1_000_000;
  }
  const me = next.players[pid] as PlayerState;
  const my = scoreOf(me);
  let v = 0;
  if (my === TARGET_SCORE) v += 900;
  else if (my < TARGET_SCORE) v += my * 12;
  else v -= (my - TARGET_SCORE) * 35;

  for (const o of next.players) {
    if (o.id === pid) continue;
    const os = scoreOf(o);
    v -= Math.max(0, os) * 3;
    if (os === TARGET_SCORE) v -= 600;
  }
  v += me.table.filter((sl) => sl.shield).length * 6;
  v += me.table.filter((sl) => sl.sanctuary).length * 12;
  v -= me.table.filter((sl) => sl.bomb !== null || sl.prison).length * 20;
  return v;
}

/** Devolve o estado após a jogada do bot, ou null se não for bot / não puder jogar. */
export function botStep(state: GameState): GameState | null {
  if (state.phase !== "playing") return null;
  const pid = state.turn;
  if (!state.bots[pid]) return null;
  const p = state.players[pid] as PlayerState;

  if (state.hidingFor === pid) {
    let bestIdx = 0;
    let bestVal = -Infinity;
    p.hand.forEach((c, i) => {
      const v = c.kind === "special" ? -10 : c.value;
      if (v > bestVal) {
        bestVal = v;
        bestIdx = i;
      }
    });
    return applyMove(state, pid, { kind: "hide", idx: bestIdx });
  }

  const others = state.players.filter((x) => x.id !== pid);
  type Cand = { idx: number; option: PlayOption };
  const cands: Cand[] = [];
  p.hand.forEach((card, idx) => {
    for (const option of playOptions(card, p, others)) cands.push({ idx, option });
  });
  if (cands.length === 0) return null;

  const diff = state.difficulty;
  let chosen: Cand;
  if (diff === "facil") {
    chosen = cands[Math.floor(Math.random() * cands.length)] as Cand;
  } else {
    const noise = diff === "medio" ? 70 : 3;
    const scored = cands
      .map((c) => ({ c, v: evalCandidate(state, pid, c.idx, c.option) + Math.random() * noise }))
      .sort((a, b) => b.v - a.v);
    chosen = (scored[0] as { c: Cand }).c;
  }
  return applyMove(state, pid, { kind: "play", idx: chosen.idx, option: chosen.option });
}

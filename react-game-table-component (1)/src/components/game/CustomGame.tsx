import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GameTable } from "@/components/game/GameTable";
import {
  applyMove,
  botStep,
  buildTeams,
  createGame,
  scoreWithEvents,
  teamOf,
  teamScore,
  type CustomRules,
  type GameState,
  type Move,
  type Team,
} from "@/lib/engine";
import { EVENTS, TURBO, type EventId, type TurboId } from "@/lib/vinte";
import type { Difficulty } from "@/lib/vinte";
import type { Profile } from "@/components/game/LoginScreen";
import { useGameTracker } from "@/hooks/useGameTracker";
import { getStats, statsKey } from "@/lib/stats";
import { backMark } from "@/lib/shop";
import { ChatOverlay } from "@/components/game/ChatOverlay";
import { makeInitialSeats, SeatPicker, seatsToSetup, type Seat } from "@/components/game/SeatPicker";

const TURBO_IDS = Object.keys(TURBO) as TurboId[];
const EVENT_IDS = Object.keys(EVENTS) as EventId[];

type Setup = {
  target: number;
  handSize: number;
  eventChance: number;
  eventsPool: Set<EventId>;
  turbo: Record<TurboId, number>;
  teamMode: 0 | 2 | 3 | 4;
  totalSeats: number;
};

const DEFAULT_SETUP: Setup = {
  target: 20,
  handSize: 5,
  eventChance: 25,
  eventsPool: new Set(EVENT_IDS),
  turbo: { plus10: 2, minus10: 2, plus20: 1, minus20: 1, jackpot99: 1, wildzero: 2 },
  teamMode: 0,
  totalSeats: 4,
};

/**
 * Partida Personalizada: cada cadeira é humano ou bot, alvo customizável,
 * eventos aleatórios, cartas turbo e formato de times opcional.
 */
export function CustomGame({
  profile,
  difficulty,
  onOpenTutorial,
  onLeave,
}: {
  profile: Profile;
  difficulty: Difficulty;
  onOpenTutorial: () => void;
  onLeave: () => void;
}) {
  const [setup, setSetup] = useState<Setup>(DEFAULT_SETUP);
  const [seats, setSeats] = useState<Seat[]>(() =>
    makeInitialSeats(DEFAULT_SETUP.totalSeats, profile.name),
  );
  const [state, setState] = useState<GameState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useGameTracker(state, "local", 0, statsKey(profile));

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    if (!state || state.phase !== "playing") return;
    if (!state.bots[state.turn]) return;
    timer.current = setTimeout(() => {
      setState((prev) => (prev ? (botStep(prev) ?? prev) : prev));
    }, difficulty === "dificil" ? 550 : 800);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state, difficulty]);

  // se mudar o total de cadeiras via botões +/−, ajusta o array
  useEffect(() => {
    setSeats((prev) => {
      if (prev.length === setup.totalSeats) return prev;
      if (prev.length > setup.totalSeats) return prev.slice(0, setup.totalSeats);
      const extras = makeInitialSeats(setup.totalSeats, profile.name).slice(prev.length);
      return [...prev, ...extras];
    });
  }, [setup.totalSeats, profile.name]);

  const humanCount = seats.filter((s) => s.kind !== "bot").length;
  const botCount = seats.length - humanCount;
  const teamsPreview = useMemo(() => {
    if (setup.teamMode === 0) return null;
    const perTeam = setup.teamMode;
    if (seats.length % perTeam !== 0) return null;
    const teamCount = seats.length / perTeam;
    if (teamCount < 2) return null;
    return buildTeams(teamCount, seats.length);
  }, [setup.teamMode, seats.length]);
  const teamColorPerSeat = useMemo(() => {
    if (!teamsPreview) return undefined;
    const arr = new Array<string>(seats.length).fill("");
    for (const t of teamsPreview) t.members.forEach((pid) => (arr[pid] = t.color));
    return arr;
  }, [teamsPreview, seats.length]);

  function updateSetup(patch: Partial<Setup>) {
    setSetup((prev) => ({ ...prev, ...patch }));
  }

  function toggleEvent(id: EventId) {
    setSetup((prev) => {
      const next = new Set(prev.eventsPool);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { ...prev, eventsPool: next };
    });
  }

  function setTurbo(id: TurboId, qty: number) {
    setSetup((prev) => ({ ...prev, turbo: { ...prev.turbo, [id]: Math.max(0, Math.min(5, qty)) } }));
  }

  function start() {
    const built = seatsToSetup(seats, profile);
    let teams: Team[] | undefined;
    if (teamsPreview) teams = teamsPreview;
    const rules: CustomRules = {
      target: setup.target,
      handSize: setup.handSize,
      eventChance: setup.eventChance,
      eventsPool: Array.from(setup.eventsPool),
      turbo: setup.turbo,
    };
    setState(createGame(built, difficulty, { rules, ...(teams ? { teams } : {}) }));
  }

  function onMove(move: Move) {
    setState((prev) => (prev ? applyMove(prev, prev.turn, move) : prev));
  }

  if (!state) {
    return (
      <div className="flex flex-col gap-3">
        <header className="hud-panel p-3">
          <p className="font-display text-[10px] uppercase text-chip">✦ Modo laboratório</p>
          <h2 className="title-arcade text-xl">Partida Personalizada</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Escolha as regras, quem senta em cada cadeira e comece.
            Dica: o modo daltônico fica em <strong className="text-gold">Configurações → Acessibilidade</strong>.
          </p>
        </header>

        <SetupBlock title="Cadeiras da mesa" icon="👥">
          <NumberRow
            label="Total na mesa"
            value={setup.totalSeats}
            min={2}
            max={8}
            onChange={(v) => updateSetup({ totalSeats: v })}
          />
          <p className="text-[10.5px] text-muted-foreground">
            {humanCount} humano(s) · {botCount} bot(s). Toque em cada cadeira para trocar entre humano e bot.
          </p>
          <SeatPicker seats={seats} onChange={setSeats} teamColors={teamColorPerSeat} />
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() =>
                setSeats((prev) => prev.map((s, i) => (i === 0 ? s : { ...s, kind: "bot", name: `Bot ${i}` })))
              }
              className="btn-chunky hud-slot px-2 py-1 text-[10px] uppercase active:btn-chunky-press"
            >
              Só bots
            </button>
            <button
              onClick={() =>
                setSeats((prev) =>
                  prev.map((s, i) =>
                    i === 0 ? s : { ...s, kind: "human", name: `Jogador ${i + 1}` },
                  ),
                )
              }
              className="btn-chunky hud-slot px-2 py-1 text-[10px] uppercase active:btn-chunky-press"
            >
              Só humanos
            </button>
            <button
              onClick={() => setSeats(makeInitialSeats(setup.totalSeats, profile.name))}
              className="btn-chunky hud-slot px-2 py-1 text-[10px] uppercase active:btn-chunky-press"
            >
              Restaurar
            </button>
          </div>
        </SetupBlock>

        <SetupBlock title="Alvo e ritmo" icon="🎯">
          <NumberRow label="Fechar em" value={setup.target} min={5} max={99} step={5} onChange={(v) => updateSetup({ target: v })} />
          <NumberRow label="Cartas na mão" value={setup.handSize} min={3} max={9} onChange={(v) => updateSetup({ handSize: v })} />
        </SetupBlock>

        <SetupBlock title="Modo em times (opcional)" icon="🤝">
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 2, 3, 4].map((n) => (
              <button
                key={n}
                onClick={() => updateSetup({ teamMode: n as 0 | 2 | 3 | 4 })}
                aria-pressed={setup.teamMode === n}
                className={`btn-chunky flex flex-col items-center py-1.5 text-xs active:btn-chunky-press ${
                  setup.teamMode === n ? "bg-gold text-[oklch(0.2_0.05_70)]" : "hud-slot"
                }`}
              >
                <span className="font-display text-base">{n === 0 ? "OFF" : `${n}v${n}`}</span>
                <span className="text-[9px] normal-case opacity-80">
                  {n === 0 ? "cada um por si" : `${n * 2} na mesa`}
                </span>
              </button>
            ))}
          </div>
          {setup.teamMode > 0 && !teamsPreview && (
            <p className="text-[11px] text-neg">
              ⚠ O total de cadeiras precisa ser múltiplo de {setup.teamMode} para formar times.
            </p>
          )}
        </SetupBlock>

        <SetupBlock title="Eventos aleatórios" icon="🌪">
          <NumberRow
            label="Chance por turno"
            value={setup.eventChance}
            min={0}
            max={100}
            step={5}
            suffix="%"
            onChange={(v) => updateSetup({ eventChance: v })}
          />
          <div className="grid grid-cols-2 gap-1.5">
            {EVENT_IDS.map((id) => {
              const on = setup.eventsPool.has(id);
              return (
                <button
                  key={id}
                  onClick={() => toggleEvent(id)}
                  role="switch"
                  aria-checked={on}
                  className={`btn-chunky flex items-start gap-2 px-2 py-2 text-left active:btn-chunky-press ${
                    on ? "chip-blue" : "hud-slot opacity-70"
                  }`}
                >
                  <span className="text-lg" aria-hidden="true">{EVENTS[id].icon}</span>
                  <span className="min-w-0">
                    <span className="font-display block text-[11px] uppercase">
                      {EVENTS[id].name}
                    </span>
                    <span className="block text-[10px] leading-snug opacity-90">
                      {EVENTS[id].desc}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </SetupBlock>

        <SetupBlock title="Cartas turbo" icon="⚡">
          <p className="text-[10.5px] text-muted-foreground">
            Cópias extras adicionadas ao baralho — 0 a 5 de cada.
          </p>
          <div className="grid gap-1.5">
            {TURBO_IDS.map((id) => (
              <TurboRow key={id} id={id} qty={setup.turbo[id] ?? 0} onChange={(q) => setTurbo(id, q)} />
            ))}
          </div>
        </SetupBlock>

        <button
          onClick={start}
          disabled={setup.teamMode > 0 && !teamsPreview}
          className="btn-chunky bg-gold py-3 text-lg text-[oklch(0.2_0.05_70)] active:btn-chunky-press disabled:opacity-60"
        >
          ▶ Iniciar partida personalizada
        </button>
        <button
          onClick={() => {
            setSetup(DEFAULT_SETUP);
            setSeats(makeInitialSeats(DEFAULT_SETUP.totalSeats, profile.name));
          }}
          className="btn-chunky hud-slot py-2 text-xs uppercase"
        >
          Restaurar padrões
        </button>
        <button onClick={onLeave} className="btn-chunky hud-slot py-2 text-sm">
          ← Voltar
        </button>
      </div>
    );
  }

  const current = state.players[state.turn];
  const currentIsHuman = !state.bots[state.turn];
  const viewer = currentIsHuman ? state.turn : 0;
  const meP = state.players[viewer];
  const status =
    state.phase === "finished"
      ? state.winnerTeam !== null && state.teams
        ? teamOf(state, viewer)?.id === state.winnerTeam
          ? "🏆 Seu time venceu!"
          : `Fim de jogo · ${state.teams.find((t) => t.id === state.winnerTeam)?.name} venceu`
        : state.winner === viewer
          ? "🏆 Você venceu!"
          : `Fim de jogo · ${state.players[state.winner ?? 0]?.name ?? "—"} venceu`
      : currentIsHuman
        ? state.hidingFor === state.turn
          ? "Escolha a carta para esconder"
          : `Vez de ${current?.name} · ${meP ? scoreWithEvents(meP, state) : 0} pontos`
        : `${current?.name} está pensando…`;

  const back = backMark(getStats(statsKey(profile)).equipped.back);

  return (
    <>
      <GameTable
        state={state}
        viewerId={viewer}
        canPlay={currentIsHuman}
        status={status}
        onMove={onMove}
        onOpenTutorial={onOpenTutorial}
        chat={
          <ChatOverlay
            profile={profile}
            authorName={current?.name ?? "Você"}
            authorAvatar={state.avatars[state.turn] ?? "🙂"}
          />
        }
        backMark={back}
      />
      {state.teams && (
        <p className="hud-slot p-2 text-center text-[11px] text-muted-foreground">
          Seu time acumula:{" "}
          <strong className="text-gold">
            {teamScore(state, teamOf(state, viewer)?.id ?? 0)}/{state.target}
          </strong>
        </p>
      )}
      <button
        onClick={() => setState(null)}
        className="btn-chunky bg-gold py-3 text-lg text-[oklch(0.2_0.05_70)] active:btn-chunky-press"
      >
        ↺ Alterar regras
      </button>
      <button onClick={onLeave} className="btn-chunky hud-slot py-2 text-sm">
        ← Menu
      </button>
    </>
  );
}

function SetupBlock({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
  return (
    <section className="hud-panel p-3">
      <header className="flex items-center gap-2">
        <span
          className="grid h-8 w-8 place-items-center rounded-md bg-[oklch(0.15_0.035_155)] text-base"
          aria-hidden="true"
        >
          {icon}
        </span>
        <h3 className="font-display text-xs uppercase text-gold">{title}</h3>
      </header>
      <div className="mt-2 grid gap-2">{children}</div>
    </section>
  );
}

function NumberRow({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="font-display text-[11px] uppercase text-hud-ink">{label}</span>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onChange(Math.max(min, value - step))}
          className="btn-chunky hud-slot h-9 w-9 text-lg active:btn-chunky-press"
          aria-label="Diminuir"
        >
          −
        </button>
        <span className="hud-slot min-w-[3.5rem] px-2 py-1.5 text-center font-display text-base">
          {value}
          {suffix ?? ""}
        </span>
        <button
          onClick={() => onChange(Math.min(max, value + step))}
          className="btn-chunky hud-slot h-9 w-9 text-lg active:btn-chunky-press"
          aria-label="Aumentar"
        >
          +
        </button>
      </div>
    </div>
  );
}

function TurboRow({
  id,
  qty,
  onChange,
}: {
  id: TurboId;
  qty: number;
  onChange: (q: number) => void;
}) {
  const def = TURBO[id];
  return (
    <div className="hud-slot flex items-center gap-2 p-2">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-[oklch(0.2_0.045_155)] text-lg">
        {def.icon}
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <span className="font-display block text-[11px] uppercase text-gold">{def.name}</span>
        <span className="block text-[10.5px] text-muted-foreground">{def.desc}</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(qty - 1)}
          className="btn-chunky hud-slot h-8 w-8 text-base active:btn-chunky-press"
          aria-label="Menos"
          disabled={qty <= 0}
        >
          −
        </button>
        <span className="font-display w-6 text-center text-base">{qty}</span>
        <button
          onClick={() => onChange(qty + 1)}
          className="btn-chunky hud-slot h-8 w-8 text-base active:btn-chunky-press"
          aria-label="Mais"
          disabled={qty >= 5}
        >
          +
        </button>
      </div>
    </div>
  );
}

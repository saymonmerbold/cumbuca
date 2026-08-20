import { useEffect, useMemo, useRef, useState } from "react";
import { GameTable } from "@/components/game/GameTable";
import {
  applyMove,
  botStep,
  buildTeams,
  createGame,
  scoreWithEvents,
  teamOf,
  teamScore,
  type GameState,
  type Move,
} from "@/lib/engine";
import type { Difficulty } from "@/lib/vinte";
import type { Profile } from "@/components/game/LoginScreen";
import { useGameTracker } from "@/hooks/useGameTracker";
import { getStats, statsKey } from "@/lib/stats";
import { backMark } from "@/lib/shop";
import { ChatOverlay } from "@/components/game/ChatOverlay";
import { makeInitialSeats, SeatPicker, seatsToSetup, type Seat } from "@/components/game/SeatPicker";

const FORMATS = [
  { size: 2, label: "2v2", desc: "4 na mesa · 2 times", players: 4, teams: 2 },
  { size: 3, label: "3v3", desc: "6 na mesa · 2 times", players: 6, teams: 2 },
  { size: 4, label: "4v4", desc: "8 na mesa · 2 times", players: 8, teams: 2 },
] as const;

type Format = (typeof FORMATS)[number];

/**
 * Modo em times: 2v2, 3v3 ou 4v4. Cada cadeira pode ser humano ou bot,
 * misturado à vontade — inclusive um time só de humanos contra um só de bots.
 */
export function TeamGame({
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
  const [fmt, setFmt] = useState<Format>(FORMATS[0]);
  const [seats, setSeats] = useState<Seat[]>(() => makeInitialSeats(FORMATS[0].players, profile.name));
  const [state, setState] = useState<GameState | null>(null);
  const [revealedSeat, setRevealedSeat] = useState(0);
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
    }, difficulty === "dificil" ? 600 : 850);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state, difficulty]);

  // ao mudar o formato, redimensiona os assentos preservando o primeiro
  useEffect(() => {
    setSeats((prev) => {
      const target = fmt.players;
      if (prev.length === target) return prev;
      if (prev.length > target) return prev.slice(0, target);
      const extras = makeInitialSeats(target, profile.name).slice(prev.length);
      return [...prev, ...extras];
    });
  }, [fmt, profile.name]);

  const preview = useMemo(() => buildTeams(fmt.teams, fmt.players), [fmt]);
  const teamColorPerSeat = useMemo(() => {
    const arr = new Array<string>(fmt.players).fill("");
    for (const t of preview) t.members.forEach((pid) => (arr[pid] = t.color));
    return arr;
  }, [preview, fmt]);

  const humanCount = seats.filter((s) => s.kind !== "bot").length;
  const botCount = seats.length - humanCount;

  function start() {
    const built = seatsToSetup(seats, profile);
    const teams = buildTeams(fmt.teams, seats.length);
    setState(createGame(built, difficulty, { teams }));
    setRevealedSeat(0);
  }

  function onMove(move: Move) {
    setState((prev) => (prev ? applyMove(prev, prev.turn, move) : prev));
  }

  if (!state) {
    return (
      <div className="flex flex-col gap-3">
        <header className="hud-panel p-3">
          <p className="font-display text-[10px] uppercase text-chip">🤝 Modo em times</p>
          <h2 className="title-arcade text-xl">Some pontos com o seu time</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Vence o time cuja <strong className="text-gold">soma</strong> chegar mais perto de 20
            sem estourar. Cada cadeira pode ser humano ou bot.
          </p>
        </header>

        <section className="hud-panel p-3">
          <h3 className="hud-label mb-1.5">Formato</h3>
          <div className="grid grid-cols-3 gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.size}
                onClick={() => setFmt(f)}
                aria-pressed={fmt.size === f.size}
                className={`btn-chunky flex flex-col items-center px-2 py-2 leading-tight active:btn-chunky-press ${
                  fmt.size === f.size ? "bg-gold text-[oklch(0.2_0.05_70)]" : "hud-slot"
                }`}
              >
                <span className="font-display text-lg">{f.label}</span>
                <span
                  className={`text-[10px] normal-case ${
                    fmt.size === f.size ? "text-[oklch(0.3_0.05_70)]" : "text-muted-foreground"
                  }`}
                >
                  {f.desc}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="hud-panel p-3">
          <div className="flex items-center justify-between">
            <h3 className="hud-label">Cadeiras — {humanCount} humano(s) · {botCount} bot(s)</h3>
            <span className="text-[10px] uppercase text-muted-foreground">
              faixa colorida = time
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Os assentos são distribuídos entre os times de forma alternada: pares num time, ímpares no outro.
          </p>
          <div className="mt-2">
            <SeatPicker seats={seats} onChange={setSeats} teamColors={teamColorPerSeat} />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              onClick={() =>
                setSeats((prev) => prev.map((s, i) => (i === 0 ? s : { ...s, kind: "bot", name: `Bot ${i}` })))
              }
              className="btn-chunky hud-slot px-2 py-1 text-[10px] uppercase active:btn-chunky-press"
            >
              Todos bots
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
              Todos humanos
            </button>
            <button
              onClick={() => setSeats(makeInitialSeats(fmt.players, profile.name))}
              className="btn-chunky hud-slot px-2 py-1 text-[10px] uppercase active:btn-chunky-press"
            >
              Restaurar
            </button>
          </div>
        </section>

        <button
          onClick={start}
          className="btn-chunky bg-gold py-3 text-lg text-[oklch(0.2_0.05_70)] active:btn-chunky-press"
        >
          ▶ Começar {fmt.label}
        </button>
        <button onClick={onLeave} className="btn-chunky hud-slot py-2 text-sm">
          ← Voltar
        </button>
      </div>
    );
  }

  const currentIsHuman = !state.bots[state.turn];
  const humansOnTable = Object.values(state.bots).filter((b) => !b).length;
  const viewer = currentIsHuman ? state.turn : revealedSeat;
  const needsPass = humansOnTable > 1 && currentIsHuman && state.turn !== revealedSeat;
  const current = state.players[state.turn];
  const meP = state.players[viewer];

  const status =
    state.phase === "finished"
      ? state.winnerTeam !== null && state.teams
        ? teamOf(state, viewer)?.id === state.winnerTeam
          ? "🏆 Seu time venceu!"
          : `Fim de jogo · ${state.teams.find((t) => t.id === state.winnerTeam)?.name} venceu`
        : "Fim de jogo"
      : currentIsHuman
        ? state.hidingFor === state.turn
          ? "Escolha a carta para esconder"
          : `Vez de ${current?.name} · ${meP ? scoreWithEvents(meP, state) : 0} pontos`
        : `${current?.name} está pensando…`;

  const back = backMark(getStats(statsKey(profile)).equipped.back);
  const currentAvatar = state.avatars[state.turn] ?? "🙂";
  const chatEl =
    state.phase === "playing" && !needsPass ? (
      <ChatOverlay
        profile={profile}
        authorName={currentIsHuman ? (current?.name ?? "Você") : (profile.nickname || profile.name)}
        authorAvatar={currentAvatar}
      />
    ) : null;

  return (
    <>
      <GameTable
        state={state}
        viewerId={viewer}
        canPlay={currentIsHuman && !needsPass}
        status={status}
        onMove={onMove}
        onOpenTutorial={onOpenTutorial}
        chat={chatEl}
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
        ↺ Alterar cadeiras
      </button>
      <button onClick={onLeave} className="btn-chunky hud-slot py-2 text-sm">
        ← Menu
      </button>

      {needsPass && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Passar o aparelho"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[oklch(0.12_0.03_255_/_0.95)] p-6 text-center"
        >
          <h2 className="title-arcade text-2xl">Passe o aparelho</h2>
          <p className="font-display text-lg uppercase text-gold">Vez de {current?.name}</p>
          <button
            onClick={() => setRevealedSeat(state.turn)}
            className="btn-chunky bg-gold px-6 py-3 text-lg text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
          >
            Sou eu · ver minhas cartas
          </button>
        </div>
      )}
    </>
  );
}

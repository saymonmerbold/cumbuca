import { useEffect, useRef, useState } from "react";
import { GameTable } from "@/components/game/GameTable";
import { applyMove, botStep, createGame, scoreOf, type GameState, type Move } from "@/lib/engine";
import type { Difficulty } from "@/lib/vinte";
import type { Profile } from "@/components/game/LoginScreen";
import { useGameTracker } from "@/hooks/useGameTracker";
import { getStats, statsKey } from "@/lib/stats";
import { backMark, itemById } from "@/lib/shop";
import { ChatOverlay } from "@/components/game/ChatOverlay";

const AVATARS = ["♠", "♥", "♦", "♣", "🃏", "👑"];

/** Modo solo (contra bots) e modo local: vários humanos passando o mesmo aparelho. */
export function LocalGame({
  profile,
  difficulty,
  hotseat,
  onOpenTutorial,
  onLeave,
}: {
  profile: Profile;
  difficulty: Difficulty;
  hotseat: boolean;
  onOpenTutorial: () => void;
  onLeave: () => void;
}) {
  const [humans, setHumans] = useState(hotseat ? 2 : 1);
  const [bots, setBots] = useState(hotseat ? 0 : 2);
  const [state, setState] = useState<GameState | null>(null);
  const [revealedSeat, setRevealedSeat] = useState(0);
  const [names, setNames] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // sons, estatísticas, conquistas, confete e histórico
  useGameTracker(state, hotseat ? "local" : "solo", 0, statsKey(profile));

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // bots jogam sozinhos, com um pequeno atraso para dar ritmo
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

  function start() {
    const myStats = getStats(statsKey(profile));
    const mine = myStats.equipped.avatar
      ? (itemById(myStats.equipped.avatar)?.preview ?? profile.avatar)
      : profile.avatar;
    const humanNames = Array.from({ length: humans }, (_, i) =>
      i === 0 ? profile.name : (names[i]?.trim() || `Jogador ${i + 1}`),
    );
    const seats = [
      ...humanNames.map((n, i) => ({
        name: n,
        bot: false,
        avatar: i === 0 ? mine : (AVATARS[i % AVATARS.length] as string),
      })),
      ...Array.from({ length: bots }, (_, i) => ({
        name: `Bot ${i + 1}`,
        bot: true,
        avatar: "🤖",
      })),
    ];
    setState(createGame(seats, difficulty));
    setRevealedSeat(0);
  }

  function onMove(move: Move) {
    setState((prev) => {
      if (!prev) return prev;
      const next = applyMove(prev, prev.turn, move);
      return next;
    });
  }

  if (!state) {
    return (
      <section className="hud-panel flex flex-col gap-3 p-3">
        <h2 className="hud-label">{hotseat ? "Partida local (mesmo aparelho)" : "Partida solo"}</h2>
        {hotseat && (
          <>
            <p className="text-xs text-muted-foreground">
              Cada jogador joga na sua vez e passa o aparelho. As cartas ficam escondidas até a
              pessoa confirmar que é ela.
            </p>
            <div>
              <span className="hud-label">Jogadores humanos</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    onClick={() => {
                      setHumans(n);
                      if (n + bots > 6) setBots(6 - n);
                    }}
                    aria-pressed={humans === n}
                    className={`btn-chunky h-11 w-11 text-lg active:btn-chunky-press ${
                      humans === n ? "bg-gold text-[oklch(0.2_0.03_255)]" : "hud-slot"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-1.5">
              {Array.from({ length: humans - 1 }, (_, i) => (
                <input
                  key={i}
                  value={names[i + 1] ?? ""}
                  onChange={(e) =>
                    setNames((prev) => {
                      const copy = [...prev];
                      copy[i + 1] = e.target.value.slice(0, 16);
                      return copy;
                    })
                  }
                  placeholder={`Nome do jogador ${i + 2}`}
                  aria-label={`Nome do jogador ${i + 2}`}
                  className="hud-slot px-3 py-2 text-sm text-hud-ink outline-none focus-visible:ring-3 focus-visible:ring-ring"
                />
              ))}
            </div>
          </>
        )}
        <div>
          <span className="hud-label">Bots na mesa</span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                disabled={humans + n > 6 || humans + n < 2}
                onClick={() => setBots(n)}
                aria-pressed={bots === n}
                className={`btn-chunky h-11 w-11 text-lg active:btn-chunky-press disabled:opacity-40 ${
                  bots === n ? "bg-gold text-[oklch(0.2_0.03_255)]" : "hud-slot"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={start}
          className="btn-chunky bg-gold py-3 text-lg text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
        >
          ▶ Novo Jogo
        </button>
        <button onClick={onLeave} className="btn-chunky hud-slot py-2 text-sm">
          ← Voltar
        </button>
      </section>
    );
  }

  const currentIsHuman = !state.bots[state.turn];
  const viewer = currentIsHuman ? state.turn : revealedSeat;
  const needsPass = hotseat && currentIsHuman && state.turn !== revealedSeat;
  const current = state.players[state.turn];
  const meP = state.players[viewer];

  const status =
    state.phase === "finished"
      ? state.winner === viewer
        ? "🏆 Você venceu!"
        : `Fim de jogo · ${state.players[state.winner ?? 0]?.name ?? "—"} venceu`
      : currentIsHuman
        ? state.hidingFor === state.turn
          ? "Escolha a carta para esconder"
          : `Vez de ${current?.name} · ${meP ? scoreOf(meP) : 0} pontos`
        : `${current?.name} está pensando…`;

  const stats = getStats(statsKey(profile));
  const back = backMark(stats.equipped.back);
  const equippedAvatar = stats.equipped.avatar ? itemById(stats.equipped.avatar)?.preview : undefined;
  const meAvatar = equippedAvatar ?? profile.avatar;
  const currentAvatar = state.avatars[state.turn] ?? "🙂";
  const currentName = current?.name ?? "";
  const chatEl = state.phase === "playing" && !needsPass ? (
    <ChatOverlay
      profile={profile}
      authorName={currentIsHuman ? currentName : (profile.nickname || profile.name)}
      authorAvatar={currentIsHuman && state.turn !== 0 ? currentAvatar : meAvatar}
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
      <button
        onClick={() => setState(null)}
        className="btn-chunky bg-gold py-3 text-lg text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
      >
        ↺ Reiniciar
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
          <p className="font-display text-lg uppercase text-gold">
            Vez de {current?.name}
          </p>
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

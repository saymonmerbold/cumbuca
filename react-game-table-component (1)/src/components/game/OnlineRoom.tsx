import { useEffect, useRef, useState } from "react";
import { GameTable } from "@/components/game/GameTable";
import { applyMove, createGame, scoreOf, type GameState, type Move } from "@/lib/engine";
import type { Difficulty } from "@/lib/vinte";
import {
  getRoom,
  randomCode,
  saveRoom,
  subscribeRoom,
  type OnlineSeat,
  type RoomData,
} from "@/lib/rooms";
import { useGameTracker } from "@/hooks/useGameTracker";
import { ChatOverlay } from "@/components/game/ChatOverlay";
import { backMark } from "@/lib/shop";
import { getStats } from "@/lib/stats";

/**
 * Modo online com sincronização em tempo real entre abas/janelas deste navegador.
 * Crie a sala em uma aba e entre com o código em outra para jogar ao vivo.
 */
export function OnlineRoom({
  name,
  avatar,
  difficulty,
  profileKey,
  profile,
  onOpenTutorial,
  onLeave,
}: {
  name: string;
  avatar: string;
  difficulty: Difficulty;
  profileKey: string;
  profile: import("@/components/game/LoginScreen").Profile;
  onOpenTutorial: () => void;
  onLeave: () => void;
}) {
  const [room, setRoom] = useState<RoomData | null>(null);
  const [code, setCode] = useState("");
  const [seatIdx, setSeatIdx] = useState(0);
  const [error, setError] = useState("");
  const roomRef = useRef<RoomData | null>(null);
  roomRef.current = room;

  // sons, estatísticas, conquistas, confete e histórico
  useGameTracker(room?.state ?? null, "online", seatIdx, profileKey);

  // tempo real: recebe cada atualização da sala
  useEffect(() => {
    if (!room?.code) return;
    return subscribeRoom(room.code, (updated) => {
      if (updated) setRoom(updated);
    });
  }, [room?.code]);

  function createRoom() {
    setError("");
    const c = randomCode();
    const seats: OnlineSeat[] = [{ name, avatar }];
    const data: RoomData = {
      code: c,
      host_name: name,
      seats,
      state: null,
      status: "lobby",
      difficulty,
      updated_at: new Date().toISOString(),
    };
    saveRoom(data);
    setSeatIdx(0);
    setRoom(data);
  }

  function joinRoom() {
    const c = code.trim().toUpperCase();
    if (c.length < 4) {
      setError("Digite o código da sala (5 caracteres).");
      return;
    }
    setError("");
    const found = getRoom(c);
    if (!found) {
      setError("Sala não encontrada. Confira o código (mesmo navegador).");
      return;
    }
    if (found.status !== "lobby") {
      setError("Essa partida já começou.");
      return;
    }
    if (found.seats.length >= 6) {
      setError("Sala cheia (máximo de 6 jogadores).");
      return;
    }
    const seats = [...found.seats, { name, avatar }];
    const updated: RoomData = { ...found, seats, updated_at: new Date().toISOString() };
    saveRoom(updated);
    setSeatIdx(seats.length - 1);
    setRoom(updated);
  }

  function pushState(next: GameState, status: RoomData["status"]) {
    const r = roomRef.current;
    if (!r) return;
    const updated: RoomData = { ...r, state: next, status, updated_at: new Date().toISOString() };
    setRoom(updated);
    saveRoom(updated);
  }

  function startMatch() {
    const r = roomRef.current;
    if (!r || r.seats.length < 2) {
      setError("Precisa de pelo menos 2 jogadores na sala.");
      return;
    }
    const state = createGame(
      r.seats.map((s) => ({ name: s.name, bot: false, avatar: s.avatar })),
      ((r.difficulty as Difficulty) ?? "medio") as Difficulty,
    );
    pushState(state, "playing");
  }

  function onMove(move: Move) {
    const st = roomRef.current?.state;
    if (!st) return;
    const next = applyMove(st, seatIdx, move);
    if (next === st) return;
    pushState(next, next.phase === "finished" ? "finished" : "playing");
  }

  if (!room) {
    return (
      <section className="hud-panel flex flex-col gap-3 p-3">
        <h2 className="hud-label">Jogar online</h2>
        <p className="text-xs text-muted-foreground">
          Crie uma sala e mande o código para os amigos, ou entre com um código recebido. A sala
          sincroniza em tempo real entre abas/janelas deste navegador — até 6 jogadores.
        </p>
        <button
          onClick={createRoom}
          className="btn-chunky bg-gold py-3 text-base text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
        >
          ✚ Criar sala
        </button>
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CÓDIGO"
            aria-label="Código da sala"
            maxLength={6}
            className="hud-slot w-full px-3 py-2.5 font-display uppercase tracking-widest text-hud-ink outline-none focus-visible:ring-3 focus-visible:ring-ring"
          />
          <button
            onClick={joinRoom}
            className="btn-chunky chip-blue px-4 py-2.5 text-sm active:btn-chunky-press"
          >
            Entrar
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <button onClick={onLeave} className="btn-chunky hud-slot py-2 text-sm">
          ← Voltar
        </button>
      </section>
    );
  }

  if (room.status === "lobby" || !room.state) {
    return (
      <section className="hud-panel flex flex-col gap-3 p-3">
        <h2 className="hud-label">Sala {room.code}</h2>
        <p className="text-xs text-muted-foreground">
          Compartilhe o código <strong className="text-gold">{room.code}</strong> com os outros
          jogadores (abra outra aba ou janela deste navegador e entre com o código). A partida
          começa quando o anfitrião quiser (2 a 6 jogadores).
        </p>
        <ul className="grid gap-1">
          {room.seats.map((s, i) => (
            <li key={i} className="rule-step">
              <span className="rule-num">{s.avatar}</span>
              <span>
                {s.name} {i === 0 ? "· anfitrião" : ""} {i === seatIdx ? "· você" : ""}
              </span>
            </li>
          ))}
        </ul>
        {seatIdx === 0 ? (
          <button
            onClick={startMatch}
            className="btn-chunky bg-gold py-3 text-base text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
          >
            ▶ Começar partida
          </button>
        ) : (
          <p role="status" className="font-display text-sm uppercase">
            Aguardando o anfitrião começar…
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <button onClick={onLeave} className="btn-chunky hud-slot py-2 text-sm">
          ← Sair da sala
        </button>
      </section>
    );
  }

  const st = room.state;
  const meP = st.players[seatIdx];
  const status =
    st.phase === "finished"
      ? st.winner === seatIdx
        ? "🏆 Você venceu!"
        : `Fim de jogo · ${st.players[st.winner ?? 0]?.name ?? "—"} venceu`
      : st.turn === seatIdx
        ? st.hidingFor === seatIdx
          ? "Escolha a carta para esconder"
          : `Sua vez · ${meP ? scoreOf(meP) : 0} pontos`
        : `Vez de ${st.players[st.turn]?.name ?? "—"}`;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="hud-label">Sala {room.code} · online</span>
        <button onClick={onLeave} className="btn-chunky hud-slot px-3 py-1.5 text-xs">
          Sair
        </button>
      </div>
      <GameTable
        state={st}
        viewerId={seatIdx}
        canPlay={true}
        status={status}
        onMove={onMove}
        onOpenTutorial={onOpenTutorial}
        chat={<ChatOverlay profile={profile} authorName={name} authorAvatar={avatar} />}
        backMark={backMark(getStats(profileKey).equipped.back)}
      />
      {st.phase === "finished" && seatIdx === 0 && (
        <button
          onClick={startMatch}
          className="btn-chunky bg-gold py-3 text-lg text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
        >
          ↺ Nova partida
        </button>
      )}
    </>
  );
}

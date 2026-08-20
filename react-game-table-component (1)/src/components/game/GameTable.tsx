import { useState, type ReactNode } from "react";
import { PointCard } from "@/components/game/PointCard";
import {
  EVENTS,
  playOptions,
  scoreWithEvents,
  teamOf,
  teamScore,
  type GameState,
  type Move,
} from "@/lib/engine";
import { SPECIALS } from "@/lib/vinte";

function slotBadge(slot: GameState["players"][number]["table"][number]) {
  if (slot.bomb !== null) return "💣";
  if (slot.sanctuary) return "⛩";
  if (slot.shield) return "🛡";
  if (slot.prison) return "⛓";
  if (slot.hidden) return "🙈";
  return undefined;
}

function slotClass(slot: GameState["players"][number]["table"][number]) {
  return `${slot.prison ? "card-prison" : ""} ${
    slot.sanctuary ? "card-sanctuary" : slot.shield ? "card-shielded" : ""
  }`;
}

function PlayerPod({
  name,
  avatar,
  score,
  target,
  isMe,
  active,
  isBot,
  teamColor,
  compact = false,
}: {
  name: string;
  avatar: string;
  score: number;
  target: number;
  isMe: boolean;
  active: boolean;
  isBot: boolean;
  teamColor?: string;
  compact?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, Math.round((score / target) * 100)));
  const over = score > target;
  const perfect = score === target;
  return (
    <div
      className={`pod2 ${active ? "pod2-active" : ""} ${compact ? "pod2-mini" : ""}`}
      style={teamColor ? { borderLeft: `4px solid ${teamColor}` } : undefined}
    >
      <span className="pod2-avatar" aria-hidden="true">
        {avatar}
        {isBot && <span className="pod2-tag">BOT</span>}
        {isMe && !isBot && <span className="pod2-tag pod2-tag-me">VOCÊ</span>}
      </span>
      <div className="pod2-body">
        <span className="pod2-name">{name}</span>
        <div className="pod2-bar" aria-hidden="true">
          <div
            className={`pod2-fill ${perfect ? "pod2-fill-perfect" : ""} ${over ? "pod2-fill-over" : ""}`}
            style={{ width: `${over ? 100 : pct}%` }}
          />
        </div>
      </div>
      <span className={`pod2-score ${perfect ? "text-gold" : ""} ${over ? "text-neg" : ""}`}>
        {score}
        <span className="pod2-score-tot">/{target}</span>
      </span>
    </div>
  );
}

function TeamBanner({ state }: { state: GameState }) {
  if (!state.teams || state.teams.length === 0) return null;
  return (
    <section className="team-banner" aria-label="Placar dos times">
      {state.teams.map((t) => {
        const sc = teamScore(state, t.id);
        const pct = Math.max(0, Math.min(100, Math.round((sc / state.target) * 100)));
        return (
          <div key={t.id} className="team-chip" style={{ borderColor: t.color }}>
            <span className="team-chip-dot" style={{ background: t.color }} aria-hidden="true" />
            <span className="team-chip-name">{t.name}</span>
            <div className="team-chip-bar">
              <div className="team-chip-fill" style={{ width: `${pct}%`, background: t.color }} />
            </div>
            <span className="team-chip-score">
              {sc}
              <small>/{state.target}</small>
            </span>
          </div>
        );
      })}
    </section>
  );
}

/** Mesa visual do VEXO — HUD reorganizado em blocos verticais claros. */
export function GameTable({
  state,
  viewerId,
  canPlay,
  status,
  onMove,
  onOpenTutorial,
  chat,
  backMark,
}: {
  state: GameState;
  viewerId: number;
  canPlay: boolean;
  status: string;
  onMove: (move: Move) => void;
  onOpenTutorial: () => void;
  chat?: ReactNode;
  backMark?: string;
}) {
  const [pending, setPending] = useState<
    { idx: number; options: ReturnType<typeof playOptions> } | null
  >(null);
  const [showLegend, setShowLegend] = useState(false);
  const [showLog, setShowLog] = useState(false);

  const me = state.players[viewerId];
  const others = state.players.filter((p) => p.id !== viewerId);
  const hiding = state.hidingFor === viewerId;
  const myTurn = state.phase === "playing" && state.turn === viewerId && canPlay;
  const myScore = me ? scoreWithEvents(me, state) : 0;
  const current = state.players[state.turn];
  const activeEvents = state.eventLog.slice(-3);

  function handCardClick(idx: number) {
    if (!me || !myTurn) return;
    if (hiding) {
      onMove({ kind: "hide", idx });
      return;
    }
    const card = me.hand[idx];
    if (!card) return;
    const opts = playOptions(card, me, others);
    if (opts.length === 1) {
      onMove({ kind: "play", idx, option: opts[0]! });
      return;
    }
    setPending({ idx, options: opts });
  }

  const turnText =
    state.phase === "finished"
      ? "Fim de jogo"
      : current?.id === viewerId
        ? "SUA VEZ"
        : `Vez de ${current?.name ?? "—"}`;

  return (
    <>
      {/* barra de topo enxuta: turno · deck · regras */}
      <header className="hud2-topbar" aria-label="Barra de jogo">
        <div className={`hud2-turn ${current?.id === viewerId ? "hud2-turn-me" : ""}`}>
          <span className="hud2-turn-dot" aria-hidden="true" />
          <span>{turnText}</span>
        </div>
        <div className="hud2-topbar-actions">
          <span className="hud2-pill" title="Cartas restantes no baralho">
            <span aria-hidden="true">🂠</span>
            <strong>{state.deck.length}</strong>
          </span>
          <button
            onClick={onOpenTutorial}
            className="hud2-icon-btn"
            aria-label="Ver as regras"
            title="Regras"
          >
            ?
          </button>
        </div>
      </header>

      {/* status ao vivo em uma linha só */}
      <p role="status" aria-live="polite" className="hud2-status">
        {status}
      </p>

      <TeamBanner state={state} />

      {activeEvents.length > 0 && (
        <div className="hud2-events" aria-label="Eventos recentes">
          {activeEvents.map((e, i) => (
            <span key={`${e.id}-${e.turn}-${i}`} className="hud2-event-chip">
              {EVENTS[e.id].icon} {EVENTS[e.id].name}
            </span>
          ))}
        </div>
      )}

      {/* placar dos adversários */}
      <section className="hud2-others" aria-label="Adversários">
        {others.map((p) => {
          const t = teamOf(state, p.id);
          return (
            <PlayerPod
              key={p.id}
              name={p.name}
              avatar={state.avatars[p.id] ?? (state.bots[p.id] ? "🤖" : "🙂")}
              score={scoreWithEvents(p, state)}
              target={state.target}
              isMe={false}
              isBot={Boolean(state.bots[p.id])}
              teamColor={t?.color}
              active={p.id === state.turn && state.phase === "playing"}
              compact
            />
          );
        })}
      </section>

      {/* mesa principal: cartas dos adversários (mini) + as suas em destaque */}
      <section className="table-arena" aria-label="Mesa de jogo">
        <span className="table-arena-line" aria-hidden="true" />

        {/* tapete dos adversários */}
        <div className="table-others" aria-label="Cartas dos adversários">
          {others.map((p) => (
            <div key={p.id} className="table-others-col">
              <span className="table-others-name">{p.name}</span>
              <div className="table-others-cards">
                {p.table.length === 0 && <span className="table-empty">vazia</span>}
                {p.table.map((slot, i) => (
                  <PointCard
                    key={slot.card.uid + i}
                    card={slot.card}
                    faceDown={slot.hidden}
                    backMark={backMark}
                    className={`card-mini ${slotClass(slot)}`}
                    badge={slotBadge(slot)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* sua mesa em destaque */}
        <div className="table-mine" aria-label="Sua mesa">
          <span className="table-mine-label">SUA MESA</span>
          <div className="table-mine-cards">
            {(!me || me.table.length === 0) && (
              <span className="table-empty">toque em uma carta abaixo para jogá-la aqui</span>
            )}
            {me?.table.map((slot, i) => (
              <PointCard
                key={slot.card.uid + i}
                card={slot.card}
                faceDown={slot.hidden}
                backMark={backMark}
                className={`card-shadow ${i % 2 === 0 ? "animate-toss-left" : "animate-toss-right"} ${slotClass(slot)}`}
                badge={slotBadge(slot)}
              />
            ))}
          </div>
        </div>

        {state.flash && (
          <p key={`${state.log.length}-${state.flash}`} className="table-flash" aria-hidden="true">
            {state.flash}
          </p>
        )}
      </section>

      {/* seu placar grande no rodapé da mesa */}
      <section className="hud2-me" aria-label="Seu placar">
        <PlayerPod
          name={me?.name ?? "Você"}
          avatar={state.avatars[viewerId] ?? "♠"}
          score={myScore}
          target={state.target}
          isMe
          isBot={false}
          teamColor={teamOf(state, viewerId)?.color}
          active={myTurn}
        />
        {state.extraPlays > 0 && state.turn === viewerId && (
          <span className="hud2-combo" role="status">
            ⚡ {state.extraPlays} jogada(s) extras
          </span>
        )}
      </section>

      {/* mão */}
      <section aria-label="Sua mão" className="hud2-hand-wrap">
        <div className="hud2-hand-head">
          <span className="hud2-hand-label">
            {hiding ? "🙈 Escolha a carta para esconder" : myTurn ? "Toque para jogar" : "Aguarde a sua vez"}
          </span>
          <span className="hud2-hand-count">
            {me?.hand.length ?? 0} <span className="opacity-60">na mão</span>
          </span>
        </div>
        <div className="hand-row mt-1.5 flex min-h-[6.5rem] items-end justify-center gap-1">
          {me?.hand.map((c, idx) => (
            <PointCard
              key={c.uid}
              card={c}
              as="button"
              disabled={!myTurn}
              onClick={() => handCardClick(idx)}
              className={`animate-deal ${myTurn ? "card-playable card-hop-hover" : "card-dim"}`}
            />
          ))}
        </div>
      </section>

      {/* atalhos discretos: legenda e histórico como painéis colapsáveis */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setShowLegend(true)}
          className="hud2-shortcut"
          aria-label="Ver o que faz cada carta especial"
        >
          <span aria-hidden="true">✨</span>
          <span>Especiais</span>
        </button>
        <button
          onClick={() => setShowLog(true)}
          className="hud2-shortcut"
          aria-label="Ver o histórico da partida"
        >
          <span aria-hidden="true">📜</span>
          <span>Histórico</span>
          {state.log.length > 0 && <span className="hud2-shortcut-tag">{state.log.length}</span>}
        </button>
      </div>

      {chat}

      {pending && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Escolher alvo"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[oklch(0.12_0.03_255_/_0.85)] p-3"
        >
          <div className="hud-panel w-full max-w-md p-3">
            <h2 className="hud-label mb-2">Escolha o alvo</h2>
            <div className="grid max-h-[60dvh] gap-1.5 overflow-y-auto">
              {pending.options.map((o) => (
                <button
                  key={o.key}
                  onClick={() => {
                    const idx = pending.idx;
                    setPending(null);
                    onMove({ kind: "play", idx, option: o });
                  }}
                  className="btn-chunky hud-slot px-3 py-2.5 text-left text-sm active:btn-chunky-press"
                >
                  {o.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setPending(null)}
              className="btn-chunky mt-2 w-full bg-gold py-2 text-base text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {showLegend && (
        <LegendModal onClose={() => setShowLegend(false)} />
      )}
      {showLog && (
        <LogModal log={state.log} onClose={() => setShowLog(false)} />
      )}
    </>
  );
}

function LegendModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cartas especiais"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[oklch(0.12_0.03_255_/_0.85)] p-3"
      onClick={onClose}
    >
      <div
        className="hud-panel w-full max-w-md max-h-[80dvh] overflow-y-auto p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-sm uppercase text-gold">✨ Cartas especiais</h2>
          <button onClick={onClose} className="hud2-icon-btn" aria-label="Fechar">✕</button>
        </header>
        <ul className="grid gap-1.5">
          {(Object.keys(SPECIALS) as (keyof typeof SPECIALS)[]).map((id) => (
            <li key={id} className="hud-slot flex items-start gap-2 p-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[oklch(0.42_0.1_300)] text-lg">
                {SPECIALS[id].icon}
              </span>
              <span className="min-w-0 leading-snug">
                <strong className="font-display block text-xs uppercase text-gold">
                  {SPECIALS[id].name}
                </strong>
                <span className="text-[11px] text-muted-foreground">{SPECIALS[id].desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function LogModal({ log, onClose }: { log: string[]; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Histórico da partida"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[oklch(0.12_0.03_255_/_0.85)] p-3"
      onClick={onClose}
    >
      <div
        className="hud-panel w-full max-w-md max-h-[80dvh] overflow-y-auto p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-sm uppercase text-gold">📜 Histórico da partida</h2>
          <button onClick={onClose} className="hud2-icon-btn" aria-label="Fechar">✕</button>
        </header>
        {log.length === 0 ? (
          <p className="hud-slot p-3 text-center text-xs text-muted-foreground">
            Nada aconteceu ainda.
          </p>
        ) : (
          <ol className="grid gap-0.5 text-[12px] leading-relaxed">
            {[...log].reverse().map((l, i) => (
              <li key={i} className="hud-slot px-2.5 py-1.5 text-hud-ink">
                {l}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

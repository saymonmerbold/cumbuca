import { useEffect, useMemo, useState } from "react";
import { getStats, statsKey } from "@/lib/stats";
import { chatEmojis } from "@/lib/shop";
import { sfx } from "@/lib/sounds";
import type { Profile } from "@/components/game/LoginScreen";

export type ChatBubble = {
  id: number;
  from: string;
  avatar: string;
  emoji: string;
  fromMe: boolean;
};

/**
 * Barra de emojis + bolhas flutuando sobre a mesa. Cada emoji vira uma bolha
 * animada que some depois de alguns segundos. No modo local, o autor é o
 * jogador da vez atual — funciona bem em passe-o-aparelho e solo.
 */
export function ChatOverlay({
  profile,
  authorName,
  authorAvatar,
}: {
  profile: Profile;
  authorName: string;
  authorAvatar: string;
}) {
  const key = statsKey(profile);
  const [open, setOpen] = useState(false);
  const [bubbles, setBubbles] = useState<ChatBubble[]>([]);
  const [tick, setTick] = useState(0);
  const stats = useMemo(() => getStats(key), [key, tick]);
  const emojis = useMemo(() => chatEmojis(stats), [stats]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function send(emoji: string) {
    const b: ChatBubble = {
      id: Date.now() + Math.random(),
      from: authorName,
      avatar: authorAvatar,
      emoji,
      fromMe: authorName === (profile.nickname || profile.name),
    };
    setBubbles((prev) => [...prev.slice(-4), b]);
    setTick((v) => v + 1);
    sfx.play("chime");
    setTimeout(() => setBubbles((prev) => prev.filter((x) => x.id !== b.id)), 3600);
    setOpen(false);
  }

  return (
    <>
      <div className="chat-bubble-stack" aria-live="polite">
        {bubbles.map((b) => (
          <div key={b.id} className={`chat-bubble ${b.fromMe ? "chat-bubble-me" : ""}`}>
            <span className="chat-bubble-avatar" aria-hidden="true">
              {b.avatar}
            </span>
            <span className="chat-bubble-body">
              <span className="chat-bubble-name">{b.from}</span>
              <span className="chat-bubble-emoji" aria-label={`enviou ${b.emoji}`}>
                {b.emoji}
              </span>
            </span>
          </div>
        ))}
      </div>

      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Abrir chat de emojis"
        className="chat-fab btn-chunky"
      >
        💬
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enviar emoji"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[oklch(0.12_0.03_255_/_0.65)] p-3"
          onClick={() => setOpen(false)}
        >
          <div
            className="hud-panel w-full max-w-md p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <h2 className="hud-label">Chat da mesa · toque um emoji</h2>
              <span className="text-[10px] uppercase text-muted-foreground">
                falando: {authorName}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-6 gap-1.5">
              {emojis.map((e, i) => (
                <button
                  key={`${e}-${i}`}
                  onClick={() => send(e)}
                  className="btn-chunky hud-slot h-12 text-2xl active:btn-chunky-press"
                  aria-label={`Enviar ${e}`}
                >
                  {e}
                </button>
              ))}
            </div>
            <p className="mt-2 px-1 text-[10.5px] text-muted-foreground">
              Compre mais packs de emoji na <strong className="text-gold">Loja</strong> do menu
              principal.
            </p>
            <button
              onClick={() => setOpen(false)}
              className="btn-chunky mt-2 w-full bg-gold py-2 text-sm uppercase text-[oklch(0.2_0.05_70)] active:btn-chunky-press"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}

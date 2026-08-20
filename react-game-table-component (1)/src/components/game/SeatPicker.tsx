import type { Profile } from "@/components/game/LoginScreen";
import { getStats, statsKey } from "@/lib/stats";
import { itemById } from "@/lib/shop";

export type Seat = { kind: "me" | "human" | "bot"; name: string };

export function makeInitialSeats(total: number, profileName: string): Seat[] {
  return Array.from({ length: total }, (_, i) => {
    if (i === 0) return { kind: "me", name: profileName };
    if (i === 1) return { kind: "human", name: `Jogador ${i + 1}` };
    return { kind: "bot", name: `Bot ${i - 1}` };
  });
}

/** Resolve a lista de cadeiras para o formato do createGame. */
export function seatsToSetup(seats: Seat[], profile: Profile) {
  const myStats = getStats(statsKey(profile));
  const mine = myStats.equipped.avatar
    ? (itemById(myStats.equipped.avatar)?.preview ?? profile.avatar)
    : profile.avatar;
  const AVATARS = ["♠", "♥", "♦", "♣", "🃏", "👑", "🎭", "🥷"];
  let humanCount = 0;
  return seats.map((s, i) => {
    if (s.kind === "bot") {
      return { name: s.name || `Bot ${i}`, bot: true, avatar: "🤖" };
    }
    const isMe = s.kind === "me";
    const avatar = isMe ? mine : (AVATARS[humanCount % AVATARS.length] as string);
    if (!isMe) humanCount++;
    return {
      name: (s.name?.trim() || (isMe ? profile.name : `Jogador ${i + 1}`)).slice(0, 16),
      bot: false,
      avatar,
    };
  });
}

/**
 * Painel para configurar cada cadeira da mesa: quem é humano, quem é bot,
 * qual o nome. A cadeira 0 é sempre "você" (bloqueada como humano).
 */
export function SeatPicker({
  seats,
  onChange,
  teamColors,
}: {
  seats: Seat[];
  onChange: (seats: Seat[]) => void;
  teamColors?: string[];
}) {
  function update(i: number, patch: Partial<Seat>) {
    onChange(seats.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }

  function setKind(i: number, kind: "human" | "bot") {
    if (i === 0) return;
    const cur = seats[i];
    if (!cur) return;
    const nextName =
      kind === "bot"
        ? `Bot ${seats.slice(0, i).filter((s) => s.kind === "bot").length + 1}`
        : `Jogador ${i + 1}`;
    // se o nome atual é um "placeholder" (Bot X / Jogador X), trocamos; senão preservamos
    const isPlaceholder = /^(Bot|Jogador)\s+\d+$/.test(cur.name);
    update(i, { kind, name: isPlaceholder ? nextName : cur.name });
  }

  return (
    <div className="grid gap-1.5">
      {seats.map((s, i) => {
        const color = teamColors?.[i];
        return (
          <div
            key={i}
            className="hud-slot flex items-center gap-2 p-2"
            style={color ? { borderLeft: `3px solid ${color}` } : undefined}
          >
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-md font-display text-base ${
                s.kind === "me" ? "chip-red" : s.kind === "bot" ? "bg-[oklch(0.24_0.05_155)]" : "chip-blue"
              }`}
              aria-hidden="true"
            >
              {s.kind === "me" ? "★" : s.kind === "bot" ? "🤖" : i + 1}
            </span>

            <div className="min-w-0 flex-1">
              {s.kind === "me" ? (
                <div>
                  <span className="font-display block text-[11px] uppercase text-gold">
                    Cadeira {i + 1} · Você
                  </span>
                  <span className="block truncate text-xs text-hud-ink">{s.name}</span>
                </div>
              ) : (
                <>
                  <div className="mb-1 flex gap-1">
                    <button
                      onClick={() => setKind(i, "human")}
                      aria-pressed={s.kind === "human"}
                      className={`btn-chunky px-2 py-0.5 text-[10px] uppercase active:btn-chunky-press ${
                        s.kind === "human" ? "chip-blue" : "hud-slot"
                      }`}
                    >
                      Humano
                    </button>
                    <button
                      onClick={() => setKind(i, "bot")}
                      aria-pressed={s.kind === "bot"}
                      className={`btn-chunky px-2 py-0.5 text-[10px] uppercase active:btn-chunky-press ${
                        s.kind === "bot" ? "chip-red" : "hud-slot"
                      }`}
                    >
                      Bot
                    </button>
                  </div>
                  <input
                    value={s.name}
                    onChange={(e) => update(i, { name: e.target.value.slice(0, 16) })}
                    placeholder={s.kind === "bot" ? `Bot ${i}` : `Jogador ${i + 1}`}
                    aria-label={`Nome da cadeira ${i + 1}`}
                    className="hud-slot w-full px-2 py-1 text-xs text-hud-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

import { useEffect, useState } from "react";
import { on } from "@/lib/bus";

const COLORS = [
  "oklch(0.83 0.13 88)",
  "oklch(0.75 0.16 150)",
  "oklch(0.7 0.2 25)",
  "oklch(0.76 0.12 215)",
  "oklch(0.74 0.14 305)",
  "oklch(0.95 0.02 90)",
];

type Piece = {
  id: number;
  x: number;
  sx: string;
  dur: string;
  delay: string;
  w: number;
  h: number;
  c: string;
  rot: string;
  round: boolean;
};

type Burst = { id: number; pieces: Piece[] };

function makeBurst(): Burst {
  const id = Date.now() + Math.random();
  const pieces: Piece[] = Array.from({ length: 110 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    sx: `${Math.round((Math.random() - 0.5) * 260)}px`,
    dur: `${(1.7 + Math.random() * 1.7).toFixed(2)}s`,
    delay: `${(Math.random() * 0.35).toFixed(2)}s`,
    w: 5 + Math.round(Math.random() * 6),
    h: 7 + Math.round(Math.random() * 8),
    c: COLORS[Math.floor(Math.random() * COLORS.length)] as string,
    rot: `${Math.round(360 + Math.random() * 720)}deg`,
    round: Math.random() < 0.25,
  }));
  return { id, pieces };
}

export function ConfettiHost() {
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(
    () =>
      on("confetti", () => {
        const b = makeBurst();
        setBursts((prev) => [...prev.slice(-1), b]);
        setTimeout(() => setBursts((prev) => prev.filter((x) => x.id !== b.id)), 3800);
      }),
    [],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-hidden="true">
      {bursts.map((b) =>
        b.pieces.map((p) => (
          <span
            key={`${b.id}-${p.id}`}
            className="confetti-piece"
            style={{
              left: `${p.x}%`,
              width: p.w,
              height: p.round ? p.w : p.h,
              background: p.c,
              borderRadius: p.round ? "50%" : "2px",
              animationDuration: p.dur,
              animationDelay: p.delay,
              ["--sx" as string]: p.sx,
              ["--rot" as string]: p.rot,
            }}
          />
        )),
      )}
    </div>
  );
}

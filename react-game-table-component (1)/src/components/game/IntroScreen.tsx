import { useEffect, useState } from "react";

export function IntroScreen({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const a = setTimeout(() => setStep(1), 900);
    const b = setTimeout(() => setStep(2), 1900);
    const c = setTimeout(onDone, 3400);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      clearTimeout(c);
    };
  }, [onDone]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="intro-fan" aria-hidden="true">
        <span className="intro-card intro-card-1">♠</span>
        <span className="intro-card intro-card-2">♥</span>
        <span className="intro-card intro-card-3">♦</span>
        <span className="intro-card intro-card-4">♣</span>
      </div>

      <h1 className={`title-arcade text-4xl transition-opacity duration-700 ${step >= 1 ? "opacity-100" : "opacity-0"}`}>
        VEXO
      </h1>
      <p
        className={`font-display text-sm uppercase tracking-[0.3em] text-muted-foreground transition-opacity duration-700 ${
          step >= 2 ? "opacity-100" : "opacity-0"
        }`}
      >
        Feche em 20 exatos
      </p>

      <button
        onClick={onDone}
        className="btn-chunky hud-panel mt-4 px-5 py-2 text-xs uppercase active:btn-chunky-press"
      >
        Pular intro
      </button>
    </div>
  );
}

import { useState } from "react";
import { SPECIALS, TARGET_SCORE, type SpecialId } from "@/lib/vinte";

const STEPS: { title: string; body: string }[] = [
  {
    title: "1 · O objetivo",
    body: `Termine com exatamente ${TARGET_SCORE} pontos na sua mesa. Quando alguém chega aos ${TARGET_SCORE}, os outros jogadores ainda têm direito a um último turno antes do fim.`,
  },
  {
    title: "2 · O turno",
    body: "Você começa com 5 cartas. No seu turno: jogue 1 carta na mesa, o efeito é resolvido, você compra 1 carta e passa a vez — sempre voltando a 5 cartas na mão.",
  },
  {
    title: "3 · Positivas e negativas",
    body: "O baralho tem 100 cartas: 40 positivas (+1 a +5), 40 negativas (-1 a -5) e 20 especiais. Positivas somam na sua mesa. Negativas atacam: anulam e descartam uma carta positiva idêntica de um adversário.",
  },
  {
    title: "4 · Ajuste fino e anulações",
    body: `Se não puder ou não quiser atacar, coloque a negativa na sua própria mesa para reduzir a sua pontuação até fechar em ${TARGET_SCORE} exatos. Duas cartas se anulam na hora quando: caem juntas com o mesmo número de sinal contrário (+3 e −3) OU duas negativas iguais na sua mesa (−2 sobre −2). Cartas protegidas, presas ou ocultas não podem ser anuladas.`,
  },
  {
    title: "5 · Proteção",
    body: "Santuário é proteção máxima e inquebrável. Escudo é defesa de uso único contra a maioria dos ataques, roubos, prisões e bombas — depois é descartado.",
  },
];

const HIGHLIGHT: SpecialId[] = [
  "compra2",
  "escudo",
  "santuario",
  "roubo",
  "prisao",
  "bomba",
  "ocultacao",
  "troca",
];

export function Tutorial({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const step = STEPS[i]!;
  const last = i === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Como jogar"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[oklch(0.12_0.03_255_/_0.85)] p-4"
    >
      <div className="hud-panel animate-chip-pop max-h-[85dvh] w-full max-w-md overflow-y-auto p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-display text-lg uppercase text-gold">Como jogar</h2>
          <button
            onClick={onClose}
            aria-label="Fechar tutorial"
            className="btn-chunky hud-slot min-h-11 min-w-11 text-lg"
          >
            ✕
          </button>
        </div>

        <h3 className="mt-3 font-display text-base uppercase text-hud-ink">{step.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>

        {last && (
          <ul className="mt-3 grid gap-1.5">
            {HIGHLIGHT.map((id) => (
              <li key={id} className="hud-slot flex gap-2 p-2 text-[11px] leading-snug">
                <span className="font-display shrink-0 text-gold">
                  {SPECIALS[id].icon} {SPECIALS[id].name}
                </span>
                <span className="text-muted-foreground">{SPECIALS[id].desc}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={() => setI((v) => Math.max(0, v - 1))}
            disabled={i === 0}
            className="btn-chunky hud-slot min-h-11 flex-1 px-3 text-xs uppercase disabled:opacity-40 active:btn-chunky-press"
          >
            Voltar
          </button>
          <span aria-hidden="true" className="hud-label">
            {i + 1}/{STEPS.length}
          </span>
          {last ? (
            <button
              onClick={onClose}
              className="btn-chunky min-h-11 flex-1 bg-gold px-3 text-xs uppercase text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
            >
              Jogar
            </button>
          ) : (
            <button
              onClick={() => setI((v) => v + 1)}
              className="btn-chunky chip-blue min-h-11 flex-1 px-3 text-xs uppercase active:btn-chunky-press"
            >
              Próximo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

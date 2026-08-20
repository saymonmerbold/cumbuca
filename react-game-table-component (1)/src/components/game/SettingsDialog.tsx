import { DIFFICULTY_LABEL, type Difficulty } from "@/lib/vinte";
import type { Settings } from "@/lib/settings";

const TOGGLES: { key: keyof Settings; label: string; hint: string }[] = [
  { key: "sound", label: "Sons", hint: "Efeitos sonoros da mesa, vitórias e conquistas." },
  { key: "highContrast", label: "Alto contraste", hint: "Cores mais fortes e bordas marcadas." },
  { key: "largeText", label: "Texto grande", hint: "Aumenta letras e cartas." },
  { key: "reduceMotion", label: "Reduzir animações", hint: "Remove balanços e efeitos de movimento." },
  {
    key: "suitLetters",
    label: "Modo daltônico",
    hint: "Mostra P (positiva), N (negativa) e E (especial) nas cartas — não depende só da cor.",
  },
];

const DIFFS: Difficulty[] = ["facil", "medio", "dificil"];
const DIFF_HINT: Record<Difficulty, string> = {
  facil: "Bots distraídos, jogam quase aleatório.",
  medio: "Bots atentos, seguem a aposta deles.",
  dificil: "Bots espertos e rápidos, difícil vencer.",
};

export function SettingsDialog({
  settings,
  update,
  onClose,
}: {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configurações e acessibilidade"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[oklch(0.12_0.03_255_/_0.85)] p-4"
    >
      <div className="hud-panel animate-chip-pop max-h-[85dvh] w-full max-w-md overflow-y-auto p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-display text-lg uppercase text-gold">Configurações</h2>
          <button
            onClick={onClose}
            aria-label="Fechar configurações"
            className="btn-chunky hud-slot min-h-11 min-w-11 text-lg"
          >
            ✕
          </button>
        </div>

        <fieldset className="mt-3">
          <legend className="hud-label">Dificuldade</legend>
          <div className="mt-1.5 grid gap-1.5">
            {DIFFS.map((d) => (
              <button
                key={d}
                onClick={() => update({ difficulty: d })}
                aria-pressed={settings.difficulty === d}
                className={`btn-chunky min-h-11 px-3 py-2 text-left ${
                  settings.difficulty === d ? "chip-red ring-3 ring-gold" : "hud-slot"
                }`}
              >
                <span className="font-display text-sm uppercase">{DIFFICULTY_LABEL[d]}</span>
                <span className="ml-2 text-[11px] opacity-80">{DIFF_HINT[d]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-4">
          <legend className="hud-label">Acessibilidade</legend>
          <div className="mt-1.5 grid gap-1.5">
            {TOGGLES.map((t) => {
              const on = Boolean(settings[t.key]);
              return (
                <button
                  key={t.key}
                  onClick={() => update({ [t.key]: !on } as Partial<Settings>)}
                  role="switch"
                  aria-checked={on}
                  className={`btn-chunky flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-left ${
                    on ? "chip-blue" : "hud-slot"
                  }`}
                >
                  <span>
                    <span className="font-display block text-sm uppercase">{t.label}</span>
                    <span className="text-[11px] opacity-80">{t.hint}</span>
                  </span>
                  <span className="font-display shrink-0 text-xs uppercase">
                    {on ? "ON" : "OFF"}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <button
          onClick={onClose}
          className="btn-chunky mt-4 w-full bg-gold py-3 text-base uppercase text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
        >
          Salvar e voltar
        </button>
      </div>
    </div>
  );
}

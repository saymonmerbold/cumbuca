import { useCallback, useEffect, useState } from "react";

type Slide = {
  suit: string;
  kicker: string;
  title: string;
  bullets: string[];
  notes: string[];
};

const SLIDES: Slide[] = [
  {
    suit: "♠",
    kicker: "O produto",
    title: "O que é o VEXO",
    bullets: [
      "Jogo de cartas de precisão exata para 2 a 6 jogadores.",
      "Objetivo: fechar exatamente 20 pontos na sua mesa — passar é tão ruim quanto ficar longe.",
      "Baralho de 100 cartas: 40 positivas, 40 negativas e 20 especiais.",
      "Cada turno muda a mesa: ataque, defesa e blefe até o último ponto.",
    ],
    notes: [
      "Abra com a pergunta: “e se passar do ponto fosse tão ruim quanto ficar longe?”",
      "Explique que o VEXO é um jogo de matemática disfarçado de batalha de cartas.",
      "Cite os modos: solo contra bots, local passando o aparelho e salas online.",
    ],
  },
  {
    suit: "♥",
    kicker: "As regras",
    title: "Como se joga",
    bullets: [
      "A mão tem sempre 5 cartas: jogue 1, o efeito resolve, você compra e volta a 5.",
      "Verdes (+1 a +5) somam na sua mesa.",
      "Vermelhas (−1 a −5) anulam uma carta igual do adversário — ou reduzem a sua pontuação.",
      "Quem fecha 20 dispara a rodada final: cada adversário ainda tem um último turno.",
    ],
    notes: [
      "Demonstre um turno na tela: carta jogada, compra, troca de vez.",
      "Destaque: a mesma carta vermelha pode ser arma contra o líder ou ajuste fino para você.",
      "Lembre: na rodada final o líder pode ser derrubado — nada está ganho antes da hora.",
    ],
  },
  {
    suit: "♦",
    kicker: "O tempero",
    title: "As 8 cartas especiais",
    bullets: [
      "⚡ Ritmo Duplo — jogue +1 carta neste turno.",
      "🛡 Escudo — absorve um ataque, roubo, prisão ou bomba e se quebra.",
      "⛩ Santuário — proteção permanente e inquebrável.",
      "🪝 Roubo — traz uma carta do adversário para a sua mesa.",
      "⛓ Prisão — a carta presa vale 0 até escapar · 💣 Bomba — explode no próximo turno da vítima.",
      "🙈 Ocultação — carta virada para baixo: ninguém vê, ninguém ataca · 🔄 Troca Total — mãos trocadas.",
    ],
    notes: [
      "Mostre a legenda de especiais que fica sempre visível na mesa.",
      "Comente o equilíbrio: Escudo é descartável, Santuário é raro (só 2 no baralho).",
      "Pergunte à plateia: qual especial eles baniriam primeiro? (rende discussão)",
    ],
  },
  {
    suit: "♣",
    kicker: "O código",
    title: "Arquitetura do projeto",
    bullets: [
      "lib/vinte.ts — dados puros: cartas, especiais e constantes do jogo.",
      "lib/engine.ts — regras 100% puras e imutáveis, sem conhecer a interface.",
      "components/game — GameTable, PointCard, modos de jogo, login e tutorial.",
      "components/ui — peças reutilizáveis: botões, diálogos, comandos e selects.",
      "Fluxo em uma direção: estado → movimento → novo estado.",
    ],
    notes: [
      "Mostre a árvore de arquivos separada — cada parte do código em seu arquivo.",
      "Frase-chave: “quem muda as regras toca em um arquivo; quem muda o visual não toca no motor.”",
      "Cite o PointCard como exemplo de componente puramente apresentacional.",
    ],
  },
  {
    suit: "♠",
    kicker: "A lógica",
    title: "O motor do jogo",
    bullets: [
      "createGame embaralha e distribui · playOptions lista as jogadas legais com os alvos.",
      "applyMove resolve qualquer movimento e devolve um estado novo — nada é mutado.",
      "botStep decide a jogada dos bots avaliando o resultado simulado de cada opção.",
      "Três dificuldades: fácil aleatório, médio com ruído, difícil quase cirúrgico.",
      "Final: vence quem estiver mais perto de 20 sem estourar.",
    ],
    notes: [
      "Destaque: estado imutável é o que permite reiniciar, sincronizar a sala e testar o motor.",
      "Explique o truque do bot difícil: simular cada jogada e pontuar o resultado.",
      "Menção honrosa: a Ocultação pausa o turno até a pessoa escolher a carta escondida.",
    ],
  },
  {
    suit: "♥",
    kicker: "A experiência",
    title: "Interface e game feel",
    bullets: [
      "Mesa de feltro com moldura de madeira, ouro de fliperama e fichas coloridas.",
      "Cartas voam para a mesa (toss), são distribuídas (deal) e pops marcam cada evento.",
      "Diálogo de alvo com botões grandes — pensado para celular e dedo gordo.",
      "Acessível: status com aria-live, diálogos modais e foco visível.",
      "Histórico completo: tudo que aconteceu na partida, na ordem.",
    ],
    notes: [
      "Aponte as animações como resposta a eventos de estado — não decoração.",
      "Mostre o flash no centro da mesa quando uma bomba explode ou um escudo quebra.",
      "Comente a tipografia: Bungee no letreiro e HUD, Space Grotesk na leitura.",
    ],
  },
  {
    suit: "♦",
    kicker: "Para todos",
    title: "Modos de jogo e perfil",
    bullets: [
      "Login leve salvo no aparelho: nome, apelido, idade, e-mail e ficha (♠ ♥ ♦ ♣ 🃏 👑).",
      "Solo contra 1 a 5 bots, em três dificuldades.",
      "Local: 2 a 6 humanos no mesmo aparelho, com “passe o celular” e cartas escondidas.",
      "Online: sala com código de 5 letras e estado sincronizado em tempo real.",
    ],
    notes: [
      "Demonstre o fluxo da sala: criar → compartilhar código → anfitrião começa.",
      "No modo local, mostre a tela “Passe o aparelho” protegendo a mão de cada um.",
      "Explique que a sala guarda o estado inteiro — qualquer aba pode continuar.",
    ],
  },
  {
    suit: "🏆",
    kicker: "O gran finale",
    title: "Demo ao vivo e próximos passos",
    bullets: [
      "Roteiro da demo: perfil → partida solo → carta especial → rodada final dramática.",
      "Roadmap: sons e vibração · estatísticas e ranking · mais especiais · torneios.",
      "Convite final: “quem da plateia fecha em 20 antes dos bots?”",
    ],
    notes: [
      "Divida a demo com quem apresentou as regras — um narra, outro joga.",
      "Encerre repetindo a frase do jogo: “quem fecha em 20?”",
      "Agradeça e abra para perguntas — deixe a mesa montada para quem quiser testar.",
    ],
  },
];

const NAMES_KEY = "vexo_presenters_v1";

function loadNames(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(NAMES_KEY) ?? "null") as string[] | null;
    if (raw && raw.length === 8) return raw;
  } catch {
    /* padrão */
  }
  return Array.from({ length: 8 }, (_, i) => `Pessoa ${i + 1}`);
}

export function Presentation({ onClose }: { onClose: () => void }) {
  const [names, setNames] = useState<string[]>(loadNames);
  const [view, setView] = useState<"overview" | "deck">("overview");
  const [i, setI] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [seen, setSeen] = useState<number[]>([0]);

  useEffect(() => {
    try {
      localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch {
      /* sem armazenamento */
    }
  }, [names]);

  const go = useCallback((n: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, n));
    setI(clamped);
    setSeen((prev) => (prev.includes(clamped) ? prev : [...prev, clamped]));
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void document.documentElement.requestFullscreen().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (view !== "deck") return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        go(i + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        go(i - 1);
      } else if (e.key === "Home") {
        go(0);
      } else if (e.key === "End") {
        go(SLIDES.length - 1);
      } else if (e.key.toLowerCase() === "n") {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      } else if (e.key === "Escape") {
        setView("overview");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, i, go, toggleFullscreen]);

  const slide = SLIDES[i] as Slide;
  const presenter = names[i] ?? `Pessoa ${i + 1}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Apresentação do VEXO"
      className="fixed inset-0 z-50 overflow-y-auto bg-[oklch(0.13_0.035_155)]"
    >
      <div className="stage-bg" aria-hidden="true" />

      {view === "overview" ? (
        <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-4 px-4 py-8">
          <header className="text-center">
            <p className="font-display text-[10px] uppercase text-chip">♠ roteiro da equipe ♦</p>
            <h1 className="title-arcade mt-1 text-3xl sm:text-4xl">Apresentação do VEXO</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              8 partes, uma para cada apresentador. Edite os nomes, combine a ordem e abra o deck.
            </p>
          </header>

          <ol className="grid gap-2">
            {SLIDES.map((s, idx) => (
              <li key={s.title}>
                <div className="hud-panel animate-chip-pop flex items-center gap-3 p-2.5" style={{ animationDelay: `${idx * 45}ms` }}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[oklch(0.83_0.13_88_/_0.3)] bg-[oklch(0.15_0.035_155)] font-display text-base text-gold">
                    {s.suit}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[11px] uppercase text-gold">
                      Parte {idx + 1} · {s.kicker}
                    </span>
                    <span className="block truncate text-sm font-semibold text-hud-ink">{s.title}</span>
                  </span>
                  <input
                    value={names[idx] ?? ""}
                    onChange={(e) =>
                      setNames((prev) => {
                        const copy = [...prev];
                        copy[idx] = e.target.value.slice(0, 24);
                        return copy;
                      })
                    }
                    aria-label={`Nome de quem apresenta a parte ${idx + 1}`}
                    placeholder="Quem apresenta?"
                    className="hud-slot w-32 px-2 py-1.5 text-right text-xs text-hud-ink outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-40"
                  />
                  <button
                    onClick={() => {
                      go(idx);
                      setView("deck");
                    }}
                    aria-label={`Abrir parte ${idx + 1}`}
                    className="btn-chunky hud-slot h-10 w-10 text-base active:btn-chunky-press"
                  >
                    →
                  </button>
                </div>
              </li>
            ))}
          </ol>

          <button
            onClick={() => {
              go(0);
              setView("deck");
            }}
            className="btn-chunky bg-gold py-3 text-lg text-[oklch(0.2_0.05_70)] active:btn-chunky-press"
          >
            ▶ Começar apresentação
          </button>

          <p className="text-center text-[11px] text-muted-foreground">
            Atalhos no deck: <strong className="text-hud-ink">← →</strong> navegar ·{" "}
            <strong className="text-hud-ink">N</strong> notas · <strong className="text-hud-ink">F</strong> tela
            cheia · <strong className="text-hud-ink">Esc</strong> voltar aqui
          </p>

          <button onClick={onClose} className="btn-chunky hud-slot py-2 text-sm">
            ← Fechar e voltar ao menu
          </button>
        </div>
      ) : (
        <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-3 px-4 py-5">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => setView("overview")}
              className="btn-chunky hud-slot px-3 py-1.5 text-xs active:btn-chunky-press"
            >
              ← Visão geral
            </button>
            <span className="font-display text-sm text-gold">
              {i + 1}<span className="text-muted-foreground">/{SLIDES.length}</span>
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setShowNotes((v) => !v)}
                aria-pressed={showNotes}
                className={`btn-chunky px-3 py-1.5 text-xs active:btn-chunky-press ${showNotes ? "chip-blue" : "hud-slot"}`}
              >
                Notas
              </button>
              <button onClick={toggleFullscreen} className="btn-chunky hud-slot px-3 py-1.5 text-xs active:btn-chunky-press">
                Tela cheia
              </button>
            </div>
          </div>

          <article key={i} className="slide-card animate-chip-pop flex flex-1 flex-col p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-[oklch(0.83_0.13_88_/_0.35)] bg-[oklch(0.15_0.035_155)] font-display text-base text-gold" aria-hidden="true">
                {slide.suit}
              </span>
              <span className="hud-label">
                Parte {i + 1} · {slide.kicker}
              </span>
              <span className="chip-red btn-chunky ml-auto px-2.5 py-1 text-[10px] uppercase">
                🎤 {presenter}
              </span>
            </div>

            <h2 className="title-arcade mt-4 text-2xl leading-tight sm:text-4xl">{slide.title}</h2>

            <ul className="mt-5 grid gap-2.5">
              {slide.bullets.map((b, bi) => (
                <li key={bi} className="flex items-start gap-2.5 text-sm leading-relaxed text-hud-ink sm:text-base">
                  <span className="mt-0.5 font-display text-xs text-gold" aria-hidden="true">
                    {slide.suit === "🏆" ? "★" : slide.suit}
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            {showNotes && (
              <aside className="hud-slot animate-chip-pop mt-5 p-3" aria-label="Dicas de fala">
                <p className="hud-label mb-1.5">Dicas de fala · só para a equipe</p>
                <ul className="grid gap-1.5">
                  {slide.notes.map((n, ni) => (
                    <li key={ni} className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-display text-chip" aria-hidden="true">
                        {ni + 1}.
                      </span>
                      <span>{n}</span>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </article>

          <div className="flex items-center justify-between gap-3 pb-2">
            <button
              onClick={() => go(i - 1)}
              disabled={i === 0}
              className="btn-chunky hud-slot px-4 py-2 text-sm disabled:opacity-40 active:btn-chunky-press"
            >
              ← Anterior
            </button>

            <div className="flex items-center gap-1.5" aria-label="Partes da apresentação">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.title}
                  onClick={() => go(idx)}
                  aria-label={`Ir para a parte ${idx + 1}`}
                  aria-current={idx === i}
                  className={`deck-dot ${idx === i ? "active" : seen.includes(idx) ? "seen" : ""}`}
                />
              ))}
            </div>

            {i < SLIDES.length - 1 ? (
              <button onClick={() => go(i + 1)} className="btn-chunky bg-gold px-4 py-2 text-sm text-[oklch(0.2_0.05_70)] active:btn-chunky-press">
                Próxima →
              </button>
            ) : (
              <button onClick={onClose} className="btn-chunky bg-gold px-4 py-2 text-sm text-[oklch(0.2_0.05_70)] active:btn-chunky-press">
                Fim ✦
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { PointCard } from "@/components/game/PointCard";
import type { Card } from "@/lib/vinte";
import type { LevelInfo } from "@/lib/stats";
import type { Profile } from "@/components/game/LoginScreen";

const FAN: { card: Card; cls: string }[] = [
  { card: { uid: "menu-pos", kind: "pos", value: 5 }, cls: "-rotate-[16deg] -translate-x-10" },
  { card: { uid: "menu-spe", kind: "special", value: 0, special: "bomba" }, cls: "rotate-[1deg] -translate-y-2 z-10" },
  { card: { uid: "menu-neg", kind: "neg", value: -2 }, cls: "rotate-[16deg] translate-x-10" },
];

const ITEMS: {
  key: string;
  suit: string;
  tone: string;
  title: string;
  desc: string;
}[] = [
  {
    key: "solo",
    suit: "♠",
    tone: "text-gold",
    title: "Jogar sozinho",
    desc: "Você contra 1 a 5 bots na mesa",
  },
  {
    key: "local",
    suit: "♥",
    tone: "text-neg",
    title: "Modo local",
    desc: "2 a 6 pessoas passando o aparelho",
  },
  {
    key: "online",
    suit: "♦",
    tone: "text-chip",
    title: "Salas online",
    desc: "Código de 5 letras · tempo real entre abas",
  },
  {
    key: "times",
    suit: "🤝",
    tone: "text-pos",
    title: "Modo em times",
    desc: "2v2, 3v3 ou 4v4 · pontuação somada",
  },
  {
    key: "custom",
    suit: "🧪",
    tone: "text-royal",
    title: "Partida personalizada",
    desc: "Alvo, cartas turbo (+99), eventos e daltonismo",
  },
  {
    key: "perfil",
    suit: "★",
    tone: "text-gold",
    title: "Perfil e conquistas",
    desc: "Nível, XP, estatísticas e histórico",
  },
  {
    key: "loja",
    suit: "🪙",
    tone: "text-gold",
    title: "Loja de fichas",
    desc: "Emojis, avatares, molduras e dorsos",
  },
  {
    key: "tutorial",
    suit: "♣",
    tone: "text-pos",
    title: "Como jogar",
    desc: "As regras em 5 passos rápidos",
  },
  {
    key: "presentation",
    suit: "🎤",
    tone: "text-royal",
    title: "Apresentação",
    desc: "Roteiro em 8 partes, uma por apresentador",
  },
  {
    key: "settings",
    suit: "◆",
    tone: "text-chip",
    title: "Configurações",
    desc: "Dificuldade, sons e acessibilidade",
  },
];

export function MainMenu({
  profile,
  level,
  fichas,
  displayAvatar,
  onNavigate,
  onLogout,
}: {
  profile: Profile;
  level: LevelInfo;
  fichas: number;
  displayAvatar: string;
  onNavigate: (
    key:
      | "solo"
      | "local"
      | "online"
      | "times"
      | "custom"
      | "perfil"
      | "loja"
      | "tutorial"
      | "presentation"
      | "settings",
  ) => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* letreiro da mesa */}
      <header className="hud-panel relative overflow-hidden p-4 pt-5 text-center">
        <div className="pointer-events-none absolute left-1/2 top-3 flex" aria-hidden="true">
          {FAN.map((f) => (
            <PointCard
              key={f.card.uid}
              card={f.card}
              className={`card-mini absolute left-0 ${f.cls}`}
            />
          ))}
        </div>
        <p className="mt-14 font-display text-[10px] uppercase text-chip">
          ♠ mesa aberta · 2 a 6 jogadores ♦
        </p>
        <h1 className="title-arcade mt-1 text-5xl">VEXO</h1>
        <p className="mt-2 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
          feche em <strong className="text-gold">20 exatos</strong> — nem um ponto a mais
        </p>
      </header>

      {/* ficha do jogador */}
      <section className="hud-panel flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="player-pod">
            <span className="pod-avatar" aria-hidden="true">
              {displayAvatar}
            </span>
            <span className="leading-tight">
              <span className="pod-name block">{profile.nickname || profile.name}</span>
              <span className="text-[10px] uppercase text-muted-foreground">
                Nível {level.level} · {level.name}
              </span>
            </span>
          </div>
          <button
            onClick={onLogout}
            className="btn-chunky hud-slot px-3 py-1.5 text-[10px] uppercase active:btn-chunky-press"
          >
            Trocar perfil
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onNavigate("perfil")}
            className="btn-chunky chip-blue px-3 py-1.5 text-[10px] uppercase active:btn-chunky-press"
          >
            ★ {level.xp} XP
          </button>
          <button
            onClick={() => onNavigate("loja")}
            className="btn-chunky bg-gold px-3 py-1.5 text-[10px] uppercase text-[oklch(0.2_0.05_70)] active:btn-chunky-press"
          >
            🪙 {fichas} fichas
          </button>
        </div>
      </section>

      {/* modos */}
      <nav aria-label="Modos de jogo" className="flex flex-col gap-2">
        {ITEMS.map((item, i) => (
          <button
            key={item.key}
            onClick={() =>
              onNavigate(
                item.key as
                  | "solo"
                  | "local"
                  | "online"
                  | "times"
                  | "custom"
                  | "perfil"
                  | "loja"
                  | "tutorial"
                  | "presentation"
                  | "settings",
              )
            }
            className="btn-chunky animate-chip-pop group flex items-center gap-3 px-4 py-3 text-left active:btn-chunky-press"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[oklch(0.95_0.05_150_/_0.15)] bg-[oklch(0.15_0.035_155)] font-display text-lg ${item.tone}`}
              aria-hidden="true"
            >
              {item.suit}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-sm uppercase text-hud-ink">{item.title}</span>
              <span className="block truncate text-[11px] font-body text-muted-foreground">
                {item.desc}
              </span>
            </span>
            <span
              className="font-display text-gold opacity-50 transition-transform duration-150 group-hover:translate-x-1 group-hover:opacity-100"
              aria-hidden="true"
            >
              →
            </span>
          </button>
        ))}
      </nav>

      <footer className="pb-2 text-center text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        VEXO v1.1 · 100 cartas · sons, conquistas e confete · quem fecha em 20?
      </footer>
    </div>
  );
}

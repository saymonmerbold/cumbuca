import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
} from "@/components/ui/menubar";
import { ACHIEVEMENTS } from "@/lib/achievements";
import {
  EMPTY_STATS,
  getStats,
  levelInfo,
  MODE_LABEL,
  statsKey,
  updateStats,
} from "@/lib/stats";
import type { Profile } from "@/components/game/LoginScreen";

type Tab = "resumo" | "conquistas" | "historico";

const TABS: { id: Tab; label: string }[] = [
  { id: "resumo", label: "Resumo" },
  { id: "conquistas", label: "Conquistas" },
  { id: "historico", label: "Histórico" },
];

export function ProfileScreen({ profile, onLeave }: { profile: Profile; onLeave: () => void }) {
  const key = statsKey(profile);
  const [tab, setTab] = useState<Tab>("resumo");
  const [version, setVersion] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const stats = getStats(key);
  const lv = levelInfo(stats.xp);
  const winRate = stats.games > 0 ? Math.round((stats.wins / stats.games) * 100) : 0;

  function reset() {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    updateStats(key, (s) => {
      Object.assign(s, { ...EMPTY_STATS, unlocked: [], history: [] });
    });
    setConfirmReset(false);
    setVersion((v) => v + 1);
  }

  const counters: { label: string; value: string | number }[] = [
    { label: "Partidas", value: stats.games },
    { label: "Vitórias", value: stats.wins },
    { label: "Taxa de vitória", value: `${winRate}%` },
    { label: "Sequência atual", value: stats.streak },
    { label: "Melhor sequência", value: stats.bestStreak },
    { label: "Na mosca (20 exatos)", value: stats.perfect },
    { label: "Cartas anuladas", value: stats.nullified },
    { label: "Especiais jogadas", value: stats.specials },
    { label: "Bombas plantadas", value: stats.bombs },
  ];

  return (
    <div key={version} className="flex flex-col gap-3">
      <header className="hud-panel flex items-center gap-3 p-3">
        <Avatar className="h-14 w-14 border-2 border-[oklch(0.83_0.13_88_/_0.5)]">
          <AvatarFallback className="bg-[oklch(0.26_0.05_155)] font-display text-2xl text-gold">
            {profile.avatar}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 leading-tight">
          <h1 className="title-arcade truncate text-xl">{profile.nickname || profile.name}</h1>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {profile.name}
            {profile.age !== null ? ` · ${profile.age} anos` : ""}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">{profile.email || "sem e-mail"}</p>
        </div>
        <button onClick={onLeave} className="btn-chunky hud-slot px-3 py-1.5 text-xs active:btn-chunky-press">
          ← Menu
        </button>
      </header>

      {/* nível e XP */}
      <Card className="border-[oklch(0.83_0.13_88_/_0.3)]">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-end justify-between gap-2">
            <div>
              <CardTitle className="font-display text-sm uppercase text-gold">
                Nível {lv.level} · {lv.name}
              </CardTitle>
              <CardDescription className="text-[11px]">
                {stats.xp} XP no total
              </CardDescription>
            </div>
            <span className="font-display text-[11px] text-muted-foreground">
              {lv.into}/{lv.need} XP
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="xp-track" role="progressbar" aria-valuenow={lv.into} aria-valuemin={0} aria-valuemax={lv.need}>
            <div
              className="xp-fill"
              style={{ width: `${Math.min(100, Math.round((lv.into / Math.max(1, lv.need)) * 100))}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            Vença (+25 XP), jogue (+10), anule cartas (+3) e feche na mosca (+15) para subir.
          </p>
        </CardContent>
      </Card>

      {/* navegação */}
      <Menubar className="h-11 justify-between border-[oklch(0.83_0.13_88_/_0.3)] bg-[oklch(0.19_0.045_155)]">
        <MenubarMenu>
          <MenubarTrigger className="cursor-pointer font-display text-xs uppercase data-[state=open]:bg-accent">
            Seções ▾
          </MenubarTrigger>
          <MenubarContent>
            {TABS.map((t) => (
              <MenubarItem key={t.id} onSelect={() => setTab(t.id)} className="cursor-pointer">
                {t.label}
              </MenubarItem>
            ))}
          </MenubarContent>
        </MenubarMenu>
        <div className="flex items-center gap-1 pr-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`btn-chunky px-2.5 py-1.5 text-[10px] uppercase active:btn-chunky-press ${
                tab === t.id ? "bg-gold text-[oklch(0.2_0.05_70)]" : "hud-slot"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Menubar>

      {tab === "resumo" && (
        <Card className="animate-chip-pop border-[oklch(0.83_0.13_88_/_0.3)]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="font-display text-sm uppercase text-gold">Estatísticas</CardTitle>
            <CardDescription className="text-[11px]">Tudo que você já fez nas mesas.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <ul className="grid grid-cols-3 gap-1.5">
              {counters.map((c) => (
                <li key={c.label} className="hud-slot flex flex-col items-center px-1 py-2 text-center">
                  <span className="font-display text-lg text-hud-ink">{c.value}</span>
                  <span className="text-[9px] uppercase leading-tight tracking-wide text-muted-foreground">
                    {c.label}
                  </span>
                </li>
              ))}
            </ul>
            <button
              onClick={reset}
              className={`btn-chunky mt-3 w-full py-2 text-xs uppercase active:btn-chunky-press ${
                confirmReset ? "chip-red" : "hud-slot"
              }`}
            >
              {confirmReset ? "Tem certeza? Toque de novo" : "Zerar progresso"}
            </button>
          </CardContent>
        </Card>
      )}

      {tab === "conquistas" && (
        <Card className="animate-chip-pop border-[oklch(0.83_0.13_88_/_0.3)]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="font-display text-sm uppercase text-gold">
              Conquistas · {stats.unlocked.length}/{ACHIEVEMENTS.length}
            </CardTitle>
            <CardDescription className="text-[11px]">
              Desbloqueie jogando — cada uma rende um brinde na tela.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <ul className="grid gap-1.5">
              {ACHIEVEMENTS.map((a) => {
                const got = stats.unlocked.includes(a.id);
                return (
                  <li
                    key={a.id}
                    className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 transition-all ${
                      got
                        ? "border-[oklch(0.83_0.13_88_/_0.6)] bg-[oklch(0.24_0.06_100_/_0.25)] shadow-[0_0_14px_oklch(0.83_0.13_88_/_0.2)]"
                        : "border-[oklch(0.32_0.05_155)] opacity-60"
                    }`}
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-md text-lg ${
                        got ? "bg-[oklch(0.17_0.04_155)]" : "bg-[oklch(0.17_0.04_155)] grayscale"
                      }`}
                      aria-hidden="true"
                    >
                      {got ? a.icon : "🔒"}
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className={`font-display block text-[11px] uppercase ${got ? "text-gold" : "text-hud-ink"}`}>
                        {a.name}
                      </span>
                      <span className="block text-[10.5px] text-muted-foreground">{a.desc}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      {tab === "historico" && (
        <Card className="animate-chip-pop border-[oklch(0.83_0.13_88_/_0.3)]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="font-display text-sm uppercase text-gold">
              Histórico de partidas
            </CardTitle>
            <CardDescription className="text-[11px]">As últimas {stats.history.length} partidas neste aparelho.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {stats.history.length === 0 ? (
              <p className="hud-slot p-3 text-center text-xs text-muted-foreground">
                Nenhuma partida ainda — entre na mesa e volte aqui para ver sua trajetória.
              </p>
            ) : (
              <Accordion type="single" collapsible className="w-full">
                {stats.history.map((r, i) => {
                  const d = new Date(r.date);
                  return (
                    <AccordionItem
                      key={`${r.date}-${i}`}
                      value={`m-${i}`}
                      className="border-[oklch(0.32_0.05_155)]"
                    >
                      <AccordionTrigger className="py-2.5 hover:no-underline">
                        <span className="flex w-full items-center gap-2 text-left">
                          <span
                            className={`btn-chunky shrink-0 px-2 py-0.5 text-[9px] uppercase ${
                              r.won ? "bg-gold text-[oklch(0.2_0.05_70)]" : "chip-red"
                            }`}
                          >
                            {r.won ? "Vitória" : "Derrota"}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-xs text-hud-ink">
                            {MODE_LABEL[r.mode]} · {r.players} jogadores · seus {r.score} pts
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}{" "}
                            {d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="text-xs text-muted-foreground">
                        {r.won
                          ? `Você venceu esta mesa de ${r.players} com ${r.score} pontos.`
                          : `O vencedor foi ${r.winner} — você fechou com ${r.score} pontos.`}
                        {" "}Modo {MODE_LABEL[r.mode].toLowerCase()}.
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { LoginScreen, type Profile } from "@/components/game/LoginScreen";
import { MainMenu } from "@/components/game/MainMenu";
import { LocalGame } from "@/components/game/LocalGame";
import { OnlineRoom } from "@/components/game/OnlineRoom";
import { Tutorial } from "@/components/game/Tutorial";
import { Presentation } from "@/components/game/Presentation";
import { IntroScreen } from "@/components/game/IntroScreen";
import { SettingsDialog } from "@/components/game/SettingsDialog";
import { ProfileScreen } from "@/components/game/ProfileScreen";
import { ShopScreen } from "@/components/game/ShopScreen";
import { TeamGame } from "@/components/game/TeamGame";
import { CustomGame } from "@/components/game/CustomGame";
import { ToastHost } from "@/components/game/ToastHost";
import { ConfettiHost } from "@/components/game/ConfettiHost";
import { loadSettings, saveSettings, type Settings } from "@/lib/settings";
import { getStats, levelInfo, statsKey } from "@/lib/stats";
import { itemById } from "@/lib/shop";
import { on } from "@/lib/bus";

const PROFILE_KEY = "vexo_profile_v1";

type Screen = "menu" | "solo" | "local" | "online" | "times" | "custom" | "perfil" | "loja";

const SUITS = ["♠", "♥", "♦", "♣", "♠", "♦", "♥", "♣", "♠", "♥", "♦", "♣"];
const DRIFTERS = SUITS.map((s, i) => ({
  suit: s,
  left: `${(i * 83) % 100}%`,
  top: `${(i * 47 + 11) % 100}%`,
  size: `${1.6 + ((i * 13) % 10) / 3}rem`,
  dur: `${13 + ((i * 7) % 9)}s`,
  dx: `${((i % 3) - 1) * 2.2}rem`,
  dy: `${-1.5 - ((i * 5) % 6) / 2}rem`,
  delay: `${-((i * 11) % 12)}s`,
}));

/** Naipes flutuando ao fundo — a mesa nunca fica parada. */
function Ambient() {
  return (
    <>
      <div className="felt-bg" aria-hidden="true" />
      <div className="felt-vignette" aria-hidden="true" />
      {DRIFTERS.map((d, i) => (
        <span
          key={i}
          className="drift-suit"
          style={{
            left: d.left,
            top: d.top,
            fontSize: d.size,
            animationDuration: d.dur,
            animationDelay: d.delay,
            ["--dx" as string]: d.dx,
            ["--dy" as string]: d.dy,
          }}
          aria-hidden="true"
        >
          {d.suit}
        </span>
      ))}
    </>
  );
}

function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [intro, setIntro] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [screen, setScreen] = useState<Screen>("menu");
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showPresentation, setShowPresentation] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (profile) localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }, [profile]);

  // acessibilidade: aplica as classes globais das configurações
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("hc", settings.highContrast);
    el.classList.toggle("lt", settings.largeText);
    el.classList.toggle("rm", settings.reduceMotion);
  }, [settings.highContrast, settings.largeText, settings.reduceMotion]);

  function updateSettings(patch: Partial<Settings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }

  // ticker que redesenha o menu quando fichas/equipados mudam
  const [tick, setTick] = useState(0);
  useEffect(() => on("stats", () => setTick((v) => v + 1)), []);
  useEffect(() => on("toast", () => setTick((v) => v + 1)), []);

  const stats = profile ? getStats(statsKey(profile)) : null;
  const level = stats ? levelInfo(stats.xp) : null;
  const equippedAvatar = stats?.equipped.avatar ? itemById(stats.equipped.avatar)?.preview : undefined;
  const displayAvatar = equippedAvatar ?? profile?.avatar ?? "♠";
  void tick;

  return (
    <>
      <Ambient />
      <ToastHost />
      <ConfettiHost />

      {intro ? (
        <IntroScreen onDone={() => setIntro(false)} />
      ) : !profile ? (
        <LoginScreen onLogin={setProfile} />
      ) : (
        <main className="mx-auto flex w-full max-w-md flex-col gap-3 px-3 py-4">
          {screen === "menu" && level && stats && (
            <MainMenu
              profile={profile}
              level={level}
              fichas={stats.fichas}
              displayAvatar={displayAvatar}
              onNavigate={(key) => {
                if (key === "tutorial") setShowTutorial(true);
                else if (key === "presentation") setShowPresentation(true);
                else if (key === "settings") setShowSettings(true);
                else setScreen(key);
              }}
              onLogout={() => {
                localStorage.removeItem(PROFILE_KEY);
                setProfile(null);
                setScreen("menu");
              }}
            />
          )}

          {(screen === "solo" || screen === "local") && (
            <LocalGame
              key={screen}
              profile={profile}
              difficulty={settings.difficulty}
              hotseat={screen === "local"}
              onOpenTutorial={() => setShowTutorial(true)}
              onLeave={() => setScreen("menu")}
            />
          )}

          {screen === "online" && (
            <OnlineRoom
              name={profile.nickname || profile.name}
              avatar={displayAvatar}
              difficulty={settings.difficulty}
              profileKey={statsKey(profile)}
              profile={profile}
              onOpenTutorial={() => setShowTutorial(true)}
              onLeave={() => setScreen("menu")}
            />
          )}

          {screen === "times" && (
            <TeamGame
              profile={profile}
              difficulty={settings.difficulty}
              onOpenTutorial={() => setShowTutorial(true)}
              onLeave={() => setScreen("menu")}
            />
          )}

          {screen === "custom" && (
            <CustomGame
              profile={profile}
              difficulty={settings.difficulty}
              onOpenTutorial={() => setShowTutorial(true)}
              onLeave={() => setScreen("menu")}
            />
          )}

          {screen === "perfil" && (
            <ProfileScreen profile={profile} onLeave={() => setScreen("menu")} />
          )}

          {screen === "loja" && (
            <ShopScreen profile={profile} onLeave={() => setScreen("menu")} />
          )}
        </main>
      )}

      {showTutorial && <Tutorial onClose={() => setShowTutorial(false)} />}
      {showPresentation && <Presentation onClose={() => setShowPresentation(false)} />}
      {showSettings && (
        <SettingsDialog settings={settings} update={updateSettings} onClose={() => setShowSettings(false)} />
      )}
    </>
  );
}

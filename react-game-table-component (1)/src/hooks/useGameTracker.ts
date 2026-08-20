/**
 * Observa o estado do jogo e dispara: efeitos sonoros, estatísticas do
 * perfil, histórico de partidas, conquistas, confete e toasts.
 */

import { useEffect, useRef } from "react";
import { scoreOf, TARGET_SCORE, type GameState } from "@/lib/engine";
import { getStats, updateStats, levelInfo, type Mode } from "@/lib/stats";
import { ACHIEVEMENTS, checkUnlocked } from "@/lib/achievements";
import { sfx } from "@/lib/sounds";
import { fireConfetti, showToast } from "@/lib/bus";

type Snapshot = {
  len: number;
  flash: string | null;
  phase: string;
};

function actorOf(line: string): string {
  return line.replace(/^[^\p{L}\p{N}]+/u, "");
}

export function useGameTracker(
  state: GameState | null,
  mode: Mode,
  myId: number,
  profileKey: string,
) {
  const prevRef = useRef<Snapshot | null>(null);

  useEffect(() => {
    if (!state) {
      prevRef.current = null;
      return;
    }
    const prev = prevRef.current;
    const fresh = prev ? state.log.slice(prev.len) : [];
    const phaseJustEnded = prev !== null && prev.phase !== "finished" && state.phase === "finished";
    const isNewGame = prev !== null && state.log.length < prev.len;
    const changed =
      prev !== null &&
      !isNewGame &&
      (fresh.length > 0 || prev.flash !== state.flash || prev.phase !== state.phase);

    if (changed && prev) {
      const joined = fresh.join("\n");

      // ---- sons ----
      if (phaseJustEnded) {
        if (state.winner === myId) {
          sfx.play("win");
          fireConfetti();
        } else {
          sfx.play("lose");
        }
      } else if (/💥/.test(joined)) {
        sfx.play("boom");
      } else if (/anulou|Anulação/.test(joined)) {
        sfx.play("hit");
      } else if (/🛡/.test(joined)) {
        sfx.play("shield");
      } else if (/⚡/.test(joined)) {
        sfx.play("zap");
      } else if (/🎯/.test(joined)) {
        sfx.play("ding");
        fireConfetti();
      } else if (/roubou|🙈|🔄/.test(joined)) {
        sfx.play("whoosh");
      } else if (/usou|prendeu|plantou/.test(joined)) {
        sfx.play("chime");
      } else if (prev.flash !== state.flash) {
        sfx.play("card");
      }

      // ---- contadores do perfil (só ações do dono do perfil) ----
      const meName = state.players[myId]?.name ?? "";
      let nullified = 0;
      let specials = 0;
      let bombs = 0;
      if (meName && fresh.length > 0) {
        for (const line of fresh) {
          const mine = actorOf(line).startsWith(meName + " ") || actorOf(line) === meName;
          if (!mine) continue;
          if (/anulou/.test(line)) nullified++;
          if (/(usou |roubou |prendeu |plantou )/.test(line)) specials++;
          if (/plantou uma bomba/.test(line)) bombs++;
        }
      }

      const before = getStats(profileKey);

      if (nullified + specials + bombs > 0) {
        updateStats(profileKey, (st) => {
          st.nullified += nullified;
          st.specials += specials;
          st.bombs += bombs;
          st.xp += nullified * 3 + specials + bombs * 2;
        });
      }

      if (phaseJustEnded) {
        const won = state.winner === myId;
        const sc = scoreOf(state.players[myId] ?? { id: 0, name: "", hand: [], table: [] });
        const winnerName = state.players[state.winner ?? 0]?.name ?? "—";
        const perfect = won && sc === TARGET_SCORE;
        const fichasEarned = won ? (perfect ? 25 : 15) : 5;
        updateStats(profileKey, (st) => {
          st.games += 1;
          st.xp += 10;
          st.fichas += fichasEarned;
          if (won) {
            st.wins += 1;
            st.streak += 1;
            st.bestStreak = Math.max(st.bestStreak, st.streak);
            st.xp += 25;
            if (perfect) {
              st.perfect += 1;
              st.xp += 15;
            }
          } else {
            st.streak = 0;
          }
          st.history = [
            {
              date: Date.now(),
              mode,
              players: state.players.length,
              won,
              score: sc,
              winner: winnerName,
            },
            ...st.history,
          ].slice(0, 12);
        });
        showToast("🪙", `+${fichasEarned} fichas`, won ? "vitória contabilizada" : "obrigado por jogar");
      }

      // ---- nível e conquistas ----
      const after = getStats(profileKey);
      const lvBefore = levelInfo(before.xp).level;
      const lvAfter = levelInfo(after.xp).level;
      if (lvAfter > lvBefore) {
        sfx.play("levelup");
        fireConfetti();
        showToast("🎉", `Nível ${lvAfter} alcançado`, levelInfo(after.xp).name);
      }
      const newly = checkUnlocked(after);
      if (newly.length > 0) {
        updateStats(profileKey, (st) => {
          st.unlocked = [...st.unlocked, ...newly];
        });
        sfx.play("unlock");
        fireConfetti();
        for (const id of newly) {
          const def = ACHIEVEMENTS.find((a) => a.id === id);
          if (def) showToast(def.icon, "Conquista desbloqueada", def.name);
        }
      }
    }

    prevRef.current = { len: state.log.length, flash: state.flash, phase: state.phase };
  }, [state, mode, myId, profileKey]);
}

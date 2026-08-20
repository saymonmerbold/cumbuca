/** Efeitos sonoros sintetizados com WebAudio — sem arquivos externos. */

import { getSettings } from "./settings";

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const AC = w.AudioContext ?? w.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type ToneOpts = {
  f: number;
  f2?: number;
  type?: OscillatorType;
  dur?: number;
  gain?: number;
  at?: number;
};

function tone({ f, f2, type = "sine", dur = 0.12, gain = 0.07, at = 0 }: ToneOpts) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(1, f), t0);
  if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function noise(dur = 0.3, gain = 0.12, at = 0) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + at;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buffer;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(g);
  g.connect(c.destination);
  src.start(t0);
}

export type SfxName =
  | "click"
  | "card"
  | "hit"
  | "shield"
  | "boom"
  | "zap"
  | "whoosh"
  | "ding"
  | "chime"
  | "win"
  | "lose"
  | "unlock"
  | "levelup";

export const sfx = {
  play(name: SfxName) {
    if (!getSettings().sound) return;
    try {
      switch (name) {
        case "click":
          tone({ f: 660, type: "square", dur: 0.06, gain: 0.04 });
          break;
        case "card":
          tone({ f: 230, f2: 150, type: "triangle", dur: 0.09, gain: 0.09 });
          break;
        case "hit":
          tone({ f: 190, f2: 70, type: "sawtooth", dur: 0.16, gain: 0.08 });
          noise(0.08, 0.05);
          break;
        case "shield":
          tone({ f: 1250, f2: 820, type: "sine", dur: 0.2, gain: 0.07 });
          tone({ f: 1870, f2: 1240, type: "sine", dur: 0.16, gain: 0.04, at: 0.02 });
          break;
        case "boom":
          tone({ f: 110, f2: 38, type: "sawtooth", dur: 0.42, gain: 0.14 });
          noise(0.32, 0.16);
          break;
        case "zap":
          tone({ f: 950, f2: 260, type: "square", dur: 0.14, gain: 0.05 });
          break;
        case "whoosh":
          tone({ f: 520, f2: 180, type: "sine", dur: 0.22, gain: 0.06 });
          noise(0.16, 0.03);
          break;
        case "ding":
          tone({ f: 1318, type: "sine", dur: 0.32, gain: 0.08 });
          tone({ f: 1975, type: "sine", dur: 0.24, gain: 0.04, at: 0.05 });
          break;
        case "chime":
          tone({ f: 880, type: "triangle", dur: 0.1, gain: 0.06 });
          tone({ f: 1174, type: "triangle", dur: 0.14, gain: 0.06, at: 0.07 });
          break;
        case "win":
          [523, 659, 784, 1046, 1318].forEach((f, i) =>
            tone({ f, type: "triangle", dur: 0.22, gain: 0.09, at: i * 0.11 }),
          );
          break;
        case "lose":
          tone({ f: 392, f2: 196, type: "triangle", dur: 0.4, gain: 0.08 });
          tone({ f: 294, f2: 147, type: "triangle", dur: 0.5, gain: 0.07, at: 0.18 });
          break;
        case "unlock":
          tone({ f: 880, type: "sine", dur: 0.12, gain: 0.08 });
          tone({ f: 1318, type: "sine", dur: 0.12, gain: 0.08, at: 0.09 });
          tone({ f: 1760, type: "sine", dur: 0.26, gain: 0.08, at: 0.18 });
          break;
        case "levelup":
          [659, 880, 1174, 1318].forEach((f, i) =>
            tone({ f, type: "square", dur: 0.12, gain: 0.05, at: i * 0.08 }),
          );
          break;
      }
    } catch {
      /* áudio indisponível */
    }
  },
};

/** Loja do VEXO: emojis para o chat e cosméticos comprados com fichas. */

import { updateStats, type Equipped, type PlayerStats } from "./stats";

export type ShopKind = "emoji" | "avatar" | "frame" | "back";

export type ShopItem = {
  id: string;
  kind: ShopKind;
  name: string;
  price: number;
  icon: string;
  desc: string;
  emojis?: string[];
  preview?: string;
};

/** Emojis de chat inclusos do dia 1. */
export const FREE_EMOJIS = ["👍", "😅", "😎", "🤔", "😭", "🎯", "🔥", "❤"];

export const SHOP: ShopItem[] = [
  // ---- packs de emoji para o chat ----
  {
    id: "emoji_arcade",
    kind: "emoji",
    name: "Pack Arcade",
    price: 40,
    icon: "🕹",
    desc: "Emojis retrô para provocar quem passou de 20.",
    emojis: ["🕹", "👾", "💥", "🏆", "⚡"],
  },
  {
    id: "emoji_naipe",
    kind: "emoji",
    name: "Pack Naipes",
    price: 30,
    icon: "♣",
    desc: "Naipes clássicos e a coroa da vitória.",
    emojis: ["♠", "♥", "♦", "♣", "🃏", "👑"],
  },
  {
    id: "emoji_reacao",
    kind: "emoji",
    name: "Pack Reações",
    price: 30,
    icon: "🤯",
    desc: "Reações fortes para viradas dramáticas.",
    emojis: ["🤯", "😂", "😱", "🙌", "🫡", "🥲"],
  },
  {
    id: "emoji_animal",
    kind: "emoji",
    name: "Pack Bichinhos",
    price: 60,
    icon: "🦊",
    desc: "Uma fauna inteira para reagir aos golpes.",
    emojis: ["🦊", "🐺", "🦁", "🐲", "🦉", "🐙"],
  },

  // ---- avatares premium ----
  { id: "av_king", kind: "avatar", name: "Coroa", price: 120, icon: "👑", desc: "Avatar de rei da mesa.", preview: "👑" },
  { id: "av_joker", kind: "avatar", name: "Coringa", price: 90, icon: "🃏", desc: "Avatar do imprevisível.", preview: "🃏" },
  { id: "av_dragon", kind: "avatar", name: "Dragão", price: 150, icon: "🐲", desc: "Avatar de fogo.", preview: "🐲" },
  { id: "av_ninja", kind: "avatar", name: "Ninja", price: 90, icon: "🥷", desc: "Silencioso e mortal.", preview: "🥷" },
  { id: "av_alien", kind: "avatar", name: "Alienígena", price: 100, icon: "👽", desc: "Estratégia de outro planeta.", preview: "👽" },

  // ---- molduras (aro colorido do avatar) ----
  {
    id: "fr_gold",
    kind: "frame",
    name: "Moldura Ouro",
    price: 80,
    icon: "🏵",
    desc: "Aro dourado brilhante ao redor do avatar.",
    preview: "🏵",
  },
  {
    id: "fr_neon",
    kind: "frame",
    name: "Moldura Neon",
    price: 90,
    icon: "💠",
    desc: "Aro ciano com brilho de fliperama.",
    preview: "💠",
  },
  {
    id: "fr_ruby",
    kind: "frame",
    name: "Moldura Rubi",
    price: 90,
    icon: "🔴",
    desc: "Aro vermelho vivo para os agressivos.",
    preview: "🔴",
  },
  {
    id: "fr_leaf",
    kind: "frame",
    name: "Moldura Esmeralda",
    price: 90,
    icon: "🟢",
    desc: "Aro verde para os pacientes.",
    preview: "🟢",
  },

  // ---- dorso da carta oculta ----
  { id: "bk_stars", kind: "back", name: "Dorso Estelar", price: 70, icon: "✦", desc: "Estrelas na carta virada.", preview: "✦" },
  { id: "bk_flame", kind: "back", name: "Dorso Chamas", price: 70, icon: "🔥", desc: "Fogo na carta virada.", preview: "🔥" },
  { id: "bk_wave", kind: "back", name: "Dorso Onda", price: 70, icon: "🌊", desc: "Ondas em azul profundo.", preview: "🌊" },
];

export function itemById(id: string): ShopItem | undefined {
  return SHOP.find((s) => s.id === id);
}

/** Emojis disponíveis no chat: os grátis + os desbloqueados na loja. */
export function chatEmojis(stats: PlayerStats): string[] {
  const extra: string[] = [];
  for (const id of stats.owned) {
    const item = itemById(id);
    if (item?.kind === "emoji" && item.emojis) extra.push(...item.emojis);
  }
  return [...FREE_EMOJIS, ...extra];
}

export type BuyResult = "ok" | "no_funds" | "owned" | "not_found";

export function buy(key: string, id: string): BuyResult {
  const item = itemById(id);
  if (!item) return "not_found";
  let result: BuyResult = "ok";
  updateStats(key, (s) => {
    if (s.owned.includes(id)) {
      result = "owned";
      return;
    }
    if (s.fichas < item.price) {
      result = "no_funds";
      return;
    }
    s.fichas -= item.price;
    s.owned = [...s.owned, id];
  });
  return result;
}

export function equip(key: string, id: string) {
  const item = itemById(id);
  if (!item) return;
  updateStats(key, (s) => {
    if (!s.owned.includes(id)) return;
    if (item.kind === "avatar" || item.kind === "frame" || item.kind === "back") {
      const slot = item.kind as keyof Equipped;
      s.equipped = { ...s.equipped, [slot]: id };
    }
  });
}

export function unequip(key: string, slot: keyof Equipped) {
  updateStats(key, (s) => {
    const next: Equipped = { ...s.equipped };
    delete next[slot];
    s.equipped = next;
  });
}

/** Valor cosmético para renderizar dorso/moldura. */
export function frameStyle(id?: string): string {
  switch (id) {
    case "fr_gold":
      return "ring-2 ring-[oklch(0.85_0.13_88)] shadow-[0_0_14px_oklch(0.85_0.13_88_/_0.55)]";
    case "fr_neon":
      return "ring-2 ring-[oklch(0.78_0.14_215)] shadow-[0_0_14px_oklch(0.78_0.14_215_/_0.55)]";
    case "fr_ruby":
      return "ring-2 ring-[oklch(0.6_0.2_25)] shadow-[0_0_14px_oklch(0.6_0.2_25_/_0.55)]";
    case "fr_leaf":
      return "ring-2 ring-[oklch(0.7_0.16_150)] shadow-[0_0_14px_oklch(0.7_0.16_150_/_0.5)]";
    default:
      return "";
  }
}

export function backMark(id?: string): string {
  switch (id) {
    case "bk_stars":
      return "✦";
    case "bk_flame":
      return "🔥";
    case "bk_wave":
      return "🌊";
    default:
      return "♠";
  }
}

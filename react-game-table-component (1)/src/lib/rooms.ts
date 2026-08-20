/**
 * Salas do modo online com sincronização em tempo real entre abas/janelas
 * deste navegador (BroadcastChannel + localStorage). Sem servidor externo.
 */

import type { GameState } from "./engine";

export type OnlineSeat = { name: string; avatar: string };

export type RoomData = {
  code: string;
  host_name: string;
  seats: OnlineSeat[];
  state: GameState | null;
  status: "lobby" | "playing" | "finished";
  difficulty: string;
  updated_at: string;
};

const KEY = "vexo_rooms_v1";
const CHANNEL = "vexo-rooms-sync";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomCode(): string {
  return Array.from(
    { length: 5 },
    () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)],
  ).join("");
}

function makeChannel(): BroadcastChannel | null {
  try {
    return new BroadcastChannel(CHANNEL);
  } catch {
    return null;
  }
}

function loadAll(): Record<string, RoomData> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, RoomData>;
  } catch {
    return {};
  }
}

function persist(rooms: Record<string, RoomData>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(rooms));
  } catch {
    /* armazenamento cheio/indisponível — segue apenas via canal */
  }
}

export function getRoom(code: string): RoomData | null {
  return loadAll()[code.toUpperCase()] ?? null;
}

export function saveRoom(room: RoomData) {
  const all = loadAll();
  all[room.code] = room;
  persist(all);
  makeChannel()?.postMessage({ code: room.code });
}

/** Assina atualizações da sala. Devolve a função de cancelamento. */
export function subscribeRoom(code: string, cb: (room: RoomData | null) => void): () => void {
  const channel = makeChannel();
  const onMsg = (e: MessageEvent) => {
    if ((e.data as { code?: string } | null)?.code === code) cb(getRoom(code));
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb(getRoom(code));
  };
  channel?.addEventListener("message", onMsg);
  window.addEventListener("storage", onStorage);
  return () => {
    channel?.removeEventListener("message", onMsg);
    channel?.close();
    window.removeEventListener("storage", onStorage);
  };
}

/** Mini barramento de eventos para efeitos globais (toasts e confete). */

export type ToastData = { icon: string; title: string; sub?: string };

type Handler = (data: unknown) => void;

const handlers = new Map<string, Set<Handler>>();

export function on(event: string, handler: Handler): () => void {
  let set = handlers.get(event);
  if (!set) {
    set = new Set();
    handlers.set(event, set);
  }
  set.add(handler);
  return () => {
    set?.delete(handler);
  };
}

export function emit(event: string, data?: unknown) {
  handlers.get(event)?.forEach((h) => h(data));
}

export function showToast(icon: string, title: string, sub?: string) {
  emit("toast", { icon, title, sub } satisfies ToastData);
}

export function fireConfetti() {
  emit("confetti");
}

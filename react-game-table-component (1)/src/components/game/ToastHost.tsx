import { useEffect, useState } from "react";
import { on, type ToastData } from "@/lib/bus";

type Item = ToastData & { id: number };

export function ToastHost() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(
    () =>
      on("toast", (data) => {
        const item = { ...(data as ToastData), id: Date.now() + Math.random() };
        setItems((prev) => [...prev.slice(-2), item]);
        setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== item.id)), 3300);
      }),
    [],
  );

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      {items.map((t) => (
        <div key={t.id} className="toast-card">
          <span className="text-xl" aria-hidden="true">
            {t.icon}
          </span>
          <span className="leading-tight">
            <span className="font-display block text-[10px] uppercase text-gold">{t.title}</span>
            <span className="block text-sm font-bold text-hud-ink">{t.sub}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

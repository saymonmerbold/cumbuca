import { useMemo, useState } from "react";
import { getStats, statsKey } from "@/lib/stats";
import {
  buy,
  equip,
  frameStyle,
  SHOP,
  unequip,
  type ShopItem,
  type ShopKind,
} from "@/lib/shop";
import { sfx } from "@/lib/sounds";
import { showToast } from "@/lib/bus";
import type { Profile } from "@/components/game/LoginScreen";

type Tab = "todos" | ShopKind | "meus";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "todos", label: "Vitrine", icon: "🛒" },
  { id: "emoji", label: "Emojis", icon: "💬" },
  { id: "avatar", label: "Avatares", icon: "🎭" },
  { id: "frame", label: "Molduras", icon: "🏵" },
  { id: "back", label: "Dorsos", icon: "🂠" },
  { id: "meus", label: "Meus itens", icon: "🎒" },
];

const KIND_LABEL: Record<ShopKind, string> = {
  emoji: "Pack de emojis",
  avatar: "Avatar",
  frame: "Moldura",
  back: "Dorso",
};

const KIND_HINT: Record<ShopKind, string> = {
  emoji: "Novos emojis liberados no chat da mesa.",
  avatar: "Novo rosto para a sua ficha (equipe para usar).",
  frame: "Aro colorido em volta do avatar.",
  back: "Muda a marca da carta virada para baixo.",
};

const FEATURED_ID = "emoji_arcade";
const POPULAR_IDS = new Set(["av_king", "fr_gold", "emoji_naipe", "bk_stars"]);
const NEW_IDS = new Set(["av_dragon", "emoji_animal", "fr_neon"]);

export function ShopScreen({ profile, onLeave }: { profile: Profile; onLeave: () => void }) {
  const key = statsKey(profile);
  const [version, setVersion] = useState(0);
  const [tab, setTab] = useState<Tab>("todos");
  const stats = useMemo(() => getStats(key), [key, version]);

  const featured = SHOP.find((s) => s.id === FEATURED_ID);
  const myOwned = SHOP.filter((s) => stats.owned.includes(s.id));

  const items =
    tab === "todos"
      ? SHOP
      : tab === "meus"
        ? myOwned
        : SHOP.filter((s) => s.kind === tab);

  function handleBuy(item: ShopItem) {
    const r = buy(key, item.id);
    if (r === "ok") {
      sfx.play("unlock");
      showToast("🪙", "Compra concluída", `${item.name} desbloqueado`);
      setVersion((v) => v + 1);
    } else if (r === "no_funds") {
      sfx.play("lose");
      showToast("💤", "Fichas insuficientes", `Faltam ${item.price - stats.fichas} fichas`);
    } else if (r === "owned") {
      showToast("✓", "Você já tem isso", item.name);
    }
  }

  function handleEquip(item: ShopItem) {
    if (item.kind === "emoji") return;
    const slot = item.kind;
    const already = stats.equipped[slot] === item.id;
    if (already) unequip(key, slot);
    else equip(key, item.id);
    sfx.play("chime");
    setVersion((v) => v + 1);
  }

  return (
    <div key={version} className="flex flex-col gap-3">
      {/* ---------- FACHADA DA LOJA ---------- */}
      <header className="shop-storefront">
        <div className="shop-storefront-glow" aria-hidden="true" />
        <div className="shop-storefront-strip" aria-hidden="true">
          <span>♠</span><span>★</span><span>♥</span><span>★</span><span>♦</span>
          <span>★</span><span>♣</span><span>★</span><span>♠</span>
        </div>
        <div className="shop-storefront-body">
          <span className="shop-storefront-kicker">Loja Oficial · VEXO</span>
          <h1 className="shop-storefront-title">EMPÓRIO DAS FICHAS</h1>
          <p className="shop-storefront-sub">Emojis, avatares e cosméticos para exibir na mesa.</p>
        </div>
        <div className="shop-wallet">
          <span className="shop-wallet-coin" aria-hidden="true">🪙</span>
          <div className="shop-wallet-body">
            <span className="shop-wallet-label">Seu saldo</span>
            <strong className="shop-wallet-value">
              {stats.fichas}
              <small>fichas</small>
            </strong>
          </div>
          <button
            onClick={onLeave}
            className="btn-chunky hud-slot ml-2 px-3 py-1.5 text-[11px] uppercase active:btn-chunky-press"
          >
            ← Menu
          </button>
        </div>
      </header>

      {/* ---------- BANNER DESTAQUE ---------- */}
      {featured && !stats.owned.includes(featured.id) && (
        <button
          onClick={() => {
            setTab("emoji");
            handleBuy(featured);
          }}
          className="shop-featured group"
          aria-label={`Destaque: ${featured.name}`}
        >
          <span className="shop-featured-tag">🔥 Destaque</span>
          <div className="shop-featured-content">
            <span className="shop-featured-emoji" aria-hidden="true">
              {featured.icon}
            </span>
            <div className="min-w-0 text-left">
              <p className="shop-featured-eyebrow">Pack de emojis</p>
              <h2 className="shop-featured-title">{featured.name}</h2>
              <p className="shop-featured-desc">{featured.desc}</p>
            </div>
          </div>
          <div className="shop-featured-cta">
            <span className="shop-featured-price">🪙 {featured.price}</span>
            <span className="shop-featured-btn">Comprar agora →</span>
          </div>
        </button>
      )}

      {/* ---------- ABAS ---------- */}
      <nav aria-label="Categorias" className="shop-tabs">
        {TABS.map((t) => {
          const active = tab === t.id;
          const showCount = t.id === "meus" && myOwned.length > 0;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={active}
              className={`shop-tab ${active ? "shop-tab-on" : ""}`}
            >
              <span aria-hidden="true">{t.icon}</span>
              <span>{t.label}</span>
              {showCount && <span className="shop-tab-count">{myOwned.length}</span>}
            </button>
          );
        })}
      </nav>

      {/* ---------- PRATELEIRAS ---------- */}
      {tab === "todos" ? (
        <ShelvesByCategory
          stats={stats}
          onBuy={handleBuy}
          onEquip={handleEquip}
        />
      ) : items.length === 0 ? (
        <EmptyShelf
          message={
            tab === "meus"
              ? "Você ainda não comprou nada. Volte à Vitrine e escolha o primeiro item!"
              : "Nada por aqui — tente outra categoria."
          }
          onBrowse={() => setTab("todos")}
        />
      ) : (
        <ProductGrid
          items={items}
          stats={stats}
          onBuy={handleBuy}
          onEquip={handleEquip}
        />
      )}

      <p className="shop-tip">
        🪙 Ganhe fichas jogando: <strong>+25</strong> por vitória em 20 exatos ·{" "}
        <strong>+15</strong> por vitória normal · <strong>+5</strong> só por terminar a partida.
      </p>
    </div>
  );
}

function ShelvesByCategory({
  stats,
  onBuy,
  onEquip,
}: {
  stats: ReturnType<typeof getStats>;
  onBuy: (i: ShopItem) => void;
  onEquip: (i: ShopItem) => void;
}) {
  const groups: { kind: ShopKind; label: string; icon: string }[] = [
    { kind: "emoji", label: "Packs de emojis", icon: "💬" },
    { kind: "avatar", label: "Avatares premium", icon: "🎭" },
    { kind: "frame", label: "Molduras", icon: "🏵" },
    { kind: "back", label: "Dorsos de carta", icon: "🂠" },
  ];
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => (
        <section key={g.kind} className="shop-shelf">
          <header className="shop-shelf-head">
            <span className="shop-shelf-icon" aria-hidden="true">
              {g.icon}
            </span>
            <div className="min-w-0">
              <h2 className="shop-shelf-title">{g.label}</h2>
              <p className="shop-shelf-sub">{KIND_HINT[g.kind]}</p>
            </div>
          </header>
          <div className="shop-shelf-rail">
            <ProductGrid
              items={SHOP.filter((s) => s.kind === g.kind)}
              stats={stats}
              onBuy={onBuy}
              onEquip={onEquip}
            />
          </div>
        </section>
      ))}
    </div>
  );
}

function ProductGrid({
  items,
  stats,
  onBuy,
  onEquip,
}: {
  items: ShopItem[];
  stats: ReturnType<typeof getStats>;
  onBuy: (i: ShopItem) => void;
  onEquip: (i: ShopItem) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((it) => (
        <ProductCard
          key={it.id}
          item={it}
          owned={stats.owned.includes(it.id)}
          equipped={
            (it.kind === "avatar" || it.kind === "frame" || it.kind === "back") &&
            stats.equipped[it.kind] === it.id
          }
          canAfford={stats.fichas >= it.price}
          missing={Math.max(0, it.price - stats.fichas)}
          onBuy={() => onBuy(it)}
          onEquip={() => onEquip(it)}
        />
      ))}
    </div>
  );
}

function ProductCard({
  item,
  owned,
  equipped,
  canAfford,
  missing,
  onBuy,
  onEquip,
}: {
  item: ShopItem;
  owned: boolean;
  equipped: boolean;
  canAfford: boolean;
  missing: number;
  onBuy: () => void;
  onEquip: () => void;
}) {
  const ribbon = equipped ? "equipado" : NEW_IDS.has(item.id) ? "novo" : POPULAR_IDS.has(item.id) ? "popular" : null;

  return (
    <article className={`shop-card ${equipped ? "shop-card-equipped" : ""} ${owned && !equipped ? "shop-card-owned" : ""}`}>
      {ribbon && (
        <span className={`shop-ribbon shop-ribbon-${ribbon}`} aria-hidden="true">
          {ribbon === "equipado" ? "★ EQUIPADO" : ribbon === "novo" ? "NOVO" : "POPULAR"}
        </span>
      )}
      <div className={`shop-card-preview shop-preview-${item.kind}`}>
        <span className={`shop-preview-emoji ${item.kind === "frame" ? frameStyle(item.id) : ""}`} aria-hidden="true">
          {item.preview ?? item.icon}
        </span>
        {item.kind === "emoji" && item.emojis && (
          <div className="shop-preview-strip" aria-hidden="true">
            {item.emojis.slice(0, 4).map((e, i) => (
              <span key={i}>{e}</span>
            ))}
            {item.emojis.length > 4 && <span className="opacity-70">+{item.emojis.length - 4}</span>}
          </div>
        )}
      </div>

      <div className="shop-card-body">
        <span className="shop-card-kind">{KIND_LABEL[item.kind]}</span>
        <h3 className="shop-card-title">{item.name}</h3>
        <p className="shop-card-desc">{item.desc}</p>
      </div>

      <footer className="shop-card-foot">
        {!owned ? (
          <>
            <span className={`shop-card-price ${canAfford ? "" : "shop-card-price-low"}`}>
              🪙 {item.price}
            </span>
            <button
              onClick={onBuy}
              disabled={!canAfford}
              className={`shop-card-buy ${canAfford ? "shop-card-buy-on" : ""}`}
            >
              {canAfford ? "Comprar" : `Faltam ${missing} 🪙`}
            </button>
          </>
        ) : item.kind === "emoji" ? (
          <span className="shop-card-owned-tag">💬 no seu chat</span>
        ) : (
          <button
            onClick={onEquip}
            className={`shop-card-equip ${equipped ? "shop-card-equip-off" : ""}`}
          >
            {equipped ? "Desequipar" : "Equipar"}
          </button>
        )}
      </footer>
    </article>
  );
}

function EmptyShelf({ message, onBrowse }: { message: string; onBrowse: () => void }) {
  return (
    <div className="shop-empty">
      <span className="shop-empty-icon" aria-hidden="true">🛍</span>
      <p className="shop-empty-text">{message}</p>
      <button onClick={onBrowse} className="btn-chunky chip-blue px-4 py-2 text-xs uppercase">
        Explorar vitrine
      </button>
    </div>
  );
}

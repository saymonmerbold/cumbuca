import { SPECIALS, type Card } from "@/lib/vinte";
import { getSettings } from "@/lib/settings";

export function PointCard({
  card,
  as = "span",
  className = "",
  disabled,
  onClick,
  faceDown = false,
  badge,
  backMark,
}: {
  card?: Card;
  as?: "span" | "button";
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
  faceDown?: boolean;
  badge?: string | undefined;
  backMark?: string;
}) {
  if (faceDown || !card) {
    return (
      <span
        className={`playing-card card-back ${className}`}
        aria-label="Carta oculta"
        role="img"
        data-back-mark={backMark ?? undefined}
      >
        {badge && <span className="card-badge">{badge}</span>}
      </span>
    );
  }

  const special = card.special ? SPECIALS[card.special] : null;
  const tone = special ? "card-special" : card.value > 0 ? "card-pos" : "card-neg";
  const text = special ? special.short : card.value > 0 ? `+${card.value}` : String(card.value);
  const label = special ? `Carta especial ${special.name}` : `Carta de ${text} pontos`;
  const letter = special ? "E" : card.value > 0 ? "P" : "N";
  const turbo = !special && Math.abs(card.value) >= 10;
  const bigDigits = !special && text.replace(/[+−-]/g, "").length >= 2;
  const turboClass = turbo ? "card-turbo" : "";
  const digitClass = bigDigits ? "card-pip-tight" : "";

  const content = special ? (
    <>
      <span className="card-pip text-2xl">{special.icon}</span>
      <span className="card-special-text">{special.short}</span>
    </>
  ) : (
    <>
      <span className="card-corner">{text}</span>
      <span className={`card-pip ${digitClass}`}>{text}</span>
      <span className="card-corner-br">{text}</span>
    </>
  );

  const cls = `playing-card ${tone} ${turboClass} ${className}`;

  if (as === "button") {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={cls}
        aria-label={label}
        title={special ? special.desc : label}
      >
        {content}
        {getSettings().suitLetters && <span className="card-letter">{letter}</span>}
        {badge && <span className="card-badge">{badge}</span>}
      </button>
    );
  }

  return (
    <span className={cls} role="img" aria-label={label} title={special ? special.desc : label}>
      {content}
      {getSettings().suitLetters && <span className="card-letter">{letter}</span>}
      {badge && <span className="card-badge">{badge}</span>}
    </span>
  );
}

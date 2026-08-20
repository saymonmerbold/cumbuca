import { useState, type FormEvent } from "react";

const AVATARS = ["♠", "♥", "♦", "♣", "🃏", "👑"];

export type Profile = {
  name: string;
  avatar: string;
  age: number | null;
  email: string;
  nickname: string;
};

export function LoginScreen({ onLogin }: { onLogin: (profile: Profile) => void }) {
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0] as string);
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (clean.length < 2) {
      setError("Escreva um nome com pelo menos 2 letras.");
      return;
    }
    const ageNum = age.trim() ? Number(age) : null;
    if (ageNum !== null && (!Number.isFinite(ageNum) || ageNum < 3 || ageNum > 120)) {
      setError("Informe uma idade entre 3 e 120 (ou deixe em branco).");
      return;
    }
    const mail = email.trim();
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setError("E-mail inválido. Ex.: nome@gmail.com");
      return;
    }
    onLogin({
      name: clean.slice(0, 16),
      avatar,
      age: ageNum,
      email: mail.slice(0, 120),
      nickname: nickname.trim().slice(0, 16),
    });
  }

  const field =
    "hud-slot mt-1.5 w-full px-3 py-2.5 font-body text-base text-hud-ink outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
      <header className="text-center">
        <p className="font-display text-[10px] uppercase text-chip">♠ ♥ mesa aberta ♦ ♣</p>
        <h1 className="title-arcade mt-2 text-4xl">VEXO</h1>
        <p className="mt-2 text-xs uppercase tracking-widest text-muted-foreground">
          Perfil salvo neste aparelho
        </p>
      </header>

      <form onSubmit={submit} className="hud-panel flex flex-col gap-4 p-4">
        <div>
          <label htmlFor="player-name" className="hud-label">
            Nome completo
          </label>
          <input
            id="player-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            autoComplete="name"
            placeholder="Ex.: Ana Souza"
            className={field}
          />
        </div>

        <div>
          <label htmlFor="player-nick" className="hud-label">
            Apelido na mesa (opcional)
          </label>
          <input
            id="player-nick"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            autoComplete="nickname"
            placeholder="Ex.: Aninha"
            className={field}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="player-age" className="hud-label">
              Idade
            </label>
            <input
              id="player-age"
              value={age}
              onChange={(e) => {
                setAge(e.target.value.replace(/\D/g, "").slice(0, 3));
                setError("");
              }}
              inputMode="numeric"
              placeholder="Ex.: 15"
              className={field}
            />
          </div>
          <div>
            <label htmlFor="player-email" className="hud-label">
              E-mail
            </label>
            <input
              id="player-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              autoComplete="email"
              placeholder="nome@gmail.com"
              className={field}
            />
          </div>
        </div>

        <fieldset>
          <legend className="hud-label">Escolha sua ficha</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={avatar === a}
                aria-label={`Ficha ${a}`}
                onClick={() => setAvatar(a)}
                className={`btn-chunky h-11 w-11 text-xl ${
                  avatar === a ? "chip-red ring-3 ring-gold" : "hud-slot"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn-chunky bg-gold py-3 text-lg text-[oklch(0.2_0.03_255)] active:btn-chunky-press"
        >
          Entrar
        </button>
      </form>
    </div>
  );
}

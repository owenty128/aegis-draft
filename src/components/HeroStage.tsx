import { useEffect, useMemo, useState } from 'react';
import type { HeroRecord, PrimaryAttr, Role } from '../types/dota';

const ATTR_RU: Record<PrimaryAttr, string> = {
  str: 'СИЛА',
  agi: 'ЛОВКОСТЬ',
  int: 'ИНТЕЛЛЕКТ',
  all: 'УНИВЕРСАЛ',
};

const ROLE_RU: Record<Role, string> = {
  1: 'КЕРРИ',
  2: 'МИД',
  3: 'ОФФЛЕЙН',
  4: 'САППОРТ 4',
  5: 'САППОРТ 5',
};

interface HeroStageProps {
  hero: HeroRecord;
  role: Role;
  advantage: number;
  onSelectRole: (role: Role) => void;
  onLockToDraft?: () => void;
  canLockToDraft: boolean;
}

export function HeroStage({
  hero,
  role,
  advantage,
  onSelectRole,
  onLockToDraft,
  canLockToDraft,
}: HeroStageProps) {
  const candidates = useMemo(() => {
    const vertUrl = `https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/${hero.slug}_vert.jpg`;
    return [vertUrl, hero.portraitUrl].filter(Boolean);
  }, [hero.slug, hero.portraitUrl]);

  const [srcIndex, setSrcIndex] = useState(0);

  useEffect(() => {
    setSrcIndex(0);
  }, [hero.slug, hero.portraitUrl]);

  const currentSrc = candidates[srcIndex] ?? null;

  return (
    <div className="hero-void-stage h-72 sm:h-80 w-full flex flex-col justify-end p-gutter-md border border-outline-variant/40 crt-enter">
      <div className="hero-scan-beam" />
      {currentSrc ? (
        <img
          src={currentSrc}
          alt={hero.name}
          onError={() => setSrcIndex((i) => i + 1)}
          className="absolute inset-0 w-full h-full object-cover object-[50%_20%]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-dim">
          <span className="font-display text-6xl text-primary/15 tracking-widest uppercase">
            {hero.name.slice(0, 3)}
          </span>
        </div>
      )}

      <div className="relative z-10 flex flex-col gap-gutter-xs">
        <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-primary border border-primary/50 px-gutter-sm py-gutter-xs rounded-DEFAULT bg-surface-dim/80">
              {ROLE_RU[role]} • {ATTR_RU[hero.attr]}
            </span>
            <span className="font-mono text-mono-md text-primary tabular-nums phosphor-glow">
              {advantage >= 0 ? `+${advantage}%` : `${advantage}%`} ADV
            </span>
          </div>
          {canLockToDraft && onLockToDraft && (
            <button
              type="button"
              onClick={onLockToDraft}
              className="crt-ghost px-gutter-sm py-gutter-xs rounded-DEFAULT bg-surface-dim/80 font-mono text-mono-sm text-primary"
            >
              + В пик
            </button>
          )}
        </div>

        <h1 className="font-display text-display-lg text-primary phosphor-glow tracking-wider uppercase">
          {hero.name}
        </h1>

        {hero.roles.length > 1 && (
          <div className="flex items-center gap-1 pt-0.5">
            {hero.roles.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onSelectRole(r)}
                className={`px-2 py-0.5 font-mono text-[11px] border transition-colors ${
                  r === role
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-dim/80 text-on-surface-variant hover:text-primary'
                }`}
              >
                Pos {r}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
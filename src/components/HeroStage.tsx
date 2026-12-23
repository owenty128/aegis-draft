import { useState } from 'react';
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
}

export function HeroStage({ hero, role, advantage }: HeroStageProps) {
  const [imgBroken, setImgBroken] = useState(false);

  return (
    <div className="hero-void-stage h-72 sm:h-80 w-full flex flex-col justify-end p-gutter-md border border-outline-variant/40">
      {!imgBroken ? (
        <img
          src={hero.portraitUrl}
          alt={hero.name}
          onError={() => setImgBroken(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-dim">
          <span className="font-display text-6xl text-primary/15 tracking-widest uppercase">
            {hero.name.slice(0, 3)}
          </span>
        </div>
      )}

      <div className="relative z-10 flex flex-col gap-gutter-xs">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-mono text-mono-sm text-primary border border-primary/50 px-gutter-sm py-gutter-xs rounded-DEFAULT bg-surface-dim/80">
            {ROLE_RU[role]} • {ATTR_RU[hero.attr]}
          </span>
          <span className="font-mono text-mono-md text-primary tabular-nums phosphor-glow">
            {advantage >= 0 ? `+${advantage}%` : `${advantage}%`} ADV
          </span>
        </div>
        <h1 className="font-display text-display-lg text-primary phosphor-glow tracking-wider uppercase">
          {hero.name}
        </h1>
      </div>
    </div>
  );
}
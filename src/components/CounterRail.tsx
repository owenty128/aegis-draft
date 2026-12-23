import type { ScoredCandidate } from '../engine/draftScorer';
import type { Role } from '../types/dota';

interface CounterRailProps {
  candidates: ScoredCandidate[];
  selectedSlug: string;
  roleFilter: Role | 'all';
  onRoleChange: (role: Role | 'all') => void;
  onSelectHero: (slug: string) => void;
}

const ROLE_TABS: { value: Role | 'all'; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 1, label: 'Pos 1' },
  { value: 2, label: 'Мид' },
  { value: 3, label: 'Pos 3' },
  { value: 4, label: 'Pos 4' },
  { value: 5, label: 'Pos 5' },
];

export function CounterRail({
  candidates,
  selectedSlug,
  roleFilter,
  onRoleChange,
  onSelectHero,
}: CounterRailProps) {
  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-gutter-xs border-b border-outline-variant pb-gutter-sm">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase tracking-wider">
          ТОП КОНТРПИКОВ
        </span>
        <div className="flex items-center gap-gutter-xs">
          {ROLE_TABS.map((tab) => {
            const active = roleFilter === tab.value;
            return (
              <button
                key={String(tab.value)}
                type="button"
                onClick={() => onRoleChange(tab.value)}
                className={
                  active
                    ? 'px-gutter-sm py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-sm'
                    : 'px-gutter-sm py-gutter-xs rounded-full text-on-surface-variant hover:text-primary font-label text-label-sm transition-colors'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-outline-variant border-b border-outline-variant">
        {candidates.slice(0, 6).map((c, idx) => {
          const active = c.hero.slug === selectedSlug;
          return (
            <button
              key={c.hero.slug}
              type="button"
              onClick={() => onSelectHero(c.hero.slug)}
              className="w-full py-gutter-sm flex items-center justify-between gap-gutter-md text-left group"
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span className={`font-mono text-mono-md tabular-nums w-6 ${active ? 'text-primary phosphor-glow' : 'text-on-surface-variant'}`}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className={`scanline-thumb w-10 h-7 rounded-DEFAULT shrink-0 border ${active ? 'border-primary/70' : 'border-outline-variant'}`}>
                  <img src={c.hero.portraitUrl} alt={c.hero.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                </div>
                <span className={`font-headline text-headline-md truncate ${active ? 'text-primary phosphor-glow' : 'text-on-surface-variant group-hover:text-primary'}`}>
                  {c.hero.name}
                </span>
              </div>
              <span className={`font-mono text-mono-sm tabular-nums shrink-0 ${active ? 'text-primary' : 'text-on-surface-variant'}`}>
                {c.advantage >= 0 ? `+${c.advantage}%` : `${c.advantage}%`} / {c.projectedWinrate}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
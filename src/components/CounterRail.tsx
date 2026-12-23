import { useState } from 'react';
import type { ScoredCandidate } from '../engine/draftScorer';
import type { CounterSort, Role } from '../types/dota';

interface CounterRailProps {
  candidates: ScoredCandidate[];
  selectedSlug: string;
  roleFilter: Role | 'all';
  sortBy: CounterSort;
  onRoleChange: (role: Role | 'all') => void;
  onSortChange: (sort: CounterSort) => void;
  onSelectHero: (slug: string) => void;
}

const ROLE_TABS: { value: Role | 'all'; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 1, label: 'P1' },
  { value: 2, label: 'Мид' },
  { value: 3, label: 'P3' },
  { value: 4, label: 'P4' },
  { value: 5, label: 'P5' },
];

const SORT_TABS: { value: CounterSort; label: string }[] = [
  { value: 'advantage', label: 'Контр' },
  { value: 'winrate', label: 'Винрейт' },
  { value: 'synergy', label: 'Синергия' },
];

export function CounterRail({
  candidates,
  selectedSlug,
  roleFilter,
  sortBy,
  onRoleChange,
  onSortChange,
  onSelectHero,
}: CounterRailProps) {
  const [search, setSearch] = useState('');

  const visible = candidates
    .filter((c) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return c.hero.name.toLowerCase().includes(q) || c.hero.slug.includes(q);
    })
    .slice(0, search.trim() ? 10 : 7);

  return (
    <div className="flex flex-col gap-gutter-xs crt-stagger-1">
      <div className="flex flex-wrap items-center justify-between gap-gutter-xs border-b border-outline-variant pb-gutter-sm">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase tracking-wider">
          ТОП КОНТРПИКОВ
        </span>
        <div className="flex items-center gap-1">
          {ROLE_TABS.map((tab) => {
            const active = roleFilter === tab.value;
            return (
              <button
                key={String(tab.value)}
                type="button"
                onClick={() => onRoleChange(tab.value)}
                className={
                  active
                    ? 'px-gutter-sm py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-sm transition-colors'
                    : 'px-gutter-sm py-gutter-xs rounded-full text-on-surface-variant hover:text-primary font-label text-label-sm transition-colors'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-gutter-xs pt-gutter-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Быстрый фильтр из 128 героев..."
          className="flex-1 bg-surface-dim border border-outline-variant text-primary font-mono text-mono-sm px-gutter-sm py-1 focus:border-primary focus:ring-0"
        />
        <div className="flex items-center border border-outline-variant">
          {SORT_TABS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => onSortChange(s.value)}
              className={`px-2 py-1 font-mono text-[11px] transition-colors ${
                sortBy === s.value ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-outline-variant border-b border-outline-variant">
        {visible.map((c, idx) => {
          const active = c.hero.slug === selectedSlug;
          return (
            <button
              key={c.hero.slug}
              type="button"
              onClick={() => onSelectHero(c.hero.slug)}
              className={`w-full py-gutter-sm pl-2 flex items-center justify-between gap-gutter-md text-left group border-l-2 transition-all duration-150 ${
                active
                  ? 'border-primary bg-surface-container/40'
                  : 'border-transparent hover:border-outline hover:pl-3'
              }`}
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span className={`font-mono text-mono-md tabular-nums w-6 ${active ? 'text-primary phosphor-glow' : 'text-on-surface-variant'}`}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className={`scanline-thumb w-10 h-7 rounded-DEFAULT shrink-0 border ${active ? 'border-primary/70' : 'border-outline-variant'}`}>
                  <img src={c.hero.portraitUrl} alt={c.hero.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                </div>
                <span className={`font-headline text-headline-md truncate transition-colors ${active ? 'text-primary phosphor-glow' : 'text-on-surface-variant group-hover:text-primary'}`}>
                  {c.hero.name}
                </span>
              </div>
              <span className={`font-mono text-mono-sm tabular-nums shrink-0 pr-1 ${active ? 'text-primary' : 'text-on-surface-variant'}`}>
                {c.advantage >= 0 ? `+${c.advantage}%` : `${c.advantage}%`} / {c.projectedWinrate}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
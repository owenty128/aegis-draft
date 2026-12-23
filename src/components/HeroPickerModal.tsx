import { useEffect, useState } from 'react';
import type { HeroRecord, PrimaryAttr, Role } from '../types/dota';

interface HeroPickerModalProps {
  heroes: HeroRecord[];
  takenSlugs: Set<string>;
  onSelect: (slug: string | null) => void;
  onClose: () => void;
}

const ATTRS: { value: PrimaryAttr | 'all'; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'str', label: 'STR' },
  { value: 'agi', label: 'AGI' },
  { value: 'int', label: 'INT' },
  { value: 'all', label: 'UNI' },
];

export function HeroPickerModal({ heroes, takenSlugs, onSelect, onClose }: HeroPickerModalProps) {
  const [query, setQuery] = useState('');
  const [attrFilter, setAttrFilter] = useState<'any' | PrimaryAttr>('any');
  const [roleFilter, setRoleFilter] = useState<'any' | Role>('any');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = heroes
    .filter((h) => {
      const q = query.trim().toLowerCase();
      if (q && !h.name.toLowerCase().includes(q) && !h.slug.includes(q)) return false;
      if (attrFilter !== 'any' && h.attr !== attrFilter) return false;
      if (roleFilter !== 'any' && !h.roles.includes(roleFilter)) return false;
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="fixed inset-0 z-50 bg-surface-dim/85 backdrop-blur-sm flex items-center justify-center p-gutter-md" onClick={onClose}>
      <div
        className="w-full max-w-3xl bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md max-h-[85vh] crt-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
          <span className="font-display text-headline-md text-primary tracking-wider">ВЫБОР ГЕРОЯ // 7.42a ({filtered.length})</span>
          <div className="flex items-center gap-gutter-sm">
            <button type="button" onClick={() => onSelect(null)} className="crt-ghost px-gutter-sm py-gutter-xs rounded-DEFAULT font-mono text-mono-sm text-on-surface-variant hover:text-primary">
              Оставить пустым
            </button>
            <button type="button" onClick={onClose} className="font-mono text-mono-md text-on-surface-variant hover:text-primary px-gutter-xs">✕</button>
          </div>
        </div>

        <input
          autoFocus
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск героя (Grimstroke, Void Spirit, Bex, Axe...)"
          className="bg-surface-dim border border-outline-variant text-primary font-mono text-mono-md px-gutter-md py-gutter-sm focus:border-primary focus:ring-0"
        />

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-1">
            {ATTRS.map((a) => {
              const keyVal = a.label === 'Все' ? 'any' : a.value;
              const active = attrFilter === keyVal;
              return (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => setAttrFilter(keyVal)}
                  className={`px-2 py-0.5 font-mono text-mono-sm border ${active ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant text-on-surface-variant hover:text-primary'}`}
                >
                  {a.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1">
            {(['any', 1, 2, 3, 4, 5] as const).map((r) => (
              <button
                key={String(r)}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-2 py-0.5 font-mono text-mono-sm border ${roleFilter === r ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant text-on-surface-variant hover:text-primary'}`}
              >
                {r === 'any' ? 'Все роли' : `P${r}`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-gutter-sm overflow-y-auto pr-gutter-xs">
          {filtered.map((hero) => {
            const isTaken = takenSlugs.has(hero.slug);
            return (
              <button
                key={hero.slug}
                type="button"
                disabled={isTaken}
                onClick={() => onSelect(hero.slug)}
                className={`flex items-center gap-gutter-sm p-gutter-sm border text-left transition-colors ${
                  isTaken
                    ? 'border-outline-variant/40 opacity-35 cursor-not-allowed'
                    : 'border-outline-variant hover:border-primary bg-surface-dim/70'
                }`}
              >
                <div className="scanline-thumb w-10 h-7 rounded-DEFAULT shrink-0 border border-outline-variant">
                  <img src={hero.portraitUrl} alt={hero.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                </div>
                <div className="min-w-0">
                  <div className="font-label text-label-sm text-primary truncate">{hero.name}</div>
                  <div className="font-mono text-[11px] text-on-surface-variant">P{hero.roles.join('/')} • {hero.baseWinrate}%</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
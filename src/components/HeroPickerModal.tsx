import { useState } from 'react';
import type { HeroRecord } from '../types/dota';

interface HeroPickerModalProps {
  heroes: HeroRecord[];
  takenSlugs: Set<string>;
  onSelect: (slug: string | null) => void;
  onClose: () => void;
}

export function HeroPickerModal({ heroes, takenSlugs, onSelect, onClose }: HeroPickerModalProps) {
  const [query, setQuery] = useState('');

  const filtered = heroes.filter((h) =>
    h.name.toLowerCase().includes(query.trim().toLowerCase()) ||
    h.slug.includes(query.trim().toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-surface-dim/85 backdrop-blur-sm flex items-center justify-center p-gutter-md">
      <div className="w-full max-w-2xl bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md max-h-[85vh]">
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <span className="font-display text-headline-md text-primary tracking-wider">ВЫБОР ГЕРОЯ // 7.42a</span>
          <div className="flex items-center gap-gutter-sm">
            <button type="button" onClick={() => onSelect(null)} className="crt-ghost px-gutter-sm py-gutter-xs rounded-DEFAULT font-mono text-mono-sm text-on-surface-variant hover:text-primary">
              Оставить пустым (под контрпик)
            </button>
            <button type="button" onClick={onClose} className="font-mono text-mono-md text-on-surface-variant hover:text-primary px-gutter-xs">✕</button>
          </div>
        </div>

        <input
          autoFocus
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск героя (Axe, Grimstroke, Bex, Abaddon...)"
          className="bg-surface-dim border border-outline-variant text-primary font-mono text-mono-md px-gutter-md py-gutter-sm focus:border-primary focus:ring-0"
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm overflow-y-auto pr-gutter-xs">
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
                  <div className="font-label text-label-lg text-primary truncate">{hero.name}</div>
                  <div className="font-mono text-mono-sm text-on-surface-variant">Pos {hero.roles.join('/')}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
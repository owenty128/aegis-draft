import { useState } from 'react';
import { getItemIconUrl } from '../engine/dotaExport';
import type { DraftSlot, HeroRecord, ItemRecord } from '../types/dota';

interface DraftTickerProps {
  radiant: DraftSlot[];
  dire: DraftSlot[];
  activeHeroName: string;
  heroesBySlug: Map<string, HeroRecord>;
  itemsById: Map<string, ItemRecord>;
  onOpenPicker: (side: 'radiant' | 'dire', index: number) => void;
  onToggleThreat: (index: number) => void;
  onSelectEnemyBuild: (index: number, buildId: string) => void;
}

export function DraftTicker({
  radiant,
  dire,
  activeHeroName,
  heroesBySlug,
  itemsById,
  onOpenPicker,
  onToggleThreat,
  onSelectEnemyBuild,
}: DraftTickerProps) {
  const [enemyMenuIdx, setEnemyMenuIdx] = useState<number | null>(null);

  return (
    <section id="draft-strip" className="border-b border-outline-variant bg-surface-dim/60">
      <div className="max-w-7xl mx-auto px-page-margin py-gutter-sm flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="font-mono text-mono-sm text-primary uppercase tracking-wider">СВЕТ</span>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {radiant.map((slot, idx) => {
              const hero = slot.heroSlug ? heroesBySlug.get(slot.heroSlug) : null;
              const isOpenPick = !hero;
              return (
                <button
                  key={`rad-${idx}`}
                  type="button"
                  onClick={() => onOpenPicker('radiant', idx)}
                  title="Нажми, чтобы изменить героя"
                  className={
                    isOpenPick
                      ? 'px-gutter-sm py-gutter-xs rounded-full border border-primary bg-surface-container text-primary font-mono text-mono-sm'
                      : 'px-gutter-sm py-gutter-xs rounded-full border border-outline-variant font-mono text-mono-sm text-on-surface hover:border-primary/60 transition-colors'
                  }
                >
                  {hero ? hero.name : `${activeHeroName} ★`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm relative">
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase tracking-wider">ПРОТИВ</span>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {dire.map((slot, idx) => {
              const hero = slot.heroSlug ? heroesBySlug.get(slot.heroSlug) : null;
              const isMenuOpen = enemyMenuIdx === idx;
              return (
                <div key={`dire-${idx}`} className="relative">
                  <button
                    type="button"
                    onClick={() => (hero ? setEnemyMenuIdx(isMenuOpen ? null : idx) : onOpenPicker('dire', idx))}
                    className={
                      slot.pinnedThreat
                        ? 'px-gutter-sm py-gutter-xs rounded-full border border-primary text-primary font-mono text-mono-sm'
                        : 'px-gutter-sm py-gutter-xs rounded-full border border-outline-variant text-on-surface-variant hover:text-primary font-mono text-mono-sm transition-colors'
                    }
                  >
                    {hero ? `${hero.name}${slot.pinnedThreat ? ' •' : ''}` : `+ Слот ${idx + 1}`}
                  </button>

                  {isMenuOpen && hero && (
                    <div className="absolute right-0 top-9 w-80 bg-surface-container border border-outline-variant p-gutter-md z-50 shadow-2xl flex flex-col gap-gutter-sm crt-enter">
                      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-xs">
                        <span className="font-headline text-title-md text-primary">{hero.name}</span>
                        <button type="button" onClick={() => setEnemyMenuIdx(null)} className="font-mono text-mono-sm text-on-surface-variant hover:text-primary">✕</button>
                      </div>

                      <div className="flex gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => onToggleThreat(idx)}
                          className={`flex-1 py-gutter-xs px-gutter-sm font-mono text-mono-sm border ${slot.pinnedThreat ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant text-on-surface'}`}
                        >
                          {slot.pinnedThreat ? 'Приоритет •' : 'Пометить угрозой'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setEnemyMenuIdx(null); onOpenPicker('dire', idx); }}
                          className="py-gutter-xs px-gutter-sm font-mono text-mono-sm border border-outline-variant text-on-surface-variant hover:text-primary"
                        >
                          Сменить
                        </button>
                      </div>

                      {hero.probableBuilds.length > 0 && (
                        <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
                          <span className="font-mono text-mono-sm text-on-surface-variant uppercase">Вероятный билд врага</span>
                          {hero.probableBuilds.map((b) => {
                            const active = (slot.selectedBuildId ?? hero.probableBuilds[0].id) === b.id;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => { onSelectEnemyBuild(idx, b.id); setEnemyMenuIdx(null); }}
                                className={`text-left px-gutter-sm py-gutter-xs border flex flex-col gap-1 ${active ? 'border-primary text-primary bg-surface-container-high' : 'border-outline-variant text-on-surface-variant hover:text-primary'}`}
                              >
                                <span className="font-mono text-mono-sm">{b.label} ({Math.round(b.probability * 100)}%)</span>
                                <div className="flex items-center gap-1">
                                  {b.items.map((itemId) => {
                                    const item = itemsById.get(itemId);
                                    if (!item) return null;
                                    return (
                                      <div key={itemId} className="scanline-thumb w-7 h-5 border border-outline-variant/60 shrink-0" title={item.name}>
                                        <img src={getItemIconUrl(item)} alt={item.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                                      </div>
                                    );
                                  })}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
import type { ScoredCandidate } from '../engine/draftScorer';

export function WinProbBar({ candidate }: { candidate: ScoredCandidate }) {
  const radProb = candidate.radiantWinProb;
  const direProb = Number((100 - radProb).toFixed(1));

  return (
    <section className="flex flex-col gap-gutter-md border-b border-outline-variant pb-gutter-lg crt-stagger-1">
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between font-mono text-mono-sm">
          <span className="text-primary tabular-nums">СВЕТ {radProb}%</span>
          <span className="text-on-surface-variant tracking-wider">ВЕРОЯТНОСТЬ ПОБЕДЫ С ПИКОМ</span>
          <span className="text-on-surface-variant tabular-nums">{direProb}% ТЬМА</span>
        </div>
        <div className="h-2 w-full flex border border-outline-variant overflow-hidden">
          <div className="bg-primary prob-fill" style={{ width: `${radProb}%` }} />
          <div className="hatched-bar flex-1" />
        </div>
      </div>

      <p className="font-title text-headline-md text-primary leading-snug">
        {candidate.summaryHeadline}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md pt-gutter-xs">
        <div>
          <div className="font-mono text-mono-sm text-on-surface-variant uppercase">ПРОФИЛЬ</div>
          <div className="font-label text-title-md text-primary mt-gutter-xs">{candidate.hero.profileLabel}</div>
        </div>
        <div>
          <div className="font-mono text-mono-sm text-on-surface-variant uppercase">ПИК СИЛЫ</div>
          <div className="font-mono text-mono-md text-primary mt-gutter-xs">{candidate.hero.powerSpike}</div>
        </div>
        <div>
          <div className="font-mono text-mono-sm text-on-surface-variant uppercase">ВИНРЕЙТ</div>
          <div className="font-mono text-mono-md text-primary mt-gutter-xs tabular-nums">{candidate.projectedWinrate}%</div>
        </div>
        <div>
          <div className="font-mono text-mono-sm text-on-surface-variant uppercase">СИНЕРГИЯ</div>
          <div className="font-mono text-mono-md text-primary mt-gutter-xs">
            {candidate.bestSynergy ? `+${candidate.bestSynergy.value}% (${candidate.bestSynergy.allyName})` : 'Базовая'}
          </div>
        </div>
      </div>
    </section>
  );
}
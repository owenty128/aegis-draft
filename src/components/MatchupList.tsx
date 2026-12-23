import type { HeroRecord, MatchupEdge } from '../types/dota';

interface MatchupListProps {
  edges: MatchupEdge[];
  heroesBySlug: Map<string, HeroRecord>;
}

export function MatchupList({ edges, heroesBySlug }: MatchupListProps) {
  return (
    <section className="flex flex-col gap-gutter-sm border-b border-outline-variant pb-gutter-lg">
      <div className="flex items-baseline justify-between">
        <h2 className="font-headline text-headline-lg text-primary">Анализ матчапов</h2>
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase tracking-wider">КЛЮЧЕВЫЕ ДУЭЛИ</span>
      </div>

      {edges.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant py-gutter-sm">
          Нет прямых записанных дуэлей против текущих врагов — оценка строится по тегам угроз и вероятным билдам.
        </p>
      ) : (
        <div className="divide-y divide-outline-variant">
          {edges.map((edge) => {
            const vsName = heroesBySlug.get(edge.vsSlug)?.name ?? edge.vsSlug;
            return (
              <div key={`${edge.heroSlug}-${edge.vsSlug}`} className="py-gutter-sm grid grid-cols-1 md:grid-cols-12 gap-gutter-sm items-baseline">
                <div className="md:col-span-4 font-mono text-mono-md text-primary tabular-nums">
                  {edge.advantage >= 0 ? `+${edge.advantage}%` : `${edge.advantage}%`} vs {vsName}
                </div>
                <div className="md:col-span-6 font-body text-body-sm text-on-surface-variant">
                  {edge.reason}
                </div>
                <div className="md:col-span-2 md:text-right font-mono text-mono-sm text-primary uppercase tracking-wider">
                  {edge.verdictBadge}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
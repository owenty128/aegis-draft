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
          Нет прямых записанных дуэлей против текущих врагов — оценка строится по тегам угроз и вероятным билдам. Запусти <span className="font-mono text-primary">npm run sync-matchups</span> для полной матрицы 128 героев.
        </p>
      ) : (
        <div className="divide-y divide-outline-variant">
          {edges.map((edge) => {
            const vsName = heroesBySlug.get(edge.vsSlug)?.name ?? edge.vsSlug;
            const barWidth = Math.min(100, Math.abs(edge.advantage) * 14);
            const isDanger = edge.advantage < 0;
            return (
              <div key={`${edge.heroSlug}-${edge.vsSlug}`} className="py-gutter-sm grid grid-cols-1 md:grid-cols-12 gap-gutter-sm items-center">
                <div className="md:col-span-4 flex flex-col gap-1">
                  <div className={`font-mono text-mono-md tabular-nums ${isDanger ? 'text-error' : 'text-primary'}`}>
                    {edge.advantage >= 0 ? `+${edge.advantage}%` : `${edge.advantage}%`} vs {vsName}
                  </div>
                  <div className="h-1 w-28 bg-surface-container-highest overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${isDanger ? 'bg-error' : 'bg-primary'}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>

                <div className="md:col-span-6 font-body text-body-sm text-on-surface-variant flex items-center gap-gutter-xs flex-wrap">
                  <span>{edge.reason}</span>
                  <span className="font-mono text-[10px] px-1 border border-outline-variant/80 text-on-surface-variant uppercase">
                    {edge.source === 'opendota' ? 'OpenDota' : '7.42a'}
                  </span>
                </div>

                <div className={`md:col-span-2 md:text-right font-mono text-mono-sm uppercase tracking-wider ${isDanger ? 'text-error' : 'text-primary'}`}>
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
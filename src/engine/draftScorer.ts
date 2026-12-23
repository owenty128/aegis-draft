import type {
  CounterTag,
  DraftSlot,
  HeroRecord,
  MatchupEdge,
  Role,
  ThreatTag,
} from '../types/dota';

export const THREAT_LABELS: Record<ThreatTag, string> = {
  evasion: 'Уклонение',
  phys_crit: 'Физ-криты',
  phys_sustained: 'Физ-ДПС',
  magic_burst: 'Маг-прокаст',
  high_heal: 'Высокий хил',
  save_mechanic: 'Сейв-механика',
  illusions: 'Иллюзии',
  channeling: 'Прерываемый каст',
  hard_lockdown: 'Жёсткий контроль',
  mobility: 'Мобильность',
  high_armor: 'Много брони',
  passive_dependent: 'Пассивки',
  madness: 'Безумие (Bex)',
  invis: 'Невидимость',
};

export const THREAT_TO_COUNTER: Record<ThreatTag, CounterTag[]> = {
  evasion: ['true_strike', 'break'],
  phys_crit: ['damage_reflect', 'armor_block', 'disarm'],
  phys_sustained: ['armor_block', 'disarm', 'damage_reflect'],
  magic_burst: ['magic_immunity', 'strong_dispel'],
  high_heal: ['anti_heal'],
  save_mechanic: ['save_pierce', 'instant_disable'],
  illusions: ['aoe_clear', 'armor_block'],
  channeling: ['interrupt', 'instant_disable'],
  hard_lockdown: ['strong_dispel', 'magic_immunity'],
  mobility: ['instant_disable'],
  high_armor: ['armor_shred'],
  passive_dependent: ['break'],
  madness: ['magic_immunity', 'strong_dispel'],
  invis: ['true_sight'],
};

export interface ScoredCandidate {
  hero: HeroRecord;
  advantage: number;
  projectedWinrate: number;
  radiantWinProb: number;
  bestSynergy: { allyName: string; value: number } | null;
  matchupBreakdown: MatchupEdge[];
  summaryHeadline: string;
}

export function collectEnemyThreats(
  enemies: DraftSlot[],
  heroesBySlug: Map<string, HeroRecord>
): Map<ThreatTag, { weight: number; sources: string[] }> {
  const threatMap = new Map<ThreatTag, { weight: number; sources: string[] }>();

  const add = (tag: ThreatTag, weight: number, source: string) => {
    const prev = threatMap.get(tag) ?? { weight: 0, sources: [] };
    prev.weight += weight;
    if (!prev.sources.includes(source)) prev.sources.push(source);
    threatMap.set(tag, prev);
  };

  for (const slot of enemies) {
    if (!slot.heroSlug) continue;
    const hero = heroesBySlug.get(slot.heroSlug);
    if (!hero) continue;

    const mult = slot.pinnedThreat ? 1.75 : 1.0;
    for (const t of hero.threats) add(t, 1.0 * mult, hero.name);

    const activeBuild =
      hero.probableBuilds.find((b) => b.id === slot.selectedBuildId) ??
      hero.probableBuilds.find((b) => b.role === slot.role) ??
      hero.probableBuilds[0];

    if (activeBuild) {
      for (const extra of activeBuild.extraThreats) {
        add(extra, 0.8 * mult, `${hero.name} [${activeBuild.label}]`);
      }
    }
  }

  return threatMap;
}

export function scoreCounterPicks(params: {
  allies: DraftSlot[];
  enemies: DraftSlot[];
  targetRole: Role | 'all';
  heroes: HeroRecord[];
  matchups: MatchupEdge[];
  synergies: Record<string, Record<string, number>>;
}): ScoredCandidate[] {
  const { allies, enemies, targetRole, heroes, matchups, synergies } = params;
  const heroesBySlug = new Map(heroes.map((h) => [h.slug, h]));
  const taken = new Set(
    [...allies.map((s) => s.heroSlug), ...enemies.map((s) => s.heroSlug)].filter(Boolean)
  );

  const enemyThreats = collectEnemyThreats(enemies, heroesBySlug);
  const allyNeeds = new Set(
    allies.flatMap((s) => (s.heroSlug ? heroesBySlug.get(s.heroSlug)?.draftNeedsProvided ?? [] : []))
  );

  const activeEnemies = enemies.filter((e) => e.heroSlug);
  const candidates = heroes.filter(
    (h) => !taken.has(h.slug) && (targetRole === 'all' || h.roles.includes(targetRole))
  );

  return candidates
    .map((hero) => {
      let edgeSum = 0;
      const breakdown: MatchupEdge[] = [];

      for (const enemySlot of activeEnemies) {
        if (!enemySlot.heroSlug) continue;
        const mult = enemySlot.pinnedThreat ? 1.35 : 1.0;
        const edge = matchups.find(
          (m) => m.heroSlug === hero.slug && m.vsSlug === enemySlot.heroSlug
        );
        if (edge) {
          edgeSum += edge.advantage * mult;
          breakdown.push(edge);
        }
      }

      let mechanicBonus = 0;
      for (const [threat, info] of enemyThreats.entries()) {
        const needed = THREAT_TO_COUNTER[threat] ?? [];
        if (hero.innateCounters.some((c) => needed.includes(c))) {
          mechanicBonus += 0.65 * info.weight;
        }
      }

      let gapBonus = 0;
      if (!allyNeeds.has('stun') && hero.draftNeedsProvided.includes('stun')) gapBonus += 0.9;
      if (!allyNeeds.has('frontline') && hero.draftNeedsProvided.includes('frontline')) gapBonus += 0.8;

      let bestSynergy: { allyName: string; value: number } | null = null;
      let synergySum = 0;
      for (const allySlot of allies) {
        if (!allySlot.heroSlug) continue;
        const val =
          synergies[hero.slug]?.[allySlot.heroSlug] ??
          synergies[allySlot.heroSlug]?.[hero.slug] ??
          0;
        synergySum += val * 0.25;
        const allyHero = heroesBySlug.get(allySlot.heroSlug);
        if (allyHero && val > 0 && (!bestSynergy || val > bestSynergy.value)) {
          bestSynergy = { allyName: allyHero.name, value: val };
        }
      }

      const denom = Math.max(1, activeEnemies.length);
      const rawAdv = edgeSum / denom + mechanicBonus * 0.4 + gapBonus + synergySum;
      const advantage = Number(Math.max(-9.5, Math.min(9.5, rawAdv)).toFixed(1));
      const projectedWinrate = Number(Math.max(40, Math.min(68, hero.baseWinrate + advantage * 0.7)).toFixed(1));
      const radiantWinProb = Number(Math.max(32, Math.min(72, 48.9 + advantage * 0.65)).toFixed(1));

      breakdown.sort((a, b) => b.advantage - a.advantage);

      const summaryHeadline =
        breakdown.length >= 2
          ? `${breakdown[0].reason}, а ${breakdown[1].reason.charAt(0).toLowerCase()}${breakdown[1].reason.slice(1)}.`
          : breakdown.length === 1
            ? `${breakdown[0].reason}.`
            : `Закрывает позицию и реализует пик силы в окне ${hero.powerSpike}.`;

      return {
        hero,
        advantage,
        projectedWinrate,
        radiantWinProb,
        bestSynergy,
        matchupBreakdown: breakdown.slice(0, 4),
        summaryHeadline,
      };
    })
    .sort((a, b) => b.advantage - a.advantage);
}
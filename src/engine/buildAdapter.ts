import type {
  BuildPhase,
  DraftSlot,
  HeroRecord,
  ItemRecord,
  Role,
  ThreatTag,
} from '../types/dota';
import { collectEnemyThreats, THREAT_TO_COUNTER } from './draftScorer';

export interface AdaptedItemSlot {
  item: ItemRecord;
  reason: string;
  isAdaptiveSwap: boolean;
  triggeredBy: string[];
}

export interface AdaptedBuild {
  start: AdaptedItemSlot[];
  core: AdaptedItemSlot[];
  late: AdaptedItemSlot[];
  skillOrder: string;
  talents: string;
  neutrals: {
    t1: string[];
    t2: string[];
    t3: string[];
    t4: string[];
    enchantment: string;
  };
  detectedThreats: { tag: ThreatTag; weight: number; sources: string[] }[];
}

export function adaptBuildForDraft(params: {
  hero: HeroRecord;
  role: Role;
  enemies: DraftSlot[];
  heroes: HeroRecord[];
  items: ItemRecord[];
}): AdaptedBuild | null {
  const { hero, role, enemies, heroes, items } = params;
  const base = hero.builds[role] ?? Object.values(hero.builds).find(Boolean);
  if (!base) return null;

  const heroesBySlug = new Map(heroes.map((h) => [h.slug, h]));
  const itemsById = new Map(items.map((i) => [i.id, i]));
  const threats = collectEnemyThreats(enemies, heroesBySlug);

  const sortedThreats = [...threats.entries()]
    .map(([tag, info]) => ({ tag, ...info }))
    .sort((a, b) => b.weight - a.weight);

  const evalItem = (item: ItemRecord) => {
    let score = 0;
    let bestReason = item.defaultReason;
    let bestWeight = 0;
    const triggeredBy: string[] = [];

    for (const threat of sortedThreats) {
      const counters = THREAT_TO_COUNTER[threat.tag] ?? [];
      if (item.counters.some((c) => counters.includes(c))) {
        score += threat.weight;
        triggeredBy.push(...threat.sources.map((s) => s.split(' [')[0]));
        if (threat.weight > bestWeight && item.counterReasons[threat.tag]) {
          bestWeight = threat.weight;
          const who = [...new Set(threat.sources.map((s) => s.split(' [')[0]))].slice(0, 2).join(', ');
          bestReason = `${item.counterReasons[threat.tag]} (${who})`;
        }
      }
    }

    return { score, reason: bestReason, triggeredBy: [...new Set(triggeredBy)] };
  };

  const resolvePhase = (phase: BuildPhase, baseIds: string[]): AdaptedItemSlot[] => {
    const results: AdaptedItemSlot[] = baseIds
      .map((id) => itemsById.get(id))
      .filter((i): i is ItemRecord => Boolean(i))
      .map((item) => {
        const res = evalItem(item);
        return { item, reason: res.reason, isAdaptiveSwap: false, triggeredBy: res.triggeredBy };
      });

    const situational = base.situationalPool
      .map((id) => itemsById.get(id))
      .filter((i): i is ItemRecord => Boolean(i && i.phase === phase && !baseIds.includes(i.id)))
      .map((item) => ({ item, ev: evalItem(item) }))
      .filter((x) => x.ev.score >= 2.2)
      .sort((a, b) => b.ev.score - a.ev.score);

    if (situational.length > 0 && results.length > 0) {
      const top = situational[0];
      const idx = results.length - 1;
      const cur = evalItem(results[idx].item);
      if (top.ev.score > cur.score + 0.8) {
        results[idx] = {
          item: top.item,
          reason: top.ev.reason,
          isAdaptiveSwap: true,
          triggeredBy: top.ev.triggeredBy,
        };
      }
    }

    return results;
  };

  return {
    start: resolvePhase('start', base.start),
    core: resolvePhase('core', base.core),
    late: resolvePhase('late', base.late),
    skillOrder: base.skillOrder,
    talents: base.talents,
    neutrals: base.neutrals,
    detectedThreats: sortedThreats.slice(0, 5),
  };
}
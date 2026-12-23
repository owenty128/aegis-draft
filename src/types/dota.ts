export type Role = 1 | 2 | 3 | 4 | 5;
export type PrimaryAttr = 'str' | 'agi' | 'int' | 'all';
export type BuildPhase = 'start' | 'core' | 'late';
export type CounterSort = 'advantage' | 'winrate' | 'synergy';

export type ThreatTag =
  | 'evasion'
  | 'phys_crit'
  | 'phys_sustained'
  | 'magic_burst'
  | 'high_heal'
  | 'save_mechanic'
  | 'illusions'
  | 'channeling'
  | 'hard_lockdown'
  | 'mobility'
  | 'high_armor'
  | 'passive_dependent'
  | 'madness'
  | 'invis';

export type CounterTag =
  | 'true_strike'
  | 'damage_reflect'
  | 'armor_block'
  | 'magic_immunity'
  | 'anti_heal'
  | 'save_pierce'
  | 'aoe_clear'
  | 'interrupt'
  | 'strong_dispel'
  | 'instant_disable'
  | 'armor_shred'
  | 'break'
  | 'disarm'
  | 'true_sight';

export interface ProbableEnemyBuild {
  id: string;
  label: string;
  role: Role;
  probability: number;
  items: string[];
  extraThreats: ThreatTag[];
}

export interface BaseBuildTemplate {
  role: Role;
  start: string[];
  core: string[];
  late: string[];
  situationalPool: string[];
  skillOrder: string;
  talents: string;
  neutrals: {
    t1: string[];
    t2: string[];
    t3: string[];
    t4: string[];
    enchantment: string;
  };
}

export interface HeroRecord {
  id: number;
  slug: string;
  name: string;
  attr: PrimaryAttr;
  roles: Role[];
  profileLabel: string;
  powerSpike: string;
  baseWinrate: number;
  portraitUrl: string;
  draftNeedsProvided: ('stun' | 'frontline' | 'waveclear' | 'push' | 'save')[];
  threats: ThreatTag[];
  innateCounters: CounterTag[];
  probableBuilds: ProbableEnemyBuild[];
  builds: Partial<Record<Role, BaseBuildTemplate>>;
}

export interface ItemRecord {
  id: string;
  iconSlug?: string;
  name: string;
  cost: number;
  phase: BuildPhase;
  counters: CounterTag[];
  counterReasons: Partial<Record<ThreatTag, string>>;
  defaultReason: string;
}

export interface MatchupEdge {
  heroSlug: string;
  vsSlug: string;
  advantage: number;
  verdictBadge: 'СИЛЬНЫЙ КОНТР' | 'ТЕМП-ПЛЮС' | 'КОМФОРТ' | 'ОПАСНО';
  reason: string;
  source?: 'manual' | 'opendota';
  winrate?: number;
  games?: number;
}

// Компактный формат матрицы: [advantage, winrate, games]
export type MatchupTuple = [number, number, number];

export interface MatchupDatabase {
  updatedAt?: string;
  edges: MatchupEdge[];
  synergies: Record<string, Record<string, number>>;
  matrix?: Record<string, Record<string, MatchupTuple>>;
}

export interface DraftSlot {
  heroSlug: string | null;
  role: Role;
  pinnedThreat?: boolean;
  selectedBuildId?: string;
}
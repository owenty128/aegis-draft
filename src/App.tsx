import { useEffect, useMemo, useState } from 'react';
import heroesRaw from './data/heroes.json';
import itemsRaw from './data/items.json';
import matchupsRaw from './data/matchups.json';
import type { CounterSort, DraftSlot, HeroRecord, ItemRecord, MatchupDatabase, Role } from './types/dota';
import { scoreCounterPicks } from './engine/draftScorer';
import { adaptBuildForDraft } from './engine/buildAdapter';
import { decodeDraftHash, encodeDraftHash, fetchOpenDotaMatch } from './engine/dotaExport';
import { TopBar } from './components/TopBar';
import { DraftTicker } from './components/DraftTicker';
import { HeroPickerModal } from './components/HeroPickerModal';
import { HeroStage } from './components/HeroStage';
import { CounterRail } from './components/CounterRail';
import { WinProbBar } from './components/WinProbBar';
import { MatchupList } from './components/MatchupList';
import { BuildMatrix } from './components/BuildMatrix';

const HEROES = heroesRaw as unknown as HeroRecord[];
const ITEMS = itemsRaw as unknown as ItemRecord[];
const MATCHUPS = matchupsRaw as unknown as MatchupDatabase;

const INITIAL_RADIANT: DraftSlot[] = [
  { heroSlug: 'juggernaut', role: 1 },
  { heroSlug: 'puck', role: 2 },
  { heroSlug: null, role: 3 },
  { heroSlug: 'earthshaker', role: 4 },
  { heroSlug: 'jakiro', role: 5 },
];

const INITIAL_DIRE: DraftSlot[] = [
  { heroSlug: 'phantom_assassin', role: 1, pinnedThreat: true, selectedBuildId: 'pa_deso' },
  { heroSlug: 'nevermore', role: 2, selectedBuildId: 'sf_magic' },
  { heroSlug: 'mars', role: 3 },
  { heroSlug: 'hoodwink', role: 4 },
  { heroSlug: 'dazzle', role: 5, pinnedThreat: true },
];

export default function App() {
  const heroesBySlug = useMemo(() => new Map(HEROES.map((h) => [h.slug, h])), []);
  const itemsById = useMemo(() => new Map(ITEMS.map((i) => [i.id, i])), []);

  const initialHash = useMemo(() => decodeDraftHash(window.location.hash, heroesBySlug), [heroesBySlug]);

  const [radiant, setRadiant] = useState<DraftSlot[]>(initialHash?.radiant ?? INITIAL_RADIANT);
  const [dire, setDire] = useState<DraftSlot[]>(initialHash?.dire ?? INITIAL_DIRE);
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>(initialHash?.roleFilter ?? 'all');
  const [sortBy, setSortBy] = useState<CounterSort>('advantage');
  const [selectedSlug, setSelectedSlug] = useState<string>(initialHash?.selectedSlug ?? 'axe');
  const [overrideRole, setOverrideRole] = useState<Role | null>(null);
  const [pickerTarget, setPickerTarget] = useState<{ side: 'radiant' | 'dire'; index: number } | null>(null);

  useEffect(() => {
    const nextHash = encodeDraftHash(radiant, dire, selectedSlug, roleFilter);
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [radiant, dire, selectedSlug, roleFilter]);

  const candidates = useMemo(
    () =>
      scoreCounterPicks({
        allies: radiant,
        enemies: dire,
        targetRole: roleFilter,
        sortBy,
        heroes: HEROES,
        matchupDb: MATCHUPS,
      }),
    [radiant, dire, roleFilter, sortBy]
  );

  const activeCandidate =
    candidates.find((c) => c.hero.slug === selectedSlug) ?? candidates[0];

  const activeRole: Role =
    overrideRole && activeCandidate?.hero.roles.includes(overrideRole)
      ? overrideRole
      : roleFilter !== 'all'
        ? roleFilter
        : activeCandidate?.hero.roles[0] ?? 3;

  const adaptedBuild = useMemo(
    () =>
      activeCandidate
        ? adaptBuildForDraft({
            hero: activeCandidate.hero,
            role: activeRole,
            enemies: dire,
            heroes: HEROES,
            items: ITEMS,
          })
        : null,
    [activeCandidate, activeRole, dire]
  );

  const filledSlots = [...radiant, ...dire].filter((s) => s.heroSlug).length;
  const openRadiantIdx = radiant.findIndex((s) => !s.heroSlug);
  const matrixCoverage = Object.keys(MATCHUPS.matrix ?? {}).length;

  const takenSlugs = useMemo(
    () => new Set([...radiant, ...dire].map((s) => s.heroSlug).filter((s): s is string => Boolean(s))),
    [radiant, dire]
  );

  const handleReset = () => {
    setRadiant(INITIAL_RADIANT);
    setDire(INITIAL_DIRE);
    setRoleFilter('all');
    setSortBy('advantage');
    setSelectedSlug('axe');
    setOverrideRole(null);
  };

  const handleSelectHero = (slug: string) => {
    setSelectedSlug(slug);
    setOverrideRole(null);
  };

  const handleLockToDraft = () => {
    if (!activeCandidate || openRadiantIdx === -1) return;
    setRadiant((prev) =>
      prev.map((slot, i) => (i === openRadiantIdx ? { ...slot, heroSlug: activeCandidate.hero.slug, role: activeRole } : slot))
    );
  };

  const handleSelectPickerHero = (slug: string | null) => {
    if (!pickerTarget) return;
    const setter = pickerTarget.side === 'radiant' ? setRadiant : setDire;
    setter((prev) =>
      prev.map((slot, i) =>
        i === pickerTarget.index
          ? { ...slot, heroSlug: slug, pinnedThreat: false, selectedBuildId: undefined }
          : slot
      )
    );
    setPickerTarget(null);
  };

  const handleToggleThreat = (index: number) => {
    setDire((prev) =>
      prev.map((slot, i) => (i === index ? { ...slot, pinnedThreat: !slot.pinnedThreat } : slot))
    );
  };

  const handleSelectEnemyBuild = (index: number, buildId: string) => {
    setDire((prev) =>
      prev.map((slot, i) => (i === index ? { ...slot, selectedBuildId: buildId } : slot))
    );
  };

  const handleImportMatch = async (matchId: string) => {
    const res = await fetchOpenDotaMatch(matchId, HEROES);
    setRadiant((prev) => prev.map((s, i) => ({ ...s, heroSlug: res.radiant[i] ?? null })));
    setDire((prev) => prev.map((s, i) => ({ ...s, heroSlug: res.dire[i] ?? null, pinnedThreat: false })));
  };

  const handleCopyShareLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        filledSlots={filledSlots}
        neededRoleLabel={roleFilter === 'all' ? 'НУЖЕН ОФФЛЕЙН' : `ПОЗИЦИЯ ${roleFilter}`}
        matrixCoverage={matrixCoverage}
        onReset={handleReset}
        onImportMatch={handleImportMatch}
      />

      <DraftTicker
        radiant={radiant}
        dire={dire}
        activeHeroName={activeCandidate?.hero.name ?? 'Выбор'}
        heroesBySlug={heroesBySlug}
        itemsById={itemsById}
        onOpenPicker={(side, index) => setPickerTarget({ side, index })}
        onToggleThreat={handleToggleThreat}
        onSelectEnemyBuild={handleSelectEnemyBuild}
      />

      {activeCandidate && (
        <main id="stage" className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <section className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <HeroStage
              key={activeCandidate.hero.slug}
              hero={activeCandidate.hero}
              role={activeRole}
              advantage={activeCandidate.advantage}
              onSelectRole={setOverrideRole}
              canLockToDraft={openRadiantIdx !== -1}
              onLockToDraft={handleLockToDraft}
            />
            <CounterRail
              candidates={candidates}
              selectedSlug={activeCandidate.hero.slug}
              roleFilter={roleFilter}
              sortBy={sortBy}
              onRoleChange={(r) => { setRoleFilter(r); setOverrideRole(null); }}
              onSortChange={setSortBy}
              onSelectHero={handleSelectHero}
            />
          </section>

          <section key={`${activeCandidate.hero.slug}-${activeRole}`} className="lg:col-span-7 flex flex-col gap-gutter-lg crt-enter">
            <WinProbBar candidate={activeCandidate} />
            <MatchupList edges={activeCandidate.matchupBreakdown} heroesBySlug={heroesBySlug} />
            <BuildMatrix
              hero={activeCandidate.hero}
              role={activeRole}
              build={adaptedBuild}
              onCopyShareLink={handleCopyShareLink}
            />
          </section>
        </main>
      )}

      <footer className="border-t border-outline-variant mt-auto">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-2 font-mono text-mono-sm text-on-surface-variant">
          <span>AEGISDRAFT // MONOCHROME SCANLINE</span>
          <span>PATCH 7.42a • {MATCHUPS.updatedAt ? `БАЗА ${MATCHUPS.updatedAt}` : 'DOTA 2 ANALYZER'}</span>
        </div>
      </footer>

      {pickerTarget && (
        <HeroPickerModal
          heroes={HEROES}
          takenSlugs={takenSlugs}
          onSelect={handleSelectPickerHero}
          onClose={() => setPickerTarget(null)}
        />
      )}
    </div>
  );
}
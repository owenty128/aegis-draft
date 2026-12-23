import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { Toast } from './components/Toast';

interface LoadedDatabase {
  heroes: HeroRecord[];
  items: ItemRecord[];
  matchups: MatchupDatabase;
}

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
  const [db, setDb] = useState<LoadedDatabase | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [radiant, setRadiant] = useState<DraftSlot[]>(INITIAL_RADIANT);
  const [dire, setDire] = useState<DraftSlot[]>(INITIAL_DIRE);
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>('all');
  const [sortBy, setSortBy] = useState<CounterSort>('advantage');
  const [selectedSlug, setSelectedSlug] = useState<string>('axe');
  const [overrideRole, setOverrideRole] = useState<Role | null>(null);
  const [pickerTarget, setPickerTarget] = useState<{ side: 'radiant' | 'dire'; index: number } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      import('./data/heroes.json'),
      import('./data/items.json'),
      import('./data/matchups.json'),
    ])
      .then(([hMod, iMod, mMod]) => {
        if (cancelled) return;
        const heroes = hMod.default as unknown as HeroRecord[];
        const items = iMod.default as unknown as ItemRecord[];
        const matchups = mMod.default as unknown as MatchupDatabase;
        const bySlug = new Map(heroes.map((h) => [h.slug, h]));

        const parsed = decodeDraftHash(window.location.hash, bySlug);
        if (parsed) {
          setRadiant(parsed.radiant);
          setDire(parsed.dire);
          setRoleFilter(parsed.roleFilter);
          setSelectedSlug(parsed.selectedSlug);
        }

        setDb({ heroes, items, matchups });
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Ошибка загрузки базы');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!db) return;
    const nextHash = encodeDraftHash(radiant, dire, selectedSlug, roleFilter);
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [db, radiant, dire, selectedSlug, roleFilter]);

  const heroesBySlug = useMemo(
    () => new Map((db?.heroes ?? []).map((h) => [h.slug, h])),
    [db]
  );
  const itemsById = useMemo(
    () => new Map((db?.items ?? []).map((i) => [i.id, i])),
    [db]
  );

  const candidates = useMemo(() => {
    if (!db) return [];
    return scoreCounterPicks({
      allies: radiant,
      enemies: dire,
      targetRole: roleFilter,
      sortBy,
      heroes: db.heroes,
      matchupDb: db.matchups,
    });
  }, [db, radiant, dire, roleFilter, sortBy]);

  const activeCandidate =
    candidates.find((c) => c.hero.slug === selectedSlug) ?? candidates[0];

  const activeRole: Role =
    overrideRole && activeCandidate?.hero.roles.includes(overrideRole)
      ? overrideRole
      : roleFilter !== 'all'
        ? roleFilter
        : activeCandidate?.hero.roles[0] ?? 3;

  const adaptedBuild = useMemo(() => {
    if (!db || !activeCandidate) return null;
    return adaptBuildForDraft({
      hero: activeCandidate.hero,
      role: activeRole,
      enemies: dire,
      heroes: db.heroes,
      items: db.items,
    });
  }, [db, activeCandidate, activeRole, dire]);

  const filledSlots = [...radiant, ...dire].filter((s) => s.heroSlug).length;
  const openRadiantIdx = radiant.findIndex((s) => !s.heroSlug);
  const matrixCoverage = Object.keys(db?.matchups.matrix ?? {}).length;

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
    notify('Драфт сброшен');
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
    notify(`${activeCandidate.hero.name} добавлен в пик`);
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
    notify('Билд врага переключён');
  };

  const handleImportMatch = async (matchId: string) => {
    if (!db) return;
    const res = await fetchOpenDotaMatch(matchId, db.heroes);
    setRadiant((prev) => prev.map((s, i) => ({ ...s, heroSlug: res.radiant[i] ?? null })));
    setDire((prev) => prev.map((s, i) => ({ ...s, heroSlug: res.dire[i] ?? null, pinnedThreat: false })));
    notify(`Загружен матч #${matchId.replace(/\D/g, '')}`);
  };

  const handleCopyShareLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-gutter-lg gap-gutter-md">
        <span className="font-mono text-mono-md text-error uppercase">ОШИБКА ЗАГРУЗКИ БАЗЫ</span>
        <p className="font-body text-body-md text-on-surface-variant">{loadError}</p>
        <button type="button" onClick={() => window.location.reload()} className="crt-cta px-gutter-lg py-gutter-xs rounded-full font-label text-label-lg">
          Перезагрузить
        </button>
      </div>
    );
  }

  if (!db) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-gutter-lg gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-2.5 h-2.5 rounded-full bg-primary phosphor-glow animate-pulse" />
          <span className="font-display text-headline-md tracking-widest text-primary phosphor-glow">
            AEGIS // 7.42a
          </span>
        </div>
        <div className="w-56 h-1 bg-surface-container-highest overflow-hidden border border-outline-variant">
          <div className="h-full bg-primary crt-loader-bar" />
        </div>
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase tracking-widest">
          Загрузка базы 128 героев...
        </span>
      </div>
    );
  }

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

          <section key={`${activeCandidate.hero.slug}-${activeRole}`} className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <WinProbBar candidate={activeCandidate} />
            <MatchupList edges={activeCandidate.matchupBreakdown} heroesBySlug={heroesBySlug} />
            <BuildMatrix
              hero={activeCandidate.hero}
              role={activeRole}
              build={adaptedBuild}
              onCopyShareLink={handleCopyShareLink}
              onNotify={notify}
            />
          </section>
        </main>
      )}

      <footer className="border-t border-outline-variant mt-auto">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-2 font-mono text-mono-sm text-on-surface-variant">
          <span>AEGISDRAFT // MONOCHROME SCANLINE</span>
          <span>PATCH 7.42a • {db.matchups.updatedAt ? `БАЗА ${db.matchups.updatedAt}` : 'DOTA 2 ANALYZER'}</span>
        </div>
      </footer>

      {pickerTarget && (
        <HeroPickerModal
          heroes={db.heroes}
          takenSlugs={takenSlugs}
          onSelect={handleSelectPickerHero}
          onClose={() => setPickerTarget(null)}
        />
      )}

      <Toast message={toastMsg} />
    </div>
  );
}
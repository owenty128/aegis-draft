import { useState } from 'react';

interface TopBarProps {
  filledSlots: number;
  neededRoleLabel: string;
  matrixCoverage: number;
  onReset: () => void;
  onImportMatch: (matchId: string) => Promise<void>;
}

export function TopBar({
  filledSlots,
  neededRoleLabel,
  matrixCoverage,
  onReset,
  onImportMatch,
}: TopBarProps) {
  const [importOpen, setImportOpen] = useState(false);
  const [matchId, setMatchId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onImportMatch(matchId);
      setImportOpen(false);
      setMatchId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-surface-dim/90 backdrop-blur border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <span className="w-2.5 h-2.5 rounded-full bg-primary phosphor-glow" />
          <span className="font-display text-title-md tracking-widest text-primary phosphor-glow">
            AEGIS // 7.42a
          </span>
          <span className="hidden lg:inline-block font-mono text-mono-sm text-on-surface-variant border-l border-outline-variant pl-gutter-md">
            СЛОТЫ {String(filledSlots).padStart(2, '0')}/10 • {neededRoleLabel} • БАЗА {matrixCoverage > 0 ? `${matrixCoverage} ГЕРОЕВ` : 'ЯДРО 7.42a'}
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-gutter-lg">
          <a href="#stage" className="font-label text-label-lg text-primary border-b border-primary pb-gutter-xs">Контрпик</a>
          <a href="#build-matrix" className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors pb-gutter-xs">Сборка</a>
          <a href="#draft-strip" className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors pb-gutter-xs">Драфт</a>
        </nav>

        <div className="flex items-center gap-gutter-sm relative">
          <button type="button" onClick={onReset} className="crt-ghost px-gutter-md py-gutter-xs rounded-full font-label text-label-lg text-on-surface">
            Сбросить
          </button>
          <button type="button" onClick={() => setImportOpen((v) => !v)} className="crt-cta px-gutter-md py-gutter-xs rounded-full font-label text-label-lg">
            ID матча
          </button>

          {importOpen && (
            <form onSubmit={handleSubmit} className="absolute right-0 top-12 w-72 p-gutter-md bg-surface-container border border-outline-variant shadow-2xl z-50 flex flex-col gap-gutter-sm crt-enter">
              <span className="font-mono text-mono-sm text-on-surface-variant uppercase">OpenDota Match ID</span>
              <input
                type="text"
                value={matchId}
                onChange={(e) => setMatchId(e.target.value)}
                placeholder="Напр. 8123456789"
                className="bg-surface-dim border border-outline-variant text-primary font-mono text-mono-sm px-gutter-sm py-gutter-xs focus:border-primary focus:ring-0"
              />
              {error && <span className="font-mono text-mono-sm text-error">{error}</span>}
              <button type="submit" disabled={loading} className="crt-cta py-gutter-xs rounded-DEFAULT font-label text-label-sm">
                {loading ? 'Загрузка...' : 'Загрузить драфт'}
              </button>
            </form>
          )}
        </div>
      </div>
    </header>
  );
}
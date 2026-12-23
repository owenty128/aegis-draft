import { useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import type { AdaptedBuild, AdaptedItemSlot } from '../engine/buildAdapter';
import { THREAT_LABELS } from '../engine/draftScorer';
import { formatBuildClipboard, formatGold, getItemIconUrl } from '../engine/dotaExport';
import type { HeroRecord, Role } from '../types/dota';

interface BuildMatrixProps {
  hero: HeroRecord;
  role: Role;
  build: AdaptedBuild | null;
  onCopyShareLink: () => Promise<void>;
}

function ItemIcon({ slot }: { slot: AdaptedItemSlot }) {
  const [broken, setBroken] = useState(false);

  if (broken) {
    return (
      <div className="w-11 h-8 border border-outline-variant bg-surface-dim flex items-center justify-center shrink-0">
        <span className="font-mono text-[10px] text-primary/70 uppercase">
          {slot.item.name.slice(0, 3)}
        </span>
      </div>
    );
  }

  return (
    <div className={`scanline-thumb w-11 h-8 border shrink-0 ${slot.isAdaptiveSwap ? 'border-primary' : 'border-outline-variant'}`}>
      <img
        src={getItemIconUrl(slot.item)}
        alt={slot.item.name}
        onError={() => setBroken(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

function PhaseRow({
  code,
  timing,
  slots,
  highlighted = false,
}: {
  code: string;
  timing: string;
  slots: AdaptedItemSlot[];
  highlighted?: boolean;
}) {
  const phaseGold = slots.reduce((sum, s) => sum + s.item.cost, 0);

  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-12 gap-gutter-md py-gutter-md ${
        highlighted ? 'border border-outline-variant bg-surface-container/60 px-gutter-md my-gutter-xs' : 'border-b border-outline-variant/60'
      }`}
    >
      <div className="md:col-span-3">
        <div className="font-mono text-mono-md text-primary">{code}</div>
        <div className="font-mono text-mono-sm text-on-surface-variant mt-gutter-xs">{timing}</div>
        <div className="font-mono text-[11px] text-gold mt-1">{formatGold(phaseGold)}</div>
      </div>

      <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        {slots.map((s) => (
          <div key={s.item.id} className="flex items-start gap-gutter-sm">
            <ItemIcon slot={s} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-title text-title-md text-primary font-bold">{s.item.name}</span>
                <span className="font-mono text-[11px] text-on-surface-variant">{formatGold(s.item.cost)}</span>
                {s.isAdaptiveSwap && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 border border-primary/70 text-primary uppercase">
                    Адаптив
                  </span>
                )}
              </div>
              <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs leading-relaxed">
                {s.reason}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BuildMatrix({ hero, role, build, onCopyShareLink }: BuildMatrixProps) {
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  if (!build) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(formatBuildClipboard(hero, role, build));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    await onCopyShareLink();
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 1800);
  };

  return (
    <section id="build-matrix" className="flex flex-col gap-gutter-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="font-headline text-headline-lg text-primary">Сборка под вражеский пик</h2>
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase tracking-wider">ТАЙМИНГИ И ПРИЧИНЫ</span>
      </div>

      {build.detectedThreats.length > 0 && (
        <div className="flex flex-wrap items-center gap-gutter-xs pb-gutter-xs">
          <span className="font-mono text-mono-sm text-on-surface-variant mr-gutter-xs">УГРОЗЫ ПИКА:</span>
          {build.detectedThreats.map((t) => (
            <span key={t.tag} className="font-mono text-mono-sm px-gutter-sm py-0.5 border border-outline-variant text-on-surface-variant">
              {THREAT_LABELS[t.tag]}
            </span>
          ))}
        </div>
      )}

      <PhaseRow code="01 // СТАРТ" timing="00:00 – 08:00" slots={build.start} />
      <PhaseRow code="02 // ЯДРО" timing="11:00 – 19:00" slots={build.core} highlighted />
      <PhaseRow code="03 // ЛЕЙТ" timing="22:00+" slots={build.late} />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm py-gutter-sm border-b border-outline-variant/60 font-mono text-mono-sm">
        <div><span className="text-on-surface-variant block">T1 (0:00)</span><span className="text-primary">{build.neutrals.t1.join(' / ')}</span></div>
        <div><span className="text-on-surface-variant block">T2 (15:00)</span><span className="text-primary">{build.neutrals.t2.join(' / ')}</span></div>
        <div><span className="text-on-surface-variant block">T3 (30:00)</span><span className="text-primary">{build.neutrals.t3.join(' / ')}</span></div>
        <div><span className="text-on-surface-variant block">T4 (50:00)</span><span className="text-primary">{build.neutrals.t4.join(' / ')}</span></div>
        <div><span className="text-on-surface-variant block">ЧАРЫ</span><span className="text-primary">{build.neutrals.enchantment}</span></div>
      </div>

      <div className="pt-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <div className="font-mono text-mono-sm text-on-surface-variant uppercase">ПРОКАЧКА И ТАЛАНТЫ</div>
          <div className="font-mono text-mono-md text-primary mt-gutter-xs">
            {build.skillOrder} • {build.talents}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleShare}
            className="crt-ghost px-gutter-md py-gutter-sm rounded-full font-label text-label-lg text-primary inline-flex items-center justify-center gap-gutter-xs"
          >
            {linkCopied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            {linkCopied ? 'Ссылка скопирована' : 'Ссылка на драфт'}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="crt-cta px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Скопировано!' : 'Копировать сборку в Dota 2'}
          </button>
        </div>
      </div>
    </section>
  );
}
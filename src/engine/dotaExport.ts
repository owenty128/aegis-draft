import type { DraftSlot, HeroRecord, ItemRecord, Role } from '../types/dota';
import type { AdaptedBuild, AdaptedItemSlot } from './buildAdapter';

const ITEM_CDN = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/items';

export function getItemIconUrl(item: ItemRecord): string {
  return `${ITEM_CDN}/${item.iconSlug ?? item.id}.png`;
}

export function formatGold(value: number): string {
  return value.toLocaleString('ru-RU') + ' G';
}

function sanitizeVdf(text: string): string {
  return text.replace(/\\/g, '/').replace(/"/g, "'").replace(/[\r\n]+/g, ' ').trim();
}

function toValveItemName(item: ItemRecord): string {
  return `item_${item.iconSlug ?? item.id}`;
}

function getGuideRoleToken(role: Role): string {
  switch (role) {
    case 1:
    case 2:
      return '#DOTA_HeroGuide_Role_Core';
    case 3:
      return '#DOTA_HeroGuide_Role_OffLane';
    case 4:
      return '#DOTA_HeroGuide_Role_Roaming';
    case 5:
      return '#DOTA_HeroGuide_Role_Support';
  }
}

function renderItemSection(title: string, slots: AdaptedItemSlot[], indent: string): string {
  const lines = slots.map((s) => `${indent}\t"item"\t\t"${toValveItemName(s.item)}"`).join('\n');
  return `${indent}"${title}"\n${indent}{\n${lines}\n${indent}}`;
}

export function generateDotaBuildVdf(hero: HeroRecord, role: Role, build: AdaptedBuild): string {
  const ts = Math.floor(Date.now() / 1000);
  const title = sanitizeVdf(`AegisDraft 7.42a — ${hero.name} (Pos ${role})`);
  const overview = sanitizeVdf(
    `Прокачка: ${build.skillOrder} | Таланты: ${build.talents} | Нейтралки: T1 ${build.neutrals.t1.join('/')} / T2 ${build.neutrals.t2.join('/')} / T3 ${build.neutrals.t3.join('/')} / T4 ${build.neutrals.t4.join('/')} (${build.neutrals.enchantment})`
  );

  const tooltipLines: string[] = [];
  const seen = new Set<string>();
  for (const s of [...build.start, ...build.core, ...build.late]) {
    const key = toValveItemName(s.item);
    if (seen.has(key)) continue;
    seen.add(key);
    tooltipLines.push(`\t\t\t"${key}"\t\t"${sanitizeVdf(s.reason)}"`);
  }

  return [
    '"guidedata"',
    '{',
    `\t"Hero"\t\t"${sanitizeVdf(hero.slug)}"`,
    `\t"Title"\t\t"${title}"`,
    `\t"Role"\t\t"${getGuideRoleToken(role)}"`,
    '\t"GameplayVersion"\t\t"7.42a"',
    `\t"Overview"\t\t"${overview}"`,
    '\t"GuideRevision"\t\t"1"',
    '\t"AssociatedWorkshopItemID"\t\t"0"',
    '\t"OriginalCreatorID"\t\t"0"',
    '\t"GuideFormatVersion"\t\t"2"',
    `\t"TimeUpdated"\t\t"${ts}"`,
    `\t"TimeCreated"\t\t"${ts}"`,
    '\t"ItemBuild"',
    '\t{',
    '\t\t"Items"',
    '\t\t{',
    renderItemSection('#DOTA_Item_Build_Starting_Items', build.start, '\t\t\t'),
    renderItemSection('#DOTA_Item_Build_Core_Items', build.core, '\t\t\t'),
    renderItemSection('#DOTA_Item_Build_Luxury', build.late, '\t\t\t'),
    '\t\t}',
    '\t\t"ItemTooltips"',
    '\t\t{',
    ...tooltipLines,
    '\t\t}',
    '\t}',
    '\t"AbilityBuild"',
    '\t{',
    '\t\t"AbilityOrder"',
    '\t\t{',
    '\t\t}',
    '\t\t"AbilityTooltips"',
    '\t\t{',
    '\t\t}',
    '\t}',
    '}',
    '',
  ].join('\n');
}

export function generateDotaItembuildTxt(hero: HeroRecord, role: Role, build: AdaptedBuild): string {
  const title = sanitizeVdf(`AegisDraft 7.42a — ${hero.name} (Pos ${role})`);
  return [
    '"itembuilds"',
    '{',
    '\t"author"\t\t"AegisDraft 7.42a"',
    `\t"hero"\t\t"npc_dota_hero_${sanitizeVdf(hero.slug)}"`,
    `\t"Title"\t\t"${title}"`,
    '\t"Items"',
    '\t{',
    renderItemSection('#DOTA_Item_Build_Starting_Items', build.start, '\t\t'),
    renderItemSection('#DOTA_Item_Build_Core_Items', build.core, '\t\t'),
    renderItemSection('#DOTA_Item_Build_Luxury', build.late, '\t\t'),
    '\t}',
    '}',
    '',
  ].join('\n');
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatBuildClipboard(hero: HeroRecord, role: Role, build: AdaptedBuild): string {
  const fmt = (arr: AdaptedBuild['start']) =>
    arr.map((s) => `${s.item.name} (${formatGold(s.item.cost)} — ${s.reason})`).join(' | ');
  return [
    `AEGISDRAFT // 7.42a — ${hero.name} (Pos ${role})`,
    `01 СТАРТ (00:00-08:00): ${fmt(build.start)}`,
    `02 ЯДРО  (11:00-19:00): ${fmt(build.core)}`,
    `03 ЛЕЙТ  (22:00+):      ${fmt(build.late)}`,
    `НЕЙТРАЛКИ: T1 ${build.neutrals.t1.join('/')} | T2 ${build.neutrals.t2.join('/')} | T3 ${build.neutrals.t3.join('/')} | T4 ${build.neutrals.t4.join('/')} (${build.neutrals.enchantment})`,
    `ПРОКАЧКА: ${build.skillOrder} • ТАЛАНТЫ: ${build.talents}`,
  ].join('\n');
}

export function encodeDraftHash(
  radiant: DraftSlot[],
  dire: DraftSlot[],
  selectedSlug: string,
  roleFilter: Role | 'all'
): string {
  const r = radiant.map((s) => s.heroSlug ?? '').join(',');
  const d = dire
    .map((s) => `${s.heroSlug ?? ''}:${s.pinnedThreat ? 1 : 0}:${s.selectedBuildId ?? ''}`)
    .join(',');
  return `#r=${encodeURIComponent(r)}&d=${encodeURIComponent(d)}&h=${encodeURIComponent(selectedSlug)}&f=${roleFilter}`;
}

export function decodeDraftHash(
  hash: string,
  heroesBySlug: Map<string, HeroRecord>
): {
  radiant: DraftSlot[];
  dire: DraftSlot[];
  selectedSlug: string;
  roleFilter: Role | 'all';
} | null {
  if (!hash || !hash.startsWith('#r=')) return null;
  try {
    const params = new URLSearchParams(hash.slice(1));
    const rList = (params.get('r') ?? '').split(',');
    const dList = (params.get('d') ?? '').split(',');
    if (rList.length !== 5 || dList.length !== 5) return null;

    const roles: Role[] = [1, 2, 3, 4, 5];
    const radiant: DraftSlot[] = rList.map((slug, i) => ({
      heroSlug: heroesBySlug.has(slug) ? slug : null,
      role: roles[i],
    }));
    const dire: DraftSlot[] = dList.map((chunk, i) => {
      const [slug, pin, buildId] = chunk.split(':');
      return {
        heroSlug: heroesBySlug.has(slug) ? slug : null,
        role: roles[i],
        pinnedThreat: pin === '1',
        selectedBuildId: buildId || undefined,
      };
    });

    const fRaw = params.get('f');
    const roleFilter: Role | 'all' =
      fRaw === '1' || fRaw === '2' || fRaw === '3' || fRaw === '4' || fRaw === '5'
        ? (Number(fRaw) as Role)
        : 'all';
    const hRaw = params.get('h') ?? 'axe';

    return {
      radiant,
      dire,
      selectedSlug: heroesBySlug.has(hRaw) ? hRaw : 'axe',
      roleFilter,
    };
  } catch {
    return null;
  }
}

export async function fetchOpenDotaMatch(matchId: string, heroes: HeroRecord[]) {
  const cleanId = matchId.replace(/\D/g, '');
  if (!cleanId) throw new Error('Введи числовой ID матча');
  const res = await fetch(`https://api.opendota.com/api/matches/${cleanId}`);
  if (!res.ok) throw new Error(`OpenDota ответил ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data.players)) throw new Error('Матч не найден или скрыт');

  const byId = new Map(heroes.map((h) => [h.id, h.slug]));
  const radiant: (string | null)[] = [];
  const dire: (string | null)[] = [];

  for (const p of data.players) {
    const slug = byId.get(p.hero_id) ?? null;
    if (p.player_slot < 128) radiant.push(slug);
    else dire.push(slug);
  }
  return { radiant: radiant.slice(0, 5), dire: dire.slice(0, 5) };
}
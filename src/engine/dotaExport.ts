import type { HeroRecord, Role } from '../types/dota';
import type { AdaptedBuild } from './buildAdapter';

export function formatBuildClipboard(hero: HeroRecord, role: Role, build: AdaptedBuild): string {
  const fmt = (arr: AdaptedBuild['start']) => arr.map((s) => `${s.item.name} (${s.reason})`).join(' | ');
  return [
    `AEGISDRAFT // 7.42a — ${hero.name} (Pos ${role})`,
    `01 СТАРТ (00:00-08:00): ${fmt(build.start)}`,
    `02 ЯДРО  (11:00-19:00): ${fmt(build.core)}`,
    `03 ЛЕЙТ  (22:00+):      ${fmt(build.late)}`,
    `НЕЙТРАЛКИ: T1 ${build.neutrals.t1.join('/')} | T2 ${build.neutrals.t2.join('/')} | T3 ${build.neutrals.t3.join('/')} | T4 ${build.neutrals.t4.join('/')} (${build.neutrals.enchantment})`,
    `ПРОКАЧКА: ${build.skillOrder} • ТАЛАНТЫ: ${build.talents}`,
  ].join('\n');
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
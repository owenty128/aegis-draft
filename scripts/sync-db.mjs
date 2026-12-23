import fs from 'node:fs/promises';
import path from 'node:path';

const OPENDOTA = 'https://api.opendota.com/api';
const CDN = 'https://cdn.cloudflare.steamstatic.com';

async function main() {
  const heroesPath = path.resolve('src/data/heroes.json');
  const existing = JSON.parse(await fs.readFile(heroesPath, 'utf8').catch(() => '[]'));
  const existingBySlug = new Map(existing.map((h) => [h.slug, h]));

  const res = await fetch(`${OPENDOTA}/heroStats`);
  if (!res.ok) throw new Error(`OpenDota HTTP ${res.status}`);
  const stats = await res.json();

  const merged = stats.map((h) => {
    const slug = h.name.replace('npc_dota_hero_', '');
    const prev = existingBySlug.get(slug);
    const picks = (h['7_pick'] ?? 0) + (h['8_pick'] ?? 0);
    const wins = (h['7_win'] ?? 0) + (h['8_win'] ?? 0);
    const wr = picks > 0 ? Number(((wins / picks) * 100).toFixed(1)) : 50.0;

    if (prev) {
      return { ...prev, id: h.id, baseWinrate: wr, portraitUrl: `${CDN}${h.img}` };
    }

    const isSupport = h.roles?.includes('Support');
    const isCarry = h.roles?.includes('Carry');
    const defaultRole = isCarry ? 1 : isSupport ? 5 : 3;

    return {
      id: h.id,
      slug,
      name: h.localized_name,
      attr: h.primary_attr,
      roles: [defaultRole],
      profileLabel: (h.roles?.slice(0, 2).join(' • ') || 'Универсал'),
      powerSpike: isCarry ? '22–40 мин' : '12–28 мин',
      baseWinrate: wr,
      portraitUrl: `${CDN}${h.img}`,
      draftNeedsProvided: h.roles?.includes('Disabler') ? ['stun'] : [],
      threats: h.roles?.includes('Nuker') ? ['magic_burst'] : ['phys_sustained'],
      innateCounters: [],
      probableBuilds: [
        {
          id: `${slug}_std`,
          label: isSupport ? 'Bloodslinger + Glimmer + Force' : 'Treads + BKB + Core',
          role: defaultRole,
          probability: 1,
          items: isSupport ? ['bloodslinger', 'glimmer_cape', 'force_staff'] : ['power_treads', 'bkb'],
          extraThreats: h.roles?.includes('Nuker') ? ['magic_burst'] : ['phys_sustained']
        }
      ],
      builds: {
        [defaultRole]: {
          role: defaultRole,
          start: isSupport ? ['bloodslinger', 'arcane_boots'] : ['power_treads', 'dragon_lance'],
          core: isSupport ? ['glimmer_cape', 'aghanims_shard'] : ['manta', 'bkb'],
          late: isSupport ? ['caduceus', 'octarine_core'] : ['abyssal_blade', 'skadi'],
          situationalPool: ['bkb', 'shivas_guard', 'lotus_orb', 'monkey_king_bar', 'silver_edge', 'skypiercer', 'nullifier', 'force_staff'],
          skillOrder: 'Q → W → E → R',
          talents: '10L · 15R · 20L · 25R',
          neutrals: { t1: ['Kobold Cup'], t2: ['Psychic Headband'], t3: ['Vile Phial'], t4: ['Flicker'], enchantment: 'Quickened / Timeless' }
        }
      }
    };
  });

  for (const h of existing) {
    if (!merged.some((m) => m.slug === h.slug)) merged.push(h);
  }

  await fs.writeFile(heroesPath, JSON.stringify(merged, null, 2), 'utf8');
  console.log(`Готово! В базе теперь ${merged.length} героев.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
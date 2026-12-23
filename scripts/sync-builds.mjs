import fs from 'node:fs/promises';
import path from 'node:path';

const OPENDOTA = 'https://api.opendota.com/api';
const DELAY_MS = 1100; // безопасный лимит < 60 запросов/мин без API-ключа

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJsonWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    const res = await fetch(url);
    if (res.ok) return res.json();
    if (res.status === 404) return null;
    if (res.status === 429 || res.status >= 500) {
      const wait = 15000 * (i + 1);
      console.log(`    [!] HTTP ${res.status}, жду ${wait / 1000}с...`);
      await sleep(wait);
      continue;
    }
    throw new Error(`HTTP ${res.status} on ${url}`);
  }
  return null;
}

const REMOVED_IN_742 = new Set(['javelin', 'khanda', 'helm_of_the_overlord']);

const BOOTS_START = new Set([
  'power_treads',
  'phase_boots',
  'arcane_boots',
  'tranquil_boots',
]);

const BOOTS_UPGRADED = new Set([
  'travel_boots',
  'travel_boots_2',
  'guardian_greaves',
  'boots_of_bearing',
  'sabatons_of_mordiggian',
]);

const IGNORED_SLUGS = new Set([
  ...REMOVED_IN_742,
  'tango', 'tango_single', 'clarity', 'flask', 'enchanted_mango', 'faerie_fire',
  'branches', 'smoke_of_deceit', 'ward_observer', 'ward_sentry', 'ward_dispenser',
  'dust', 'tpscroll', 'cheese', 'refresher_shard', 'aegis', 'famango',
  'great_famango', 'greater_famango', 'blood_grenade', 'infused_raindrop', 'gem',
  'boots', 'blades_of_attack', 'belt_of_strength', 'band_of_elvenskin', 'robe',
  'gloves', 'chainmail', 'platemail', 'helm_of_iron_will', 'cloak',
  'talisman_of_evasion', 'ring_of_health', 'void_stone', 'perseverance',
  'ring_of_protection', 'ring_of_regen', 'sobi_mask', 'circlet', 'mantle',
  'slippers', 'gauntlets', 'magic_stick', 'quelling_blade', 'wind_lace',
  'blight_stone', 'orb_of_venom', 'orb_of_frost', 'orb_of_blight', 'fluffy_hat',
  'crown', 'diadem', 'cornucopia', 'tiara_of_selemene', 'ogre_axe',
  'blade_of_alacrity', 'staff_of_wizardry', 'mithril_hammer', 'broadsword',
  'claymore', 'demon_edge', 'reaver', 'eaglesong', 'mystic_staff', 'sacred_relic',
  'hyperstone', 'ultimate_orb', 'point_booster', 'vitality_booster',
  'energy_booster', 'soul_booster', 'quarterstaff', 'blitz_knuckles',
  'shadow_amulet', 'morbid_mask', 'voodoo_mask', 'buckler', 'ring_of_basilius',
  'headdress', 'sage_mask', 'lifesteal', 'splintmail', 'chasm_stone', 'shawl',
  'wizard_hat', 'travel_boots_2', 'ultimate_scepter_roshan', 'aghanims_shard_roshan',
]);

// Авто-теги для популярных предметов из OpenDota, которых ещё нет в items.json
const AUTO_ITEM_META = {
  greater_crit: { counters: [], defaultReason: 'Максимальный физ-урон и криты в лейте', counterReasons: {} },
  butterfly: { counters: ['armor_block'], defaultReason: 'Скорость атаки, ловкость и 30% уклонения', counterReasons: { phys_sustained: 'Даёт уклонение и броню против физ-тычек' } },
  satanic: { counters: ['strong_dispel'], defaultReason: 'Вампиризм и снятие дебаффов в затяжной драке', counterReasons: { hard_lockdown: 'Сбрасывает дебаффы и возвращает ХП' } },
  bfury: { counters: ['aoe_clear'], defaultReason: 'Быстрый фарм и сплеш против иллюзий/саммонов', counterReasons: { illusions: 'Сплеш ускоряет зачистку копий и саммонов' } },
  radiance: { counters: ['aoe_clear'], defaultReason: 'AoE-поджог, фарм и промахи по врагам', counterReasons: { illusions: 'Выжигает иллюзии и снижает их точность' } },
  assault: { counters: ['armor_shred', 'armor_block'], defaultReason: 'Командная броня, скорость атаки и срез брони', counterReasons: { high_armor: 'Срезает броню и усиливает пуш команды', phys_sustained: 'Добавляет броню союзникам' } },
  heart: { counters: [], defaultReason: 'Огромный запас ХП и регенерация', counterReasons: {} },
  sphere: { counters: ['strong_dispel'], defaultReason: 'Блок ключевых направленных способностей', counterReasons: { hard_lockdown: 'Срывает первую направленную инициацию' } },
  aeon_disk: { counters: ['strong_dispel'], defaultReason: 'Сейв от мгновенного берста с диспелом', counterReasons: { magic_burst: 'Спасает от ваншота за прокаст', hard_lockdown: 'Развеивает контроль при просадке ХП' } },
  hurricane_pike: { counters: ['strong_dispel'], defaultReason: 'Дистанция, статы и разрыв фокуса', counterReasons: { mobility: 'Отталкивает инициатора и сохраняет позицию' } },
  cyclone: { counters: ['interrupt', 'strong_dispel'], defaultReason: 'Диспел, срыв каста и сейв в воздухе', counterReasons: { channeling: 'Сбивает прерываемый каст', hard_lockdown: 'Снимает дебаффы и выигрывает время' } },
  wind_waker: { counters: ['strong_dispel', 'interrupt'], defaultReason: 'Сильный позиционный сейв и перемещение в ветрах', counterReasons: { hard_lockdown: 'Вытаскивает себя или союзника из фокуса' } },
  orchid: { counters: ['instant_disable', 'interrupt'], defaultReason: 'Сайленс и усиление урона по одиночной цели', counterReasons: { mobility: 'Закрывает мобильных героев сайленсом' } },
  invis_sword: { counters: [], defaultReason: 'Инициация и выход через невидимость', counterReasons: {} },
  diffusal_blade: { counters: [], defaultReason: 'Выжигание маны и замедление (работает на иллюзиях)', counterReasons: {} },
  disperser: { counters: ['strong_dispel'], defaultReason: 'Диспел, ускорение и сжигание маны', counterReasons: { hard_lockdown: 'Сбрасывает замедления и сайленсы' } },
  echo_sabre: { counters: [], defaultReason: 'Двойная тычка, манареген и замедление', counterReasons: {} },
  witch_blade: { counters: [], defaultReason: 'Броня, скорость атаки и урон от интеллекта', counterReasons: {} },
  parasma: { counters: [], defaultReason: 'Срез маг-резиста и высокий берст с тычек', counterReasons: {} },
  armlet: { counters: ['armor_block'], defaultReason: 'Дешёвый урон, броня и выживаемость в мидгейме', counterReasons: {} },
  gleipnir: { counters: ['instant_disable', 'aoe_clear'], defaultReason: 'Массовые руты и зачистка волн', counterReasons: { mobility: 'Ловит мобильные цели в области', illusions: 'Быстро чистит копии молниями' } },
  rod_of_atos: { counters: ['instant_disable'], defaultReason: 'Дистанционный рут против мобильных целей', counterReasons: { mobility: 'Фиксирует цель до нажатия эскейпа' } },
  refresher: { counters: [], defaultReason: 'Повтор ключевых ультимейтов и BKB', counterReasons: {} },
  mage_slayer: { counters: ['magic_immunity'], defaultReason: 'Срезает исходящий маг-урон врагов', counterReasons: { magic_burst: 'Урезает урон прокаста на 40%' } },
  eternal_shroud: { counters: ['magic_immunity'], defaultReason: 'Сопротивление магии и мана от входящего урона', counterReasons: { magic_burst: 'Гасит затяжной магический урон' } },
  sange_and_yasha: { counters: ['strong_dispel'], defaultReason: 'Плотность, скорость и сопротивление замедлениям', counterReasons: {} },
  yasha_and_kaya: { counters: [], defaultReason: 'Скорость каста, мобильность и маг-урон', counterReasons: {} },
  guardian_greaves: { counters: ['strong_dispel'], defaultReason: 'Командный хил, мана и диспел', counterReasons: { hard_lockdown: 'Снимает дебаффы с владельца и хилит команду' } },
  boots_of_bearing: { counters: ['strong_dispel'], defaultReason: 'Командное ускорение и выход из замедлений', counterReasons: {} },
  travel_boots: { counters: [], defaultReason: 'Глобальная мобильность и сплитпуш', counterReasons: {} },
  solar_crest: { counters: ['armor_block'], defaultReason: 'Барьер, броня и скорость атаки союзнику', counterReasons: { phys_sustained: 'Поглощает физ-урон на ключевом коре' } },
  mekansm: { counters: [], defaultReason: 'Ранний командный хил под пуш', counterReasons: {} },
  vladmir: { counters: ['armor_block'], defaultReason: 'Аура вампиризма и урона команде', counterReasons: {} },
  falcon_blade: { counters: [], defaultReason: 'Урон, ХП и манареген для темпа на линии', counterReasons: {} },
  soul_ring: { counters: [], defaultReason: 'Бесплатная мана для фарма и разменов', counterReasons: {} },
  urn_of_shadows: { counters: ['anti_heal'], defaultReason: 'Заряды на добор урона или хил', counterReasons: { high_heal: 'Переходит в Spirit Vessel против хила' } },
  phylactery: { counters: [], defaultReason: 'Усиление направленных скиллов (переходит в Caduceus)', counterReasons: {} },
  maelstrom: { counters: ['aoe_clear'], defaultReason: 'Ускорение фарма и зачистка пачек', counterReasons: { illusions: 'Молнии пробивают копии и саммоны' } },
  hand_of_midas: { counters: [], defaultReason: 'Ускорение опыта и золота в жадную игру', counterReasons: {} },
  bottle: { counters: [], defaultReason: 'Контроль рун и сустейн на миде', counterReasons: {} },
  magic_wand: { counters: [], defaultReason: 'Мгновенный бурст ХП и маны в стычках', counterReasons: {} },
  bracer: { counters: [], defaultReason: 'Ранний жир и урон на линии', counterReasons: {} },
  wraith_band: { counters: [], defaultReason: 'Броня и скорость атаки на линии', counterReasons: {} },
  null_talisman: { counters: [], defaultReason: 'Манареген и статы для спама кнопками', counterReasons: {} },
  heavens_halberd: { counters: ['disarm'], defaultReason: 'Обезоруживание под грейд в Skypiercer', counterReasons: { phys_crit: 'Выключает физ-атаку вражеского кора' } },
  dagon: { counters: [], defaultReason: 'Точечный магический берст', counterReasons: {} },
  dagon_5: { counters: [], defaultReason: 'Максимальный точечный маг-берст', counterReasons: {} },
  bloodstone: { counters: [], defaultReason: 'Огромный вампиризм заклинаниями и манапул', counterReasons: {} },
  kaya: { counters: [], defaultReason: 'Базовое усиление заклинаний и маны', counterReasons: {} },
  sange: { counters: [], defaultReason: 'Базовая плотность и усиление хила', counterReasons: {} },
  yasha: { counters: [], defaultReason: 'Скорость фарма, атаки и бега', counterReasons: {} },
  pavise: { counters: ['armor_block'], defaultReason: 'Физ-барьер союзнику на линии', counterReasons: { phys_sustained: 'Поглощает ранний физ-урон' } },
  veil_of_discord: { counters: [], defaultReason: 'Ранний маг-амп и броня (переходит в Shiva)', counterReasons: {} },
  witch_blade: { counters: [], defaultReason: 'Броня, скорость атаки и маг-урон с тычек', counterReasons: {} },
};

// Какие ThreatTag добавляет предмет, когда его покупает ВРАГ
const ITEM_ENEMY_THREATS = {
  desolator: ['phys_crit'],
  greater_crit: ['phys_crit'],
  bloodthorn: ['phys_crit'],
  butterfly: ['evasion', 'phys_sustained'],
  radiance: ['evasion'],
  manta: ['illusions'],
  satanic: ['high_heal', 'phys_sustained'],
  heart: ['high_heal'],
  bloodstone: ['high_heal'],
  guardian_greaves: ['high_heal', 'save_mechanic'],
  mekansm: ['high_heal'],
  glimmer_cape: ['save_mechanic'],
  force_staff: ['save_mechanic'],
  caduceus: ['save_mechanic'],
  sphere: ['save_mechanic'],
  aeon_disk: ['save_mechanic'],
  cyclone: ['save_mechanic'],
  wind_waker: ['save_mechanic'],
  lotus_orb: ['save_mechanic'],
  solar_crest: ['save_mechanic'],
  invis_sword: ['invis', 'mobility'],
  silver_edge: ['invis'],
  blink: ['mobility'],
  hurricane_pike: ['mobility'],
  disperser: ['mobility'],
  travel_boots: ['mobility'],
  sheepstick: ['hard_lockdown'],
  abyssal_blade: ['hard_lockdown'],
  orchid: ['hard_lockdown'],
  gleipnir: ['hard_lockdown'],
  rod_of_atos: ['hard_lockdown'],
  ethereal_blade: ['magic_burst'],
  witch_blade: ['magic_burst'],
  parasma: ['magic_burst'],
  kaya_and_sange: ['magic_burst'],
  yasha_and_kaya: ['magic_burst'],
  dagon: ['magic_burst'],
  dagon_5: ['magic_burst'],
  assault: ['high_armor'],
  shivas_guard: ['high_armor'],
  crimson_guard: ['high_armor'],
  blade_mail: ['high_armor'],
};

function isPlaceholderHero(hero) {
  return (
    Array.isArray(hero.probableBuilds) &&
    hero.probableBuilds.length === 1 &&
    hero.probableBuilds[0].id === `${hero.slug}_std`
  );
}

function inferPhase(slug, bucket, cost) {
  if (BOOTS_START.has(slug)) return 'start';
  if (bucket === 'early' || cost <= 2050) return 'start';
  if (bucket === 'late' && cost >= 4200) return 'late';
  if (cost >= 4350) return 'late';
  return 'core';
}

function formatBuildLabel(ids, itemsById) {
  return ids
    .slice(0, 3)
    .map((id) => itemsById.get(id)?.name ?? id)
    .join(' + ');
}

function collectExtraThreats(localIds) {
  const out = new Set();
  for (const id of localIds) {
    const mapped = ITEM_ENEMY_THREATS[id] ?? [];
    for (const t of mapped) out.add(t);
  }
  return [...out].slice(0, 3);
}

function sortPopularityBucket(rawMap, itemIdsMap, constantsItems, slugToLocalId, itemsById) {
  if (!rawMap || typeof rawMap !== 'object') return [];
  const rows = [];

  for (const [idStr, count] of Object.entries(rawMap)) {
    const slug = itemIdsMap[idStr];
    if (!slug || !count || slug.startsWith('recipe_') || IGNORED_SLUGS.has(slug)) continue;
    const meta = constantsItems[slug];
    const localId = slugToLocalId.get(slug);
    const cost = itemsById.get(localId)?.cost ?? meta?.cost ?? 0;
    if (cost < 450) continue;
    rows.push({ slug, count: Number(count), cost, dname: meta?.dname ?? slug });
  }

  return rows.sort((a, b) => b.count - a.count);
}

async function main() {
  const updateAll = process.argv.includes('--all');
  const forceManual = process.argv.includes('--force-manual');
  const manualPath = path.resolve('src/data/patch-742a-manual.json');
  const manual = JSON.parse(await fs.readFile(manualPath, 'utf8').catch(() => '{"heroes":{},"extraHeroes":{}}'));
  const pinnedSlugs = new Set([
    ...Object.keys(manual.heroes ?? {}),
    ...Object.keys(manual.extraHeroes ?? {}),
  ]);
  const heroesPath = path.resolve('src/data/heroes.json');
  const itemsPath = path.resolve('src/data/items.json');

  const heroes = JSON.parse(await fs.readFile(heroesPath, 'utf8'));
  const items = JSON.parse(await fs.readFile(itemsPath, 'utf8'));

  console.log('Загружаю справочник предметов OpenDota...');
  const [itemIdsMap, constantsItems] = await Promise.all([
    fetchJsonWithRetry(`${OPENDOTA}/constants/item_ids`),
    fetchJsonWithRetry(`${OPENDOTA}/constants/items`),
  ]);

  if (!itemIdsMap || !constantsItems) {
    throw new Error('Не удалось загрузить constants/items из OpenDota.');
  }

  const itemsById = new Map();
  const slugToLocalId = new Map();
  for (const item of items) {
    itemsById.set(item.id, item);
    slugToLocalId.set(item.id, item.id);
    if (item.iconSlug) slugToLocalId.set(item.iconSlug, item.id);
  }

  let addedItems = 0;
  const ensureItem = (slug, bucket) => {
    if (slugToLocalId.has(slug)) return slugToLocalId.get(slug);
    const meta = constantsItems[slug];
    if (!meta || !meta.dname || !meta.cost || meta.cost < 450) return null;

    const auto = AUTO_ITEM_META[slug] ?? { counters: [], defaultReason: 'Популярный слот по статистике OpenDota', counterReasons: {} };
    const record = {
      id: slug,
      name: meta.dname,
      cost: meta.cost,
      phase: inferPhase(slug, bucket, meta.cost),
      counters: auto.counters,
      counterReasons: auto.counterReasons,
      defaultReason: auto.defaultReason,
    };
    items.push(record);
    itemsById.set(slug, record);
    slugToLocalId.set(slug, slug);
    addedItems++;
    return slug;
  };

  const targets = heroes.filter(
    (h) =>
      h.id &&
      h.id < 200 &&
      (forceManual || !pinnedSlugs.has(h.slug)) &&
      (updateAll || isPlaceholderHero(h))
  );
  console.log(`К обновлению: ${targets.length} из ${heroes.length} героев (~${Math.ceil((targets.length * DELAY_MS) / 60000)} мин)...`);

  let updatedHeroes = 0;

  for (let i = 0; i < targets.length; i++) {
    const hero = targets[i];
    const pop = await fetchJsonWithRetry(`${OPENDOTA}/heroes/${hero.id}/itemPopularity`);
    if (!pop) {
      await sleep(DELAY_MS);
      continue;
    }

    const earlyRows = sortPopularityBucket(pop.early_game_items, itemIdsMap, constantsItems, slugToLocalId, itemsById);
    const midRows = sortPopularityBucket(pop.mid_game_items, itemIdsMap, constantsItems, slugToLocalId, itemsById);
    const lateRows = sortPopularityBucket(pop.late_game_items, itemIdsMap, constantsItems, slugToLocalId, itemsById);

    const used = new Set();
    const takeIds = (rows, limit, predicate = () => true) => {
      const picked = [];
      for (const r of rows) {
        if (picked.length >= limit) break;
        if (!predicate(r)) continue;
        const localId = slugToLocalId.get(r.slug) ?? r.slug;
        if (used.has(localId)) continue;
        const bucket = rows === earlyRows ? 'early' : rows === midRows ? 'mid' : 'late';
        const ensured = ensureItem(r.slug, bucket);
        if (!ensured || used.has(ensured)) continue;
        used.add(ensured);
        picked.push(ensured);
      }
      return picked;
    };

    const role = hero.roles?.[0] ?? 3;
    const defaultBoot = role === 4 || role === 5 ? 'arcane_boots' : role === 3 ? 'phase_boots' : 'power_treads';

    // 01 СТАРТ: 1 ботинок + 1 ранний слот
    const bootPick = takeIds(earlyRows, 1, (r) => BOOTS_START.has(r.slug));
    if (bootPick.length === 0) {
      bootPick.push(defaultBoot);
      used.add(defaultBoot);
    }
    const earlyExtra = takeIds(earlyRows, 1, (r) => !BOOTS_START.has(r.slug) && !BOOTS_UPGRADED.has(r.slug));
    if (earlyExtra.length === 0) {
      const fb = takeIds(midRows, 1, (r) => !BOOTS_START.has(r.slug));
      earlyExtra.push(...fb);
    }
    const startIds = [...bootPick, ...earlyExtra].slice(0, 2);

    // 02 ЯДРО: 2 самых частых мид-предмета
    const coreIds = takeIds(midRows, 2, (r) => !BOOTS_START.has(r.slug));
    if (coreIds.length < 2) coreIds.push(...takeIds(lateRows, 2 - coreIds.length, (r) => !BOOTS_START.has(r.slug)));

    // 03 ЛЕЙТ: 2 самых частых лейт-предмета
    const lateIds = takeIds(lateRows, 2, (r) => !BOOTS_START.has(r.slug));
    if (lateIds.length < 2) lateIds.push(...takeIds(midRows, 2 - lateIds.length, (r) => !BOOTS_START.has(r.slug)));

    // Ситуативный пул: следующие популярные слоты героя + профильные контры по роли
    const extraSit = [
      ...takeIds(midRows, 4, (r) => !BOOTS_START.has(r.slug)),
      ...takeIds(lateRows, 4, (r) => !BOOTS_START.has(r.slug)),
    ];
    const roleCounters =
      role === 4 || role === 5
        ? ['glimmer_cape', 'force_staff', 'caduceus', 'lotus_orb', 'spirit_vessel', 'shivas_guard']
        : ['bkb', 'monkey_king_bar', 'silver_edge', 'nullifier', 'skadi', 'lotus_orb', 'shivas_guard', 'skypiercer'];
    const situationalPool = [...new Set([...extraSit, ...roleCounters])].filter(
      (id) => itemsById.has(id) && !startIds.includes(id) && !coreIds.includes(id) && !lateIds.includes(id)
    );

    // Два вероятных вражеских билда: основной (топ) и альтернатива (сдвиг по слотам)
    const mainBuildItems = [...bootPick, ...coreIds, lateIds[0]].filter(Boolean);
    const altCore = extraSit.slice(0, 2);
    const altLate = extraSit.find((id) => itemsById.get(id)?.phase === 'late') ?? lateIds[1];
    const altBuildItems = [...new Set([...bootPick, ...altCore, altLate].filter(Boolean))].slice(0, 4);

    const probableBuilds = [
      {
        id: `${hero.slug}_meta`,
        label: formatBuildLabel(mainBuildItems.slice(1), itemsById) || 'Основная мета',
        role,
        probability: altBuildItems.length >= 2 ? 0.68 : 1.0,
        items: mainBuildItems.slice(0, 4),
        extraThreats: collectExtraThreats(mainBuildItems),
      },
    ];
    if (altBuildItems.length >= 2 && altBuildItems.join(',') !== mainBuildItems.join(',')) {
      probableBuilds.push({
        id: `${hero.slug}_alt`,
        label: formatBuildLabel(altBuildItems.slice(1), itemsById) || 'Альтернатива',
        role,
        probability: 0.32,
        items: altBuildItems,
        extraThreats: collectExtraThreats(altBuildItems),
      });
    }

    const prevBuild = hero.builds?.[role];
    hero.builds = {
      ...(hero.builds ?? {}),
      [role]: {
        role,
        start: startIds,
        core: coreIds,
        late: lateIds,
        situationalPool,
        skillOrder: prevBuild?.skillOrder ?? 'Q → W → E → R',
        talents: prevBuild?.talents ?? '10L · 15R · 20L · 25R',
        neutrals: prevBuild?.neutrals ?? {
          t1: ['Kobold Cup'],
          t2: ['Psychic Headband'],
          t3: ['Vile Phial'],
          t4: ['Flicker'],
          enchantment: 'Quickened / Timeless',
        },
      },
    };
    hero.probableBuilds = probableBuilds;
    updatedHeroes++;

    if ((i + 1) % 10 === 0 || i === targets.length - 1) {
      await fs.writeFile(itemsPath, JSON.stringify(items, null, 2), 'utf8');
      await fs.writeFile(heroesPath, JSON.stringify(heroes, null, 2), 'utf8');
      console.log(`  [${i + 1}/${targets.length}] сохранено (${hero.name}, героев обновлено: ${updatedHeroes}, новых предметов: ${addedItems})`);
    }

    await sleep(DELAY_MS);
  }

  console.log(`\nГотово! Обновлены билды для ${updatedHeroes} героев, в items.json добавлено ${addedItems} предметов.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
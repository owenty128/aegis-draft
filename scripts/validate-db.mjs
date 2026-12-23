import fs from 'node:fs/promises';
import path from 'node:path';

const VALID_ATTRS = new Set(['str', 'agi', 'int', 'all']);
const VALID_ROLES = new Set([1, 2, 3, 4, 5]);
const VALID_PHASES = new Set(['start', 'core', 'late']);
const VALID_THREATS = new Set([
  'evasion', 'phys_crit', 'phys_sustained', 'magic_burst', 'high_heal',
  'save_mechanic', 'illusions', 'channeling', 'hard_lockdown', 'mobility',
  'high_armor', 'passive_dependent', 'madness', 'invis',
]);
const VALID_COUNTERS = new Set([
  'true_strike', 'damage_reflect', 'armor_block', 'magic_immunity',
  'anti_heal', 'save_pierce', 'aoe_clear', 'interrupt', 'strong_dispel',
  'instant_disable', 'armor_shred', 'break', 'disarm', 'true_sight',
]);

async function readJson(relPath) {
  const raw = await fs.readFile(path.resolve(relPath), 'utf8');
  return JSON.parse(raw);
}

async function main() {
  const errors = [];
  const warnings = [];

  const [heroes, items, matchups, manual] = await Promise.all([
    readJson('src/data/heroes.json'),
    readJson('src/data/items.json'),
    readJson('src/data/matchups.json'),
    readJson('src/data/patch-742a-manual.json'),
  ]);

  const removedItems = new Set(manual.removedItems ?? ['javelin', 'khanda', 'helm_of_the_overlord']);

  // Проверка items.json
  const itemIds = new Set();
  for (const item of items) {
    if (!item.id || !item.name) {
      errors.push(`items.json: элемент без id/name -> ${JSON.stringify(item)}`);
      continue;
    }
    if (itemIds.has(item.id)) errors.push(`items.json: дубликат id "${item.id}"`);
    itemIds.add(item.id);
    if (removedItems.has(item.id)) warnings.push(`items.json: присутствует удалённый в 7.42 предмет "${item.id}"`);
    if (!VALID_PHASES.has(item.phase)) errors.push(`items.json: неверная фаза "${item.phase}" у "${item.id}"`);
    for (const c of item.counters ?? []) {
      if (!VALID_COUNTERS.has(c)) errors.push(`items.json: неизвестный counter "${c}" у "${item.id}"`);
    }
  }

  // Проверка heroes.json
  const heroSlugs = new Set();
  const heroIds = new Set();
  for (const h of heroes) {
    if (!h.slug || !h.name) {
      errors.push(`heroes.json: герой без slug/name -> ${JSON.stringify(h)}`);
      continue;
    }
    if (heroSlugs.has(h.slug)) errors.push(`heroes.json: дубликат slug "${h.slug}"`);
    if (heroIds.has(h.id)) warnings.push(`heroes.json: дубликат id ${h.id} ("${h.slug}")`);
    heroSlugs.add(h.slug);
    heroIds.add(h.id);

    if (!VALID_ATTRS.has(h.attr)) errors.push(`heroes.json: неверный attr "${h.attr}" у "${h.slug}"`);
    if (!Array.isArray(h.roles) || h.roles.length === 0) {
      errors.push(`heroes.json: пустые roles у "${h.slug}"`);
    } else {
      for (const r of h.roles) {
        if (!VALID_ROLES.has(r)) errors.push(`heroes.json: неверная роль ${r} у "${h.slug}"`);
      }
    }
    for (const t of h.threats ?? []) {
      if (!VALID_THREATS.has(t)) errors.push(`heroes.json: неизвестный threat "${t}" у "${h.slug}"`);
    }
    for (const c of h.innateCounters ?? []) {
      if (!VALID_COUNTERS.has(c)) errors.push(`heroes.json: неизвестный innateCounter "${c}" у "${h.slug}"`);
    }

    for (const pb of h.probableBuilds ?? []) {
      for (const itemId of pb.items ?? []) {
        if (!itemIds.has(itemId)) errors.push(`heroes.json: "${h.slug}".probableBuilds["${pb.id}"] -> неизвестный предмет "${itemId}"`);
        if (removedItems.has(itemId)) warnings.push(`heroes.json: "${h.slug}".probableBuilds["${pb.id}"] содержит удалённый "${itemId}"`);
      }
      for (const et of pb.extraThreats ?? []) {
        if (!VALID_THREATS.has(et)) errors.push(`heroes.json: "${h.slug}".probableBuilds["${pb.id}"] -> неизвестный threat "${et}"`);
      }
    }

    for (const [roleKey, b] of Object.entries(h.builds ?? {})) {
      if (!b) continue;
      for (const group of ['start', 'core', 'late', 'situationalPool']) {
        for (const itemId of b[group] ?? []) {
          if (!itemIds.has(itemId)) errors.push(`heroes.json: "${h.slug}".builds[${roleKey}].${group} -> неизвестный предмет "${itemId}"`);
          if (removedItems.has(itemId)) warnings.push(`heroes.json: "${h.slug}".builds[${roleKey}].${group} содержит удалённый "${itemId}"`);
        }
      }
    }
  }

  // Проверка patch-742a-manual.json
  for (const [slug, ov] of Object.entries(manual.heroes ?? {})) {
    if (!heroSlugs.has(slug)) warnings.push(`manual: hero override "${slug}" отсутствует в heroes.json`);
    if (ov.attr && !VALID_ATTRS.has(ov.attr)) errors.push(`manual: неверный attr "${ov.attr}" у "${slug}"`);
    for (const t of ov.threats ?? []) {
      if (!VALID_THREATS.has(t)) errors.push(`manual: неизвестный threat "${t}" у "${slug}"`);
    }
    for (const c of ov.innateCounters ?? []) {
      if (!VALID_COUNTERS.has(c)) errors.push(`manual: неизвестный innateCounter "${c}" у "${slug}"`);
    }
  }

  // Проверка matchups.json
  for (const e of matchups.edges ?? []) {
    if (!heroSlugs.has(e.heroSlug)) warnings.push(`matchups.edges: неизвестный heroSlug "${e.heroSlug}"`);
    if (!heroSlugs.has(e.vsSlug)) warnings.push(`matchups.edges: неизвестный vsSlug "${e.vsSlug}"`);
    if (typeof e.advantage !== 'number') errors.push(`matchups.edges: advantage не число (${e.heroSlug} vs ${e.vsSlug})`);
  }

  let matrixCells = 0;
  for (const [slug, row] of Object.entries(matchups.matrix ?? {})) {
    if (!heroSlugs.has(slug)) warnings.push(`matchups.matrix: неизвестный ключ "${slug}"`);
    for (const [vs, tuple] of Object.entries(row ?? {})) {
      if (!Array.isArray(tuple) || tuple.length !== 3 || tuple.some((n) => typeof n !== 'number')) {
        errors.push(`matchups.matrix: битый кортеж ${slug} vs ${vs}`);
      }
      matrixCells++;
    }
  }

  console.log(`\n=== Отчёт validate-db (7.42a) ===`);
  console.log(`Героев: ${heroes.length} | Предметов: ${items.length} | Ручных дуэлей: ${matchups.edges?.length ?? 0} | Ячеек matrix: ${matrixCells}`);
  console.log(`Оверрайдов manual: ${Object.keys(manual.heroes ?? {}).length} heroes + ${Object.keys(manual.extraHeroes ?? {}).length} extraHeroes`);

  if (warnings.length > 0) {
    console.log(`\nПредупреждения (${warnings.length}):`);
    for (const w of warnings.slice(0, 20)) console.log(`  [!] ${w}`);
    if (warnings.length > 20) console.log(`  ... и ещё ${warnings.length - 20}`);
  }

  if (errors.length > 0) {
    console.error(`\nОШИБКИ (${errors.length}):`);
    for (const err of errors) console.error(`  [x] ${err}`);
    process.exit(1);
  }

  console.log('\n[OK] База валидна — ошибок нет.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
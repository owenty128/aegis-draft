import fs from 'node:fs/promises';
import path from 'node:path';

const OPENDOTA = 'https://api.opendota.com/api';
const MIN_GAMES = 20;
const DELAY_MS = 1100; // <= 55 запросов/мин (лимит OpenDota без ключа — 60/мин)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    const res = await fetch(url);
    if (res.ok) return res.json();
    if (res.status === 404) return [];
    if (res.status === 429 || res.status >= 500) {
      const wait = 15000 * (i + 1);
      console.log(`    [!] HTTP ${res.status}, жду ${wait / 1000}с и повторяю...`);
      await sleep(wait);
      continue;
    }
    throw new Error(`HTTP ${res.status} on ${url}`);
  }
  return [];
}

async function main() {
  const fresh = process.argv.includes('--fresh');
  const heroesPath = path.resolve('src/data/heroes.json');
  const matchupsPath = path.resolve('src/data/matchups.json');

  const heroes = JSON.parse(await fs.readFile(heroesPath, 'utf8'));
  const db = JSON.parse(await fs.readFile(matchupsPath, 'utf8'));
  db.matrix = fresh ? {} : (db.matrix ?? {});

  const byId = new Map(heroes.map((h) => [h.id, h]));
  let updated = 0;

  console.log(`Старт загрузки матрицы для ${heroes.length} героев (займёт ~2–3 мин)...`);

  for (let idx = 0; idx < heroes.length; idx++) {
    const hero = heroes[idx];
    if (!hero.id || hero.id > 200) continue; // пропускаем неподтверждённые локальные ID
    if (!fresh && db.matrix[hero.slug] && Object.keys(db.matrix[hero.slug]).length > 10) {
      continue;
    }

    const rows = await fetchWithRetry(`${OPENDOTA}/heroes/${hero.id}/matchups`);
    if (Array.isArray(rows) && rows.length > 0) {
      const rowMap = {};
      const wrA = hero.baseWinrate ?? 50;

      for (const r of rows) {
        const vsHero = byId.get(r.hero_id);
        if (!vsHero || !r.games_played || r.games_played < MIN_GAMES) continue;

        const actualWr = (r.wins / r.games_played) * 100;
        const wrB = vsHero.baseWinrate ?? 50;
        const expected = Math.max(25, Math.min(75, 50 + (wrA - 50) - (wrB - 50)));
        const adv = Number((actualWr - expected).toFixed(1));
        rowMap[vsHero.slug] = [adv, Number(actualWr.toFixed(1)), r.games_played];
      }

      if (Object.keys(rowMap).length > 0) {
        db.matrix[hero.slug] = rowMap;
        updated++;
      }
    }

    if ((idx + 1) % 10 === 0 || idx === heroes.length - 1) {
      db.updatedAt = new Date().toISOString().slice(0, 10);
      await fs.writeFile(matchupsPath, JSON.stringify(db), 'utf8');
      console.log(`  [${idx + 1}/${heroes.length}] сохранено (${hero.name}, обновлено: ${updated})`);
    }

    await sleep(DELAY_MS);
  }

  db.updatedAt = new Date().toISOString().slice(0, 10);
  await fs.writeFile(matchupsPath, JSON.stringify(db), 'utf8');
  console.log(`\nГотово! Матрица покрывает ${Object.keys(db.matrix).length} героев.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
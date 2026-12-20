// V3.1769 — building-alert resource names fell back to the
// raw English key for six traded resources missing from the
// alert name map («جهّز بناء مصدر seeds», «شراء 3 seeds»):
// goldOre, gem, tools, jewelry, oil, seeds. Every traded
// resource now names in Arabic on the alert face.
// Display only.
import { readFileSync } from 'node:fs';
import { alertRoutes, type BuildingAlert } from '../src/game/buildingAlerts';
import { TRADED_RESOURCES } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1769, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31769-alert-resource-name-ar-test.ts'"));

const base: BuildingAlert = {
  cubeId: 7, slot: 0, themeId: 'wheat_farm', kind: 'shortage',
  titleAr: 'x', detailAr: 'x', remedyAr: 'x',
  missingResource: 'seeds', missingQty: 3,
};

// The six formerly-missing names, exactly as the player reads.
for (const [res, nameAr] of [
  ['seeds', 'بذور القمح'], ['goldOre', 'خام الذهب'],
  ['gem', 'أحجار كريمة'], ['tools', 'أدوات'],
  ['jewelry', 'مجوهرات'], ['oil', 'بترول'],
] as const) {
  const routes = alertRoutes({ ...base, missingResource: res });
  const text = routes.map((r) => `${r.labelAr}\n${r.hintAr}`).join('\n');
  ok(`alert routes name ${res} in Arabic`,
    text.includes(nameAr) && !text.includes(res), text);
  ok(`alert routes ${res} lines under 12 words`,
    text.split('\n').every((l) => words(l) < 12), text);
}

// No traded resource leaks its raw key on the alert face.
for (const res of TRADED_RESOURCES) {
  const routes = alertRoutes({ ...base, missingResource: res });
  const text = routes.map((r) => `${r.labelAr}\n${r.hintAr}`).join('\n');
  ok(`alert routes no raw key ${res}`, !text.includes(res), text);
}

const T = Date.UTC(2026, 11, 16, 12);
let t: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  t = gameReducer(t, { type: 'TICK' }) as any;
}
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

// V3.2058 — daily-bond shared-project seats line printed fixed
// feminine-singular adjectives for every count: «مقاعد خاصة
// ممتلئة 1 مقعد وشاغرة 1 مقعد», «ممتلئة 2 مقعدان»,
// «شاغرة 11 مقعدًا», while the counted noun itself agrees and
// sibling adjectives agree via countedVerbAr (V3.2057
// «مشطوب/مشطوبان/مشطوبة»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveDailyBond } from '../src/game/dailyBond';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2058, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32058-daily-bond-seats-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
const owner = fresh.citizens[0];
const worker = fresh.citizens[1];
const cube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
const lineFor = (filled: number, vacant: number) => {
  const state = {
    ...fresh,
    landRequests: [{
      citizenId: owner.id, businessThemeId: 'shop',
      planTotal: 320, totalCost: 320, grantAsk: 40,
    }],
    privateAds: [
      ...Array.from({ length: filled }, (_, i) => ({
        id: `f${i}`, ownerId: owner.id, cubeId: cube.id, themeId: 'shop',
        wage: 12, filledBy: worker.id,
      })),
      ...Array.from({ length: vacant }, (_, i) => ({
        id: `v${i}`, ownerId: owner.id, cubeId: cube.id, themeId: 'shop',
        wage: 12, filledBy: null,
      })),
    ],
  } as unknown as GameState;
  const lines = deriveDailyBond(state).sharedProjectAr.join('\n').split('\n');
  return lines.find((l) => l.includes('مقاعد خاصة')) ?? '';
};

const zero = lineFor(0, 0);
ok('zero feminine plural adjectives stay',
  zero === 'مقاعد خاصة ممتلئة 0 مقعد وشاغرة 0 مقعد — ناس حقيقية', zero);
const one = lineFor(1, 1);
ok('one masculine singular adjectives',
  one === 'مقاعد خاصة ممتلئ 1 مقعد وشاغر 1 مقعد — ناس حقيقية', one);
const two = lineFor(2, 2);
ok('two dual adjectives',
  two === 'مقاعد خاصة ممتلئان 2 مقعدان وشاغران 2 مقعدان — ناس حقيقية', two);
const three = lineFor(3, 2);
ok('three feminine, two dual',
  three === 'مقاعد خاصة ممتلئة 3 مقاعد وشاغران 2 مقعدان — ناس حقيقية', three);
const eleven = lineFor(1, 11);
ok('eleven masculine singular adjective',
  eleven === 'مقاعد خاصة ممتلئ 1 مقعد وشاغر 11 مقعدًا — ناس حقيقية', eleven);
ok('every line under 12 words',
  [zero, one, two, three, eleven].every((l) => words(l) < 12),
  [zero, one, two, three, eleven].join(' | '));

const src = readFileSync('src/game/dailyBond.ts', 'utf8');
ok('source has no fixed filled adjective',
  !src.includes('مقاعد خاصة ممتلئة ${seatsCountAr(filled)}'));
ok('source has no fixed vacant adjective',
  !src.includes('وشاغرة ${seatsCountAr(vacant)}'));
ok('source agrees both adjectives',
  src.includes("countedVerbAr(filled, 'ممتلئ', 'ممتلئان', 'ممتلئة')") &&
  src.includes("countedVerbAr(vacant, 'شاغر', 'شاغران', 'شاغرة')"));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', sim && sim.population >= 0,
  `pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);

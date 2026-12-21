// V3.1880 — remaining «من» denominators (votes/seats/services/
// contracts) printed the nominative dual («أصواته 1 صوت من 2
// صوتان», «مقاعد 1 مقعد من 2 مقعدان», «خلصت 1 عقد من 2 عقدان»)
// while sibling counted faces use the oblique dual after a
// preposition («من 2 بالغين» V3.1879). Now via new
// votesObjectCountAr/seatsObjectCountAr/servicesObjectCountAr/
// contractsObjectCountAr. Display only.
import { readFileSync } from 'node:fs';
import * as countNounAr from '../src/game/countNounAr';
const h = countNounAr as Record<string, unknown>;
const votesObjectCountAr = h.votesObjectCountAr as
  ((n: number) => string) | undefined;
const seatsObjectCountAr = h.seatsObjectCountAr as
  ((n: number) => string) | undefined;
const servicesObjectCountAr = h.servicesObjectCountAr as
  ((n: number) => string) | undefined;
const contractsObjectCountAr = h.contractsObjectCountAr as
  ((n: number) => string) | undefined;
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1880, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31880-oblique-denominators-test.ts'"));

const cases: Array<[string, ((n: number) => string) | undefined,
  Array<[number, string]>]> = [
  ['votes', votesObjectCountAr,
    [[1, '1 صوت'], [2, '2 صوتين'], [3, '3 أصوات'], [11, '11 صوتًا']]],
  ['seats', seatsObjectCountAr,
    [[1, '1 مقعد'], [2, '2 مقعدين'], [3, '3 مقاعد'], [11, '11 مقعدًا']]],
  ['services', servicesObjectCountAr,
    [[1, '1 خدمة'], [2, '2 خدمتين'], [3, '3 خدمات'], [11, '11 خدمة']]],
  ['contracts', contractsObjectCountAr,
    [[1, '1 عقد'], [2, '2 عقدين'], [3, '3 عقود'], [11, '11 عقدًا']]],
];
for (const [name, fn, forms] of cases) {
  for (const [n, want] of forms) {
    ok(`${name} oblique ${want}`, fn?.(n) === want, String(fn?.(n)));
    ok(`line under 12 words ${name} ${want}`,
      words(`واحد من ${want} فعلًا.`) < 12, want);
  }
}

const lore = readFileSync('src/game/ingobiaLore.ts', 'utf8');
ok('no nominative votes denominator',
  !lore.includes('من ${votesCountAr(adults.length)}'));
ok('oblique votes denominator',
  lore.includes('من ${votesObjectCountAr(adults.length)}'));
const bond = readFileSync('src/game/dailyBond.ts', 'utf8');
ok('no nominative seats denominator',
  !bond.includes('من ${seatsCountAr(ads.length)}'));
ok('oblique seats denominator',
  bond.includes('من ${seatsObjectCountAr(ads.length)}'));
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no nominative services denominator',
  !hud.includes('من ${servicesCountAr(earnedServiceThemes.length)}'));
ok('oblique services denominator',
  hud.includes('من ${servicesObjectCountAr(earnedServiceThemes.length)}'));
const supply = readFileSync('src/game/supplyContracts.ts', 'utf8');
ok('no nominative contracts denominator',
  !supply.includes('من ${contractsCountAr(settled.length + breached.length)}'));
ok('oblique contracts denominator',
  supply.includes('من ${contractsObjectCountAr(settled.length + breached.length)}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

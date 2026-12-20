// V3.1755 — inheritance faces printed a fixed counted noun
// for every count: «سُوّيت 3 تركة», «و2 آخرون», «يدير 3
// أرض/مشروع», «3 زي», while 3-10 take the plural, 2 the
// dual, 1 the singular. Now via countedNounAr family
// (V3.1689). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  formatEstateDistributionAr, settledEstatesFaxLinesAr,
} from '../src/game/inheritance';
import type { EstateRecord } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const short = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1755, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31755-inheritance-counted-noun-test.ts'"));

for (const [total, expected] of [
  [1, 'سُوّيت 1 تركة هذا الشهر:'],
  [2, 'سُوّيت 2 تركتان هذا الشهر:'],
  [3, 'سُوّيت 3 تركات هذا الشهر:'],
  [11, 'سُوّيت 11 تركة هذا الشهر:'],
] as const) {
  const lines = settledEstatesFaxLinesAr(['سامي'], total, 0, 0);
  ok(`estates ${total} counted`, lines.includes(expected), lines.join(' | '));
  ok(`fax ${total} under 12 words`, short(lines), lines.join(' | '));
}

for (const [extra, expected] of [
  [1, 'و1 آخر'], [2, 'و2 آخران'],
  [3, 'و3 آخرون'], [11, 'و11 آخر'],
] as const) {
  const lines = settledEstatesFaxLinesAr(
    ['أ', 'ب', 'ج', 'د', 'هـ'], 5 + extra, 0, 0);
  ok(`others ${extra} counted`, lines.includes(expected), lines.join(' | '));
}

const estate = (cubes: number, outfits: number): EstateRecord => ({
  citizenId: 9, name: 'محمود', deathMonth: 6, settledMonth: 6,
  goldFromWealth: 0, trustFoldedGold: 0, liquidationGold: 0,
  goldTotal: 0, funeralSilver: 0, debtsSilver: 0, wasiyyaSilver: 0,
  poolSilver: 0, toPalaceSilver: 0, awlApplied: false,
  raddApplied: false, primaryHeirId: 3, custodianId: 3,
  shares: [{
    heirId: 3, relationAr: 'الابن', weight: 0, gold: 0, silver: 0,
    fractionNum: 0, fractionDen: 0, inTrust: false,
    cubeIds: Array.from({ length: cubes }, (_, i) => i + 1),
    outfitCount: outfits,
  }],
  toPalace: 0, outfitsDonated: 0, homeCubeId: null,
});

for (const [n, land, outfit] of [
  [1, 'يدير 1 أرض/مشروع كوكيل للورثة', '1 زي'],
  [2, 'يدير 2 أرضان/مشروعان كوكيل للورثة', '2 زيان'],
  [3, 'يدير 3 أراضٍ/مشاريع كوكيل للورثة', '3 أزياء'],
  [11, 'يدير 11 أرضًا/مشروعًا كوكيل للورثة', '11 زيًا'],
] as const) {
  const lines = formatEstateDistributionAr(estate(n, n), () => 'سامي');
  ok(`lands ${n} counted`, lines.includes(land), lines.join(' | '));
  ok(`outfits ${n} counted`, lines.includes(outfit), lines.join(' | '));
  ok(`shares ${n} under 12 words`, short(lines), lines.join(' | '));
}

// No fixed counted noun left on the inheritance face.
const src = readFileSync('src/game/inheritance.ts', 'utf8');
for (const needle of [
  '${total} تركة', '${extra} آخرون',
  '${s.cubeIds.length} أرض/مشروع', '${s.outfitCount} زي',
]) {
  ok(`no fixed noun ${needle}`, !src.includes(needle));
}
ok('inheritance uses counted helpers',
  src.includes('estatesCountAr(') && src.includes('othersCountAr(') &&
  src.includes('landsProjectsCountAr(') && src.includes('outfitsCountAr('));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

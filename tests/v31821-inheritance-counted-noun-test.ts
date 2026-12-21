// V3.1821 — Citizen-card inheritance lines printed fixed-form
// counts («2 أرض/مشروع», «3 زي») while sibling faces name the
// counted noun per number (landsCountAr, outfitsCountAr).
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  landsOrProjectsCountAr,
  outfitsCountAr,
} from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1821, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31821-inheritance-counted-noun-test.ts'"));

for (const [n, want] of [
  [1, '1 أرض/مشروع'], [2, '2 أرضان/مشروعان'],
  [3, '3 أراضٍ/مشاريع'], [11, '11 أرضًا/مشروعًا'],
] as const) {
  ok(`inherited lands/projects ${n}`,
    landsOrProjectsCountAr(n) === want, landsOrProjectsCountAr(n));
  ok(`lands line under 12 words ${n}`,
    words(landsOrProjectsCountAr(n)) < 12);
}
for (const [n, want] of [
  [1, '1 زي'], [2, '2 زيان'], [3, '3 أزياء'], [11, '11 زيًا'],
] as const) {
  ok(`inherited outfits ${n}`, outfitsCountAr(n) === want,
    outfitsCountAr(n));
  ok(`outfits line under 12 words ${n}`,
    words(outfitsCountAr(n)) < 12);
}

const src = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('card imports counted helpers',
  src.includes('landsOrProjectsCountAr') &&
  src.includes('outfitsCountAr'));
ok('lands face names counted noun',
  src.includes('{landsOrProjectsCountAr(r.cubeIds.length)}'));
ok('outfits face names counted noun',
  src.includes('{outfitsCountAr(r.outfitCount)}'));
ok('no fixed-form inheritance counts',
  !src.includes('{r.cubeIds.length} أرض/مشروع') &&
  !src.includes('{r.outfitCount} زي'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

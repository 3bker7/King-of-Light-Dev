// V3.2061 — kingdom-stars world lines printed fixed plural
// «قرى انضمت 1 قرية» / «قرى انضمت 2 قريتان» / «11 قرية»
// in the aspect detail and its trust-view twin, while the
// counted noun itself agrees and sibling headers agree via
// countedVerbAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { kingdomStars, starsTrustInfluenceView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2061, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32061-villages-joined-agreement-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const worldFor = (villages: number) =>
  kingdomStars({ ...base, villagesJoined: villages })
    .aspects.find((a) => a.id === 'world')!.detailAr;
const trustFor = (villages: number) =>
  starsTrustInfluenceView({ ...base, villagesJoined: villages })
    .linesAr.join('\n');

const cases: Array<[number, string]> = [
  [0, 'قرى انضمت 0 قرية'],
  [1, 'قرية انضمت 1 قرية'],
  [2, 'قريتان انضمتا 2 قريتان'],
  [3, 'قرى انضمت 3 قرى'],
  [11, 'قرية انضمت 11 قرية'],
];
for (const [n, want] of cases) {
  ok(`world villages ${n} agrees`, worldFor(n).includes(want), worldFor(n));
  ok(`trust villages ${n} agrees`, trustFor(n).includes(want), trustFor(n));
}
ok('every world line under 12 words',
  cases.every(([n]) => worldFor(n).split('\n').every((l) => words(l) < 12)),
  cases.map(([n]) => worldFor(n)).join(' | '));

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('source has no fixed joined header',
  !src.includes('قرى انضمت ${villagesCountAr'));
ok('source agrees joined header both twins',
  (src.match(/countedVerbAr\(villages(?:Joined)?, 'قرية انضمت', 'قريتان انضمتا', 'قرى انضمت'\)/g) ?? []).length === 2);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', sim && sim.population >= 0,
  `pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);

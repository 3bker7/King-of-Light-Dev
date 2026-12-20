// V3.1761 — diamond faces printed a fixed counted noun for
// every count («عندك 3 ماسة»); 2 dual, 3-10 plural,
// 11-99 accusative singular. Now via diamondsCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { diamondBalanceView } from '../src/game/diamondBalance';
import { rewardLabelAr } from '../src/game/adminConsole';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1761, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31761-diamond-counted-noun-test.ts'"));

const cases: Array<[number, string]> = [
  [1, '1 ماسة'],
  [2, '2 ماستان'],
  [3, '3 ماسات'],
  [10, '10 ماسات'],
  [11, '11 ماسةً'],
  [103, '103 ماسات'],
];
for (const [n, want] of cases) {
  const line = diamondBalanceView(n).linesAr[0];
  ok(`balance wording ${want}`, line === `عندك ${want}.`, line);
  ok(`balance line under 12 words ${want}`, words(line) < 12, line);
  const reward = rewardLabelAr({ kind: 'diamonds', diamonds: n } as any);
  ok(`reward wording ${want}`, reward === want, reward);
}

// Source scan: no fixed diamond counted noun on any face.
for (const f of [
  'src/game/diamondBalance.ts',
  'src/game/themePackages.ts',
  'src/game/adminConsole.ts',
  'src/components/DesignsStoreOverlay.tsx',
  'src/components/AdminConsolePanel.tsx',
]) {
  const src = readFileSync(f, 'utf8');
  const bad = src.split('\n').filter((l) =>
    /\$\{[^}]+\} ماسة|\)\} ماسة/.test(l));
  ok(`${f} no fixed diamond counted noun`, bad.length === 0, bad.join(' | '));
}

let t: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

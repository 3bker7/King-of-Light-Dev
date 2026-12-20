// V3.1493 — the bank's own face floored People's Bank net worth
// («ثروته: 11 ذهب» / «ثروة بنك الشعب 11 ذهب») although net worth
// includes the bank silver purse and portfolio silver/100, so 25
// silver vanished from the bank face while the advisor (V3.1492)
// names the same wealth «11 ذهب و25 فضة». Name gold and silver on
// both bank faces; no logic/number change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1493, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31493-bank-face-networth-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
// Net worth = 11 gold + 25 silver purse, empty portfolio, no bank land.
const state: any = {
  ...s,
  peoplesBank: { ...s.peoplesBank, gold: 11, silver: 25, portfolio: {} },
  cubes: s.cubes.map((c: any) =>
    c.owner === 'bank' ? { ...c, owner: 'neutral' } : c),
};
const view = bankRequestSourceRepaymentView(state);
const line = view.linesAr.find((l) => l.includes('ثروة بنك الشعب'));
ok('bank view net-worth line present', !!line, view.linesAr.join(' | '));
ok('bank view net worth names gold and silver',
  !!line && line.includes('11 ذهب و25 فضة'), line);
ok('bank view net worth not floored away',
  !!line && !/^ثروة بنك الشعب 11 ذهب$/.test(line), line);
ok('bank view line under 12 words', !!line && words(line) < 12, line);
ok('bank view numeric net worth keeps silver',
  Math.abs(view.bankNetWorth - 11.25) < 1e-9, String(view.bankNetWorth));

const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank overlay net worth names gold and silver',
  overlay.includes('formatGoldAmountAr(bankNetWorth)'));
ok('bank overlay never floors net worth',
  !overlay.includes('Math.floor(bankNetWorth)'));
const viewSrc = readFileSync('src/game/bankView.ts', 'utf8');
ok('bank view never floors net worth',
  !/bankNetWorth = Math\.floor/.test(viewSrc));

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

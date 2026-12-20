// V3.1777 — syndicate faces printed a fixed citizen plural for
// every pool size: «2 مواطنين يدفعون» (dual subject + verb) and
// «11 مواطنين» (11-99 takes accusative singular), in the advisor
// financing cost and the partnership ledger label. Display only,
// no financing number changed.
import { readFileSync } from 'node:fs';
import { computeFinancingAlternatives } from '../src/game/investmentFinance';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1777, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31777-syndicate-citizens-counted-noun-test.ts'"));

const founder: any = { id: 1, name: 'مؤسس', wealth: 100, wealthClass: 'middle' };
const pool = (n: number, wealth: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: 10 + i, name: `شريك${i}`, wealth, wealthClass: 'rich',
  }) as any);
const costAr = (grantAsk: number, citizens: any[]) => {
  const plan = {
    landPrice: 10, projectCost: 140, workingCapitalGold: 30,
    reserveGold: 20, planTotal: 150, selfContribution: 45, grantAsk,
  };
  const alts = computeFinancingAlternatives({
    plan, treasuryGold: 500, citizens, founderId: 1, reserveGold: 20,
  });
  return (alts.find((a: any) => a.kind === 'rich_musharaka') as any).costAr;
};

// Surplus 40 each above reserve, ask 50: pool of exactly 2.
const two = costAr(50, [founder, ...pool(2, 60)]);
ok('syndicate of 2 dual subject and verb',
  two.startsWith('2 مواطنان يدفعان 50 ذهب مقابل'), two);
// Surplus 20 each, ask 50: pool of exactly 3, plural stays.
const three = costAr(50, [founder, ...pool(3, 40)]);
ok('syndicate of 3 plural stays',
  three.startsWith('3 مواطنين يدفعون 50 ذهب مقابل'), three);
// Surplus 10 each, ask 105: pool of exactly 11.
const eleven = costAr(105, [founder, ...pool(11, 30)]);
ok('syndicate of 11 accusative singular',
  eleven.startsWith('11 مواطنًا يدفعون 105 ذهب مقابل'), eleven);
ok('no fixed plural left in faces',
  ![two, eleven].some((l) => /^(2|11) مواطنين/.test(l)),
  `${two} | ${eleven}`);

const fin = readFileSync('src/game/investmentFinance.ts', 'utf8');
ok('source has no fixed syndicate plural',
  !fin.includes('${syndicate.length} مواطنين يدفعون'));
ok('source uses citizens counted noun', fin.includes('citizensCountAr(syndicate.length)'));
const land = readFileSync('src/game/privateLand.ts', 'utf8');
ok('ledger label has no fixed syndicate plural',
  !land.includes('شراكة ${syndicate.length} مواطنين'));
ok('ledger label uses oblique citizens counted noun',
  land.includes('citizensObjectCountAr(syndicate.length)'));
const count = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('oblique helper exported', count.includes('export const citizensObjectCountAr'));

ok('faces under 12 words',
  [two, three, eleven].every((l) => words(l) < 12),
  [two, three, eleven].join(' | '));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = base;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31777 OK ${pass}/${pass}` : `v31777 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);

// V3.1895 — non-treasury gold-ledger label printed the moved
// amount bare («توزيع تركة — فلان (25)») while its silver-exact
// twin names the currency («(25 فضة)»). Name gold/silver via
// formatGoldAmountAr. Display only; no transfer, reward or
// frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { transferGold, type GoldStateSlice } from '../src/game/goldLedger';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1895, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31895-non-treasury-ledger-gold-name-test.ts'"));

const fresh = createFreshGameState(1767225600000, 11, createSeededRng(11));
const slice = (): GoldStateSlice => ({
  gold: fresh.gold,
  treasurySilver: fresh.treasurySilver,
  citizenWealth: fresh.citizenWealth,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 500, silver: 0 },
  peoplesBank: fresh.peoplesBank,
  ledger: [],
  day: fresh.day,
});
const labelFor = (amount: number) => {
  const tx = transferGold(slice(), {
    from: 'palace', to: 'citizens', amount, kind: 'gift',
    labelAr: 'توزيع تركة — فلان', exact: true, logNonTreasury: true,
  });
  return tx.ok ? (tx.state.ledger.at(-1)?.labelAr ?? '') : 'TX-FAILED';
};

ok('whole gold named', labelFor(25).endsWith('(25 ذهب)'), labelFor(25));
ok('two gold named', labelFor(2).endsWith('(2 ذهب)'), labelFor(2));
ok('eleven gold named', labelFor(11).endsWith('(11 ذهب)'), labelFor(11));
ok('no bare parenthesised amount',
  ![25, 2, 11].some((n) => labelFor(n).endsWith(`(${n})`)),
  labelFor(25));
ok('label lines under 12 words',
  [25, 2, 11].every((n) => labelFor(n).split('\n')
    .every((l) => words(l) < 12)));

const source = readFileSync('src/game/goldLedger.ts', 'utf8');
ok('source has no bare moved amount',
  !source.includes('`${labelAr} (${moved})`'), 'bare moved remains');
ok('source names gold amount',
  source.includes('`${labelAr} (${formatGoldAmountAr(moved)})`'),
  'named gold missing');

// 60 ticks stay sound.
let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31895 OK ${pass}/${pass}` : `v31895 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);

// V3.1966 — the bulk-buy refusal rest line printed a fixed «أخرى»
// after every count («و2 أرضين أخرى»): the adjective never agreed
// with the oblique dual. Now otherLandsObjectCountAr from the
// countedNounAr family (V3.1689) carries it («و2 أرضين أخريين»).
// Display only; no buy, skip or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1966, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31966-bulk-buy-rest-other-lands-dual-test.ts'"));

const other = (countNoun as Record<string, unknown>)
  .otherLandsObjectCountAr as ((n: number) => string) | undefined;
ok('other-lands helper exists', typeof other === 'function');
ok('other-lands forms agree',
  typeof other === 'function'
  && other(1) === '1 أرض أخرى'
  && other(2) === '2 أرضين أخريين'
  && other(3) === '3 أراضٍ أخرى'
  && other(11) === '11 أرضًا أخرى',
  typeof other === 'function'
    ? [1, 2, 3, 11].map(other).join(' | ') : 'missing');
ok('rest line reads correctly',
  typeof other === 'function'
  && `و${other(2)}` === 'و2 أرضين أخريين'
  && `و${other(1)}` === 'و1 أرض أخرى');

const src = readFileSync('src/game/gameState.ts', 'utf8');
ok('rest line uses agreeing helper',
  src.includes('`و${otherLandsObjectCountAr(rest)}`'));
ok('no fixed adjective after dual',
  !src.includes('`و${landsObjectCountAr(rest)} أخرى`'));
ok('rest line under 12 words',
  typeof other === 'function'
  && `و${other(11)}`.split(/\s+/).length < 12);

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31966 OK ${pass}/${pass}` : `v31966 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);

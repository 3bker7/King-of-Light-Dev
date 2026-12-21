// V3.1965 — housing fax printed a fixed verb and a nominative
// month count after it («2 أسرتان تنتظر 2 شهران», «3 أسر تنتظر
// 2 شهران»): the verb never agreed with the dual and the waiting
// duration is an object («شهرين»), via countedVerbAr and
// monthsObjectCountAr from the countedNounAr family (V3.1689).
// Display only; no queue, fax threshold or frozen-economy number
// moves.
import { readFileSync } from 'node:fs';
import {
  countedVerbAr, familiesCountAr, monthsObjectCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1965, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31965-housing-fax-waiting-verb-months-test.ts'"));

const verb = (n: number) => countedVerbAr(n, 'تنتظر', 'تنتظران', 'تنتظر');
ok('waiting verb agrees', verb(1) === 'تنتظر' && verb(2) === 'تنتظران'
  && verb(3) === 'تنتظر' && verb(11) === 'تنتظر',
  [1, 2, 3, 11].map(verb).join(' | '));
ok('waiting duration is object form',
  monthsObjectCountAr(1) === '1 شهرًا'
  && monthsObjectCountAr(2) === 'شهرين'
  && monthsObjectCountAr(3) === '3 أشهر'
  && monthsObjectCountAr(11) === '11 شهرًا',
  [1, 2, 3, 11].map(monthsObjectCountAr).join(' | '));
ok('fax lines read correctly',
  `إسكان: ${familiesCountAr(2)} ${verb(2)} ${monthsObjectCountAr(2)}`
    === 'إسكان: 2 أسرتان تنتظران شهرين'
  && `إسكان: ${familiesCountAr(3)} ${verb(3)} ${monthsObjectCountAr(2)}`
    === 'إسكان: 3 أسر تنتظر شهرين');

const src = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('fax uses agreeing verb and object months',
  src.includes("countedVerbAr(n, 'تنتظر', 'تنتظران', 'تنتظر')")
  && src.includes('${monthsObjectCountAr(m)}'));
ok('no fixed verb with nominative months',
  !src.includes('تنتظر ${monthsCountAr(m)}'));
ok('fax line under 12 words',
  `إسكان: ${familiesCountAr(11)} ${verb(11)} ${monthsObjectCountAr(11)}`
    .split(/\s+/).length < 12);

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31965 OK ${pass}/${pass}` : `v31965 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);

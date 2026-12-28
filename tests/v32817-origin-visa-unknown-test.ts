// V3.2817 — unknown-origin citizen departing by visa was
// converted into a documented origin of THIS kingdom, inventing
// a mother nationality. Only born_here converts; empire stays.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { applyVisaDepartureLocally } from '../src/game/visas';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2817',
  Number(GAME_VERSION.replace('V3.', '')) >= 2817, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32817-origin-visa-unknown-test.ts'"));
const T = Date.UTC(2026, 11, 28, 12);
const base: any = createFreshGameState(T);
base.kingdomNameAr = 'مملكة النور';
base.rulerName = 'الملك سالم';
base.myWorldPos = { wx: 4, wy: 5 };
const unknown = { ...base.citizens[0], wealth: 500,
  origin: { kind: 'empire_unknown' }, arrivedDay: null };
const s1 = { ...base, citizens: [unknown, ...base.citizens.slice(1)] };
const dep1: any = applyVisaDepartureLocally(s1, unknown.id);
ok('unknown departure proceeds', !!dep1);
ok('unknown origin not converted',
  !dep1?.snapshot?.origin, JSON.stringify(dep1?.snapshot?.origin));
const born = { ...base.citizens[0], wealth: 500, arrivedDay: null, birthMonth: 0,
  origin: { kind: 'born_here', birthMonth: 0 } };
const s2 = { ...base, citizens: [born, ...base.citizens.slice(1)] };
const dep2: any = applyVisaDepartureLocally(s2, born.id);
ok('born-here carries this kingdom documented',
  dep2?.snapshot?.origin?.kind === 'documented'
    && dep2.snapshot.origin.countryNameAr === 'مملكة النور'
    && dep2.snapshot.origin.wx === 4,
  JSON.stringify(dep2?.snapshot?.origin));
const foreign = { ...base.citizens[0], wealth: 500, arrivedDay: 3,
  origin: { kind: 'documented', countryNameAr: 'دولة الأم',
    kingNameAr: 'ملكها', wx: 1, wy: 2, enteredDay: 3,
    entryMethod: 'visa' } };
const s3 = { ...base, citizens: [foreign, ...base.citizens.slice(1)] };
const dep3: any = applyVisaDepartureLocally(s3, foreign.id);
ok('documented foreign origin preserved',
  dep3?.snapshot?.origin?.countryNameAr === 'دولة الأم',
  JSON.stringify(dep3?.snapshot?.origin));
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);

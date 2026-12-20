// V3.1368 — the satisfaction daily-life reason gave generic
// advice even when a staffed cafe/restaurant stood with an
// empty kitchen serving nobody (advisor law V3.1337: an empty
// venue is filled, not passed over). The reason now names the
// empty venue and routes to it.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1368, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31368-entertainment-reason-empty-venue-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Same fixture as v31337: staffed restaurant at 130:1, kitchen empty.
const fresh: any = {
  ...base,
  needs: { ...base.needs, entertainment: 60 },
  chains: { ...base.chains, stores: { ...base.chains.stores, '143:0': { clothes: 20 }, '119:1': { crops: 10 }, '129:0': { crops: 10 } } },
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clothing_shop' }
    : c.id === 130 ? { ...c, secondThemeId: 'restaurant' } : c),
};
const reason = (s: any) =>
  satisfactionReasons(s).find((r: any) => r.id === 'entertainment');

const empty = reason(fresh);
ok('empty staffed restaurant advice names it empty',
  (empty?.adviceAr ?? '').includes('المطعم فاضي'), empty?.adviceAr ?? '');
ok('empty restaurant fix opens that venue',
  empty?.fix?.kind === 'cube' && (empty?.fix as any)?.cubeId === 130,
  JSON.stringify(empty?.fix));

const stocked = reason({
  ...fresh,
  chains: { ...fresh.chains, stores: { ...fresh.chains.stores, '130:1': { meal: 3 } } },
});
ok('stocked restaurant keeps the old advice',
  !(stocked?.adviceAr ?? '').includes('فاضي'), stocked?.adviceAr ?? '');

const cafeEmpty: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 130 ? { ...c, secondThemeId: 'cafe' } : c),
};
const cafe = reason(cafeEmpty);
ok('empty staffed cafe advice names it empty',
  (cafe?.adviceAr ?? '').includes('المقهى فاضي'), cafe?.adviceAr ?? '');

const unknown = reason({ ...fresh, chains: { ...fresh.chains, stores: undefined } });
ok('absent store data keeps the old advice',
  !(unknown?.adviceAr ?? '').includes('فاضي'), unknown?.adviceAr ?? '');

for (const line of [empty?.adviceAr ?? '', cafe?.adviceAr ?? '',
  stocked?.adviceAr ?? '', unknown?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31368 ok ${pass}/${pass}`);
if (fail) process.exit(1);

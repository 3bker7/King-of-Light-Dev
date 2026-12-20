// V3.1775 — the hotel tenant line printed raw silver for every
// amount («دفع 250 فضة»), while 100 silver is 1 gold and every
// money face names exact gold and silver («2 ذهب و50 فضة»).
// Display only, no hotel price or record changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { hotelTenantsView } from '../src/game/hotelView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1775, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31775-hotel-tenant-paid-silver-face-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const plot = base.cubes[0];
const tenantWithPaid = (paidSilver: number) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', degraded: false, themeId: 'hotel', secondThemeId: null }
    : { ...c, themeId: null, secondThemeId: null });
  const citizens = base.citizens.map((c: any, i: number) => ({
    ...c,
    birthMonth: base.totalMonths - 30 * 12,
    homeCubeId: null,
    hotelCubeId: i === 0 ? plot.id : null,
    spouseId: null,
    cvFiled: true,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  }));
  const hotelGuests = [{
    citizenId: citizens[0].id, cubeId: plot.id, slot: 0,
    month: 3, paidSilver,
  }];
  return hotelTenantsView({ ...base, cubes, citizens, hotelGuests }, plot.id)
    .tenants[0] as any;
};

const bands = [
  [40, '40 فضة'], [100, '1 ذهب'], [250, '2 ذهب و50 فضة'],
  [1000, '10 ذهب'], [12345, '123 ذهب و45 فضة'],
] as const;
const faces: string[] = [];
for (const [silver, face] of bands) {
  const tenant = tenantWithPaid(silver);
  const line = `دفع ${tenant?.paidLabelAr} — شهر ${(tenant?.month ?? 0) + 1}`;
  faces.push(line);
  ok(`tenant paid ${silver} silver named exact`,
    tenant?.paidLabelAr === face, line);
  ok(`tenant paid ${silver} keeps raw record`,
    tenant?.paidSilver === silver, String(tenant?.paidSilver));
}

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector uses paid label', inspector.includes('t.paidLabelAr'));
ok('inspector prints no raw paid silver',
  !inspector.includes('${t.paidSilver} فضة'));
const hotelView = readFileSync('src/game/hotelView.ts', 'utf8');
ok('hotel view formats exact money',
  hotelView.includes('formatSilverAr(paid.paidSilver)'));

ok('faces under 12 words', faces.every((l) => words(l) < 12));

let sim: any = base;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31775 OK ${pass}/${pass}` : `v31775 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);

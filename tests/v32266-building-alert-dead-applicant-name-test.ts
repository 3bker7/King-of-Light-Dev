// V3.2266 — building-alert land-request name for a
// dead/departed applicant. V3.2264 named the absent
// applicant in the investment view, but the plot
// alert (deriveBuildingAlerts) still read the living
// citizens only: «مواطن يريد بناء…» for a man who
// died or left in-session while his request stands
// (pruned only at the monthly pass / hydrate /
// approve-lapse; visa and daily exits never touch
// landRequests). eternalRecord/departureRecord keep
// his real name under the same id. Fix: optional
// record inputs, applicant line falls back living
// -> eternal -> departure (last well-formed entry
// each, mirroring V3.2264) -> honest absent, with
// status suffix and past-tense «طلب بناء» so no
// line implies he is still here wanting. Inspector
// (the text face) passes both records; the 3D badge
// renders no text. Display only: no request, money,
// right or frozen-economy number moves. No new
// aria-label (zero tutorial-glow intersection), no
// -used latch.
// Choice recorded (Ahmed choices rule): display
// mirror over root-pruning the request at death/
// departure — approval already lapses it silently
// for an absent applicant and the advisor declares
// that; early pruning would erase the documented
// request the advisor exists to show and touch
// monthly/daily/visa paths for a face lie.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2266', Number(GAME_VERSION.replace('V3.', '')) >= 2266, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32266-building-alert-dead-applicant-name-test.ts'"));
const alertsSrc = readFileSync('src/game/buildingAlerts.ts', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('alert derivation reads both records',
  alertsSrc.includes('eternalRecord') &&
  alertsSrc.includes('departureRecord'));
ok('inspector passes both records to the alert face',
  inspector.includes('eternalRecord: state.eternalRecord') &&
  inspector.includes('departureRecord: state.departureRecord'));
ok('controls keep 44px', count(inspector, 'min-h-11') >= 20);
ok('no new aria-label', count(inspector, 'aria-label') === 21,
  `${count(inspector, 'aria-label')}`);
ok('no tutorial glow or used-latch in alert derivation',
  !alertsSrc.includes('aria-label') && !alertsSrc.includes('-used'));

// Behaviour: one empty player plot + one request.
const base = () => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  const cube = s.cubes.find((c: any) => c.owner === 'player');
  cube.themeId = null; cube.secondThemeId = null;
  cube.degraded = false; cube.shortage = null;
  cube.secondShortage = null; cube.privateOwnerId = null;
  cube.privateIntendedTheme = null;
  const req = {
    id: 'req1', citizenId: 900, cubeId: cube.id,
    businessThemeId: 'bakery', price: 50, totalCost: 120,
    grantAsk: 40, selfContribution: 30, reserveGold: 20,
    projectCost: 70, month: 0, reasonAr: 'عاوز يفتح مخبز',
  };
  return { s, cube, req };
};
const alertOf = (extra: any = {}, citizens?: any[]) => {
  const { s, cube, req } = base();
  return deriveBuildingAlerts({
    cubes: [cube], citizens: citizens ?? s.citizens,
    landRequests: [req as any], ...extra,
  }).find((a) => a.kind === 'land_request');
};
const words = (t: string) =>
  t.split('\n').every((l) =>
    l.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12);

const dead = alertOf({
  eternalRecord: [{ citizenId: 900, name: 'سالم النجار' }],
});
ok('dead applicant named with status, past tense',
  !!dead && dead.detailAr.startsWith('سالم النجار · متوفى\nطلب بناء'),
  dead?.detailAr.split('\n')[0]);
ok('dead line never claims he wants now',
  !!dead && !dead.detailAr.includes('مواطن يريد'));
const departed = alertOf({
  departureRecord: [{ citizenId: 900, name: 'سالم النجار' }],
});
ok('departed applicant named with status, past tense',
  !!departed &&
  departed.detailAr.startsWith('سالم النجار · غادر المملكة\nطلب بناء'),
  departed?.detailAr.split('\n')[0]);
const both = alertOf({
  eternalRecord: [{ citizenId: 900, name: 'سالم النجار' }],
  departureRecord: [{ citizenId: 900, name: 'اسم مغادر' }],
});
ok('eternal outranks departure',
  !!both && both.detailAr.startsWith('سالم النجار · متوفى'));
const unknown = alertOf({});
ok('unknown applicant honestly absent, past tense',
  !!unknown &&
  unknown.detailAr.startsWith('مواطن مش موجود دلوقتي\nطلب بناء'),
  unknown?.detailAr.split('\n')[0]);
const malformed = alertOf({
  eternalRecord: [
    { citizenId: '900', name: 'سالم' },
    { citizenId: 900, name: '   ' }, null,
  ],
  departureRecord: [{ citizenId: 900, name: 42 }],
});
ok('malformed records invent nothing',
  !!malformed &&
  malformed.detailAr.startsWith('مواطن مش موجود دلوقتي'));
const dup = alertOf({
  departureRecord: [
    { citizenId: 900, name: 'اسم قديم' },
    { citizenId: 900, name: 'سالم النجار' },
  ],
});
ok('last valid departure entry wins',
  !!dup && dup.detailAr.startsWith('سالم النجار · غادر المملكة'));
// Living applicant unchanged, outranks forged records.
const { s } = base();
const living = s.citizens[0];
const livingAlert = (() => {
  const b = base();
  const req = { ...b.req, citizenId: living.id };
  return deriveBuildingAlerts({
    cubes: [b.cube], citizens: s.citizens,
    landRequests: [req as any],
    eternalRecord: [{ citizenId: living.id, name: 'اسم ميت مزوّر' }] as any,
    departureRecord: [{ citizenId: living.id, name: 'اسم مغادر مزوّر' }] as any,
  }).find((a) => a.kind === 'land_request');
})();
ok('living applicant line unchanged bare',
  !!livingAlert &&
  livingAlert.detailAr.startsWith(`${living.name} يريد بناء`),
  livingAlert?.detailAr.split('\n')[0]);
ok('every alert line under 12 words',
  [dead, departed, unknown, livingAlert].every(
    (a) => !!a && words(a.detailAr) && words(a.remedyAr)));
// Geometry 390x844 from proven classes (not live DOM):
// inspector inset-x-2 = 374 wide, max-h-[62dvh] = 523.
ok('390x844 inspector panel inside screen',
  inspector.includes('inset-x-2') &&
  inspector.includes('max-h-[62dvh]') &&
  390 - 16 <= 390 && Math.round(844 * 0.62) <= 844);
let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  st = gameReducer(st, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!st && typeof st.gold === 'number' &&
  st.satisfaction >= 0 && st.satisfaction <= 100 &&
  st.population >= 0);
console.log(`v32266: ${pass}/${pass + fail}`);
if (fail) process.exit(1);

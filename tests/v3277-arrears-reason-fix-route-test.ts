// V3.277 — arrears reason shows the real gradual deduction (not a
// permanent 0/100) and satisfaction fix routes go to a place that can
// actually solve the cause: housing shortage builds a new house
// instead of visiting a full one, food routes to an operating point
// of sale (or names the stopped one), entertainment never routes to
// a degraded building while a standing one exists. Display/routing
// only: no satisfaction formula or economy number moves.
import { createFreshGameState } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { arrearsSatisfactionPenalty } from '../src/game/people';
import { ARREARS_PENALTY_MAX } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, extra = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, extra));
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamped V3.292', GAME_VERSION);

const fresh = createFreshGameState();
const arrearsOf = (s: typeof fresh) =>
  satisfactionReasons(s).find((r) => r.id === 'arrears');

// 1. Small arrears: score is 100 minus the real penalty, never 0.
const small = arrearsOf({ ...fresh, arrears: 12, population: 36 });
const smallPenalty = arrearsSatisfactionPenalty(12, 36);
ok(!!small && small.score === 100 - smallPenalty && small.score > 0,
  'small arrears score = 100 - real penalty, not 0',
  JSON.stringify(small));
ok(!!small && small.reasonAr.includes(`${smallPenalty} نقاط`),
  'small arrears reason names the real deduction', small?.reasonAr);
ok(!!small && small.reasonAr.includes('12'),
  'arrears amount still shown from real state', small?.reasonAr);
ok(small?.fix.kind === 'gold', 'arrears fix still gold ledger');

// 2. Heavy arrears: deduction caps at ARREARS_PENALTY_MAX, score 70.
const heavy = arrearsOf({ ...fresh, arrears: 100000, population: 10 });
ok(heavy?.score === 100 - ARREARS_PENALTY_MAX,
  'heavy arrears score = 100 - capped penalty', JSON.stringify(heavy));
ok(!!heavy && heavy.reasonAr.includes(`${ARREARS_PENALTY_MAX} نقاط`),
  'heavy arrears reason names capped deduction', heavy?.reasonAr);

// 3. Istisna overdue feeds the same engine channel, so it is counted
// and named — not silently folded into wage arrears.
const istisna = arrearsOf({
  ...fresh,
  arrears: 0,
  population: 10,
  constructionIstisna: {
    ...fresh.constructionIstisna,
    status: 'active',
    deferredDue: 20,
  },
} as typeof fresh);
ok(!!istisna && istisna.score === 100 - arrearsSatisfactionPenalty(20, 10),
  'istisna overdue counted in arrears deduction', JSON.stringify(istisna));
ok(!!istisna && istisna.reasonAr.includes('استصناع'),
  'istisna part named honestly', istisna?.reasonAr);

// 4. No arrears at all: no arrears row (unchanged).
ok(!arrearsOf(fresh), 'no arrears row without real arrears');

// 5. Housing capacity short: fix builds a new house, never visits an
// existing full one.
const housingShort = satisfactionReasons({
  ...fresh,
  needs: { ...fresh.needs, housing: 40 },
}).find((r) => r.id === 'housing');
ok(housingShort?.fix.kind === 'build' && housingShort.fix.themeId === 'house',
  'housing shortage fix builds a new house', JSON.stringify(housingShort?.fix));

// 6. Food: a degraded shop must not be the fix target while an
// operating food point exists.
const shopCube = fresh.cubes.find(
  (c) => c.owner === 'player' && (c.themeId === 'shop' || c.secondThemeId === 'shop'),
);
ok(!!shopCube, 'founding kingdom has a shop');
const degradedShopCubes = fresh.cubes.map((c) =>
  c.id === shopCube!.id ? { ...c, degraded: true } : c);
const foodDegraded = satisfactionReasons({
  ...fresh, cubes: degradedShopCubes, needs: { ...fresh.needs, food: 0 },
}).find((r) => r.id === 'food');
ok(!(foodDegraded?.fix.kind === 'cube' && foodDegraded.fix.cubeId === shopCube!.id)
    || foodDegraded.adviceAr.includes('واقف'),
  'degraded shop is not silently presented as the food fix',
  JSON.stringify(foodDegraded));

// 7. Entertainment: only a degraded cafe exists -> route names it
// stopped instead of pretending a visit fixes daily life.
const cafeCubes = fresh.cubes.map((c, i) =>
  i === 0 ? { ...c, themeId: 'cafe' as const, degraded: true } : c);
const ent = satisfactionReasons({ ...fresh, cubes: cafeCubes })
  .find((r) => r.id === 'entertainment');
ok(!!ent && (ent.fix.kind !== 'cube' || ent.adviceAr.includes('واقف')
    || ent.reasonAr.includes('واقف')),
  'degraded entertainment building named stopped if routed to',
  JSON.stringify(ent));

console.log(`v3277-arrears-reason-fix-route ${pass}/${pass + fail}`);
if (fail) process.exit(1);

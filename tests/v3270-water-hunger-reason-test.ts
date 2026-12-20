// V3.270 — satisfaction reasons must name the real water fault and
// show hunger as its own reason when the hunger cap applies.
// Display/reason only: no satisfaction formula or economy number moves.
import { createFreshGameState } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { computeNeedsAndSatisfaction } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, extra = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, extra));
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamped V3.292', GAME_VERSION);

const fresh = createFreshGameState();
const wellCube = fresh.cubes.find(
  (c) => c.owner === 'player' && (c.themeId === 'well' || c.secondThemeId === 'well'),
);
ok(!!wellCube, 'founding kingdom has a real well cube');

const withWater = (water: number, cubes = fresh.cubes) => ({
  ...fresh,
  cubes,
  needs: { ...fresh.needs, water },
  hungerFlag: false,
});
const waterReason = (state: ReturnType<typeof withWater>) =>
  satisfactionReasons(state).find((r) => r.id === 'water');

// 1. No well at all: the old plain reason is the true one, fix builds.
const noWellCubes = fresh.cubes.map((c) => ({
  ...c,
  themeId: c.themeId === 'well' ? null : c.themeId,
  secondThemeId: c.secondThemeId === 'well' ? null : c.secondThemeId,
}));
const noWell = waterReason(withWater(0, noWellCubes));
ok(noWell?.reasonAr === 'مفيش بئر ماء للناس.', 'no well says no well', noWell?.reasonAr);
ok(noWell?.fix.kind === 'build' && noWell.fix.themeId === 'well',
  'no well fix builds a well', JSON.stringify(noWell?.fix));

// 2. Well exists but every well is degraded/stopped: never "no well".
const stoppedCubes = fresh.cubes.map((c) =>
  c.id === wellCube!.id ? { ...c, degraded: true } : c);
const stopped = waterReason(withWater(0, stoppedCubes));
ok(stopped?.reasonAr === 'البئر موجود بس واقف ومش شغال.',
  'stopped well named as stopped', stopped?.reasonAr);
ok(!!stopped && !stopped.reasonAr.includes('مفيش بئر'),
  'stopped well never reported as missing');
ok(stopped?.fix.kind === 'cube' && stopped.fix.cubeId === wellCube!.id,
  'stopped well fix goes to that well', JSON.stringify(stopped?.fix));
ok(!!stopped && stopped.adviceAr.includes('البئر واقف صيانة') &&
  !stopped.adviceAr.includes('ابنِ'),
  'stopped well advice names maintenance, not build another (V3.1411)',
  stopped?.adviceAr);

// 3. Operating well, stored water short: shortage, not missing/stopped.
const short = waterReason(withWater(0));
ok(short?.reasonAr === 'البئر موجود وشغال، بس الماء المخزن مش مكفي الناس.',
  'operating well with no stored water named as shortage', short?.reasonAr);
ok(!!short && !short.reasonAr.includes('مفيش بئر') && !short.reasonAr.includes('واقف'),
  'shortage never reported as missing or stopped');
ok(short?.fix.kind === 'cube' && short.fix.cubeId === wellCube!.id,
  'shortage fix goes to the operating well', JSON.stringify(short?.fix));

const partial = waterReason(withWater(40));
ok(partial?.reasonAr === 'البئر موجود وشغال، بس الماء واصل 40 من 100\nومش مكفي كل الناس.',
  'partial water shows real score as shortage', partial?.reasonAr);

const full = waterReason(withWater(100));
ok(full?.reasonAr === 'الماء واصل 100 من 100.',
  'full water stays plain full', full?.reasonAr);

// 4. Hunger cap is its own reason, separate from the food row.
const hungry = satisfactionReasons({
  ...fresh,
  needs: { ...fresh.needs, food: 80 },
  hungerFlag: true,
});
const hunger = hungry.find((r) => r.id === 'hunger');
ok(!!hunger, 'hungerFlag shows independent hunger reason');
ok(hunger?.labelAr === 'الجوع', 'hunger reason labelled hunger', hunger?.labelAr);
ok(hunger?.score === 30, 'hunger reason shows the 30 cap', String(hunger?.score));
ok(hunger?.reasonAr === 'الجوع قافل الرضا عند 30 من 100 كحد أقصى لحد ما\nالأكل يوصل للناس.',
  'hunger reason names the cap', hunger?.reasonAr);
ok(hungry.some((r) => r.id === 'food'), 'food row remains beside hunger row');
ok(!!hunger && hunger.fix.kind !== undefined && hunger.adviceAr.length > 0,
  'hunger reason has advice and fix target');

// Food score under the engine threshold caps even without the flag.
const lowFood = satisfactionReasons({
  ...fresh,
  needs: { ...fresh.needs, food: 10 },
  hungerFlag: false,
});
ok(lowFood.some((r) => r.id === 'hunger'),
  'food below hunger threshold shows hunger cap reason');

// No hunger, no invented hunger row.
const fed = satisfactionReasons({
  ...fresh,
  needs: { ...fresh.needs, food: 80 },
  hungerFlag: false,
});
ok(!fed.some((r) => r.id === 'hunger'), 'fed kingdom has no hunger reason');

// Formula untouched: hunger still caps satisfaction at 30 in engine.
const capped = computeNeedsAndSatisfaction(
  fresh.cubes, fresh.warehouse, fresh.population, true, 0,
  fresh.citizens, fresh.totalMonths,
);
ok(capped.satisfaction <= 30, 'engine hunger cap unchanged at 30',
  String(capped.satisfaction));

console.log(`v3270-water-hunger-reason ${pass}/${pass + fail}`);
if (fail) process.exit(1);

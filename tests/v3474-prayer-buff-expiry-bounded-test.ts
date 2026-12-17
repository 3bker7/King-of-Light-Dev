// V3.474 — prayer activity expiry bounded; general-production cycle
// ETA at crew pace (Instinct forest counter); placement guidance
// judged by the full verdict (Instinct same-plot hotel refusals).
// Prayer activity expiry was unbounded on re-entry.
// Completing a prayer grants exactly 60 game-minutes of activity
// (PRAYER_BUFF_DURATION_MINUTES) and production reads
// prayerBuffUntil > now for up to +28% at the workplace, but the
// hydrate sanitizer accepted any finite future minute: one forged
// record (e.g. 1e12) loaded as a permanent production buff that no
// prayer ever granted. Law: the expiry revives only within the
// kingdom's own lived time plus the one granted hour — a month is
// 30 days x 1440 game-minutes, so at totalMonths M no honest expiry
// exceeds (M+1)*43200+60. Honest expiries survive exact; negative
// or junk invents no activity.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { advanceProductionTick, cyclePaceForSlot } from '../src/game/production';
import { evaluatePlacement, nearestValidPlotAr } from '../src/game/placementValidity';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
const worker = sim.citizens.find((c) => c.jobCubeId !== null) ?? sim.citizens[0];
check('simulation has a citizen', !!worker);

const MONTH_MINUTES = 30 * 1440;
const honestUntil = 10 * MONTH_MINUTES + 30;
const cap = 11 * MONTH_MINUTES + 60;
const state: GameState = {
  ...sim,
  totalMonths: 10,
  citizens: sim.citizens.map((c) => c.id === worker.id
    ? { ...c, prayerBuffUntil: honestUntil }
    : c),
};
const restored = hydrateGameState(serializeGameState(state, T + 3600000));
check('honest prayer expiry survives exact',
  restored.citizens.find((c) => c.id === worker.id)!.prayerBuffUntil === honestUntil,
  String(restored.citizens.find((c) => c.id === worker.id)!.prayerBuffUntil));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T + 3600000);
const forgedCitizens = (patch: Record<string, unknown>) => ({
  ...unstamped,
  citizens: (unstamped.citizens as Array<Record<string, unknown>>).map((c) =>
    c.id === worker.id ? { ...c, ...patch } : c),
});
const forged = hydrateGameState(forgedCitizens({ prayerBuffUntil: 1e12 }) as never);
const forgedUntil = forged.citizens.find((c) => c.id === worker.id)!.prayerBuffUntil ?? 0;
check('forged far-future expiry is bounded by lived time + one hour',
  forgedUntil <= cap, String(forgedUntil));
check('bounded expiry is not a permanent buff',
  forgedUntil - 10 * MONTH_MINUTES <= MONTH_MINUTES + 60, String(forgedUntil));

const negative = hydrateGameState(forgedCitizens({ prayerBuffUntil: -500 }) as never);
check('negative expiry invents no activity',
  (negative.citizens.find((c) => c.id === worker.id)!.prayerBuffUntil ?? 0) === 0);
const junk = hydrateGameState(forgedCitizens({ prayerBuffUntil: 'x' }) as never);
check('junk expiry invents no activity',
  (junk.citizens.find((c) => c.id === worker.id)!.prayerBuffUntil ?? 0) === 0);
const atCap = hydrateGameState(forgedCitizens({ prayerBuffUntil: cap }) as never);
check('expiry at the honest ceiling survives',
  atCap.citizens.find((c) => c.id === worker.id)!.prayerBuffUntil === cap);

// Instinct live V3.472/V3.473: forest cycle counter fell ~0.47 per
// real second while labelled «ثانية». Forest is a general-production
// theme (not a chain theme), so V3.472's chain ETA never reached it:
// the panel printed raw cycle units while progress advances by the
// crew pace each 1s tick. The pace the panel divides by must be the
// pace the tick advances by.
const fresh = createFreshGameState(T, 11, createSeededRng(11));
const forestCube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId)!;
const forestCubes = fresh.cubes.map((c) => c.id === forestCube.id
  ? { ...c, themeId: 'forest' as const, progress: 10 }
  : { ...c, themeId: null, secondThemeId: null });
const forestWorker = {
  ...sim.citizens[0],
  jobCubeId: forestCube.id,
  jobSlot: 0 as const,
  jobThemeId: 'forest' as const,
  employerId: null,
  needHistory7: [0, 0, 0, 0, 0, 0, 0],
};
const forestCitizens = [forestWorker, ...sim.citizens.slice(1).map((c) => ({ ...c, jobCubeId: null }))];
const pace = cyclePaceForSlot({
  cubes: forestCubes, citizens: forestCitizens, totalMonths: sim.totalMonths,
  kingdomPath: sim.kingdomPath, cubeId: forestCube.id, slot: 0,
});
check('forest crew pace is bent below 1', pace > 0 && pace < 1, String(pace));
const ticked = advanceProductionTick(
  forestCubes, { ...sim.warehouse }, sim.gold, forestCitizens.length,
  forestCitizens, {}, 0, sim.totalMonths, sim.kingdomPath,
);
const delta = ticked.cubes[forestCube.id].progress - 10;
check('panel pace equals tick progress delta', Math.abs(delta - pace) < 1e-9,
  `delta ${delta} pace ${pace}`);
check('honest ETA falls one second per tick',
  Math.abs((75 - 10) / pace - (75 - 10 - delta) / pace - 1) < 1e-9);

// Instinct live: every hotel refusal ended with the same plot
// coordinate. The guidance must name a plot the FULL placement
// verdict accepts — a plot reserved for an embassy (or closing the
// genesis pair) passes the weaker candidate check yet refuses on
// the tap, so naming it sends the player in a circle.
const empties = fresh.cubes.filter((c) => !c.themeId && !c.secondThemeId && !c.naturalFeature);
const crowded = fresh.cubes.map((c) => !c.themeId && !c.secondThemeId && !c.naturalFeature
  ? { ...c, owner: 'player' as const, themeId: 'house' as const }
  : c);
const fromPlot = empties[0];
const embassyPlot = empties[1];
crowded[fromPlot.id] = { ...fromPlot, owner: 'player' as const };
crowded[embassyPlot.id] = { ...embassyPlot, owner: 'player' as const };
const guide = nearestValidPlotAr(
  { cubes: crowded, level: 2, embassyPlotCubeIds: new Set([embassyPlot.id]) },
  crowded[fromPlot.id], 'hotel',
);
check('guidance never names an embassy-reserved plot',
  !guide.includes(`صف ${embassyPlot.row + 1}، عمود ${embassyPlot.col + 1}`), guide);
check('guidance says buy land when no owned plot truly fits',
  guide.includes('اشترِ أرض جديدة'), guide);
const embassyVerdict = evaluatePlacement(
  { cubes: crowded, level: 2, embassyPlotCubeIds: new Set([embassyPlot.id]) },
  crowded[embassyPlot.id], 'hotel',
);
check('embassy plot itself refuses (the circle Instinct walked)',
  !embassyVerdict.valid && embassyVerdict.reason === 'embassy_plot');

let after: GameState = restored;
for (let i = 0; i < 60; i++) after = gameReducer(after, { type: 'TICK', now: T + 3600000 + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(after.gold) && after.citizens.length > 0);
console.log(`population ${after.citizens.length} satisfaction ${after.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);

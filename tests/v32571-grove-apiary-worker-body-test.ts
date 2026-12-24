// V3.2571 — palm grove / apiary / rubber grove workers
// had no visual profession: professionForTheme returned
// null for the only three worker themes missing from its
// map, so themeToWorkerRole was null and a staffed seat
// never entered staffedWorkSlots — the workplace looked
// empty while its real worker produced. Owner law
// 2026-12-23: a worker stands inside his workplace or
// right beside it. They join the farmer profession (same
// field work, uniform and hoe action as orchard/tea).
// Negative law kept: an unstaffed seat invents no body.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { THEMES } from '../src/game/constants';
import {
  professionForTheme, visualIdentityForCitizen,
  packCitizenIdentity, unpackCitizenIdentity,
} from '../src/game/citizenLook';
import { themeToWorkerRole } from '../src/world3d/peopleAgents';
import { actionForRole } from '../src/world3d/actionPose';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2571', num(GAME_VERSION) >= 2571, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32571-grove-apiary-worker-body-test.ts'"));

for (const theme of ['palm_grove', 'apiary', 'rubber_grove'] as const) {
  ok(`${theme} is a real workplace`,
    (THEMES[theme] as any).workers > 0,
    String((THEMES[theme] as any).workers));
  ok(`${theme} profession is farmer`,
    professionForTheme(theme) === 'farmer',
    String(professionForTheme(theme)));
  ok(`${theme} worker role enters staffed slots`,
    themeToWorkerRole(theme) === 'farmer',
    String(themeToWorkerRole(theme)));
  // A seated adult wears the profession; identity packs it
  // for visitors exactly like every other farmer.
  const seated = visualIdentityForCitizen(
    { id: 7, gender: 'm', birthMonth: 0, jobThemeId: theme },
    360, new Set([7]));
  ok(`${theme} seated citizen wears farmer`,
    seated.profession === 'farmer', JSON.stringify(seated));
  ok(`${theme} identity round-trips`,
    unpackCitizenIdentity(packCitizenIdentity(seated))?.profession
      === 'farmer');
  // Negative: same record NOT in the working set (unstaffed
  // seat) wears no profession — no invented worker body.
  const unseated = visualIdentityForCitizen(
    { id: 7, gender: 'm', birthMonth: 0, jobThemeId: theme },
    360, new Set<number>());
  ok(`${theme} unstaffed invents no worker`,
    unseated.profession === null, JSON.stringify(unseated));
}
// Grove/apiary work is tending trees and hives, not
// hoeing soil: tend action + tend clip (v32546 intent),
// capped beside the workplace like other stations.
for (const theme of ['palm_grove', 'apiary', 'rubber_grove']) {
  ok(`${theme} worker tends, not hoes`,
    actionForRole('farmer', theme) === 'tend',
    actionForRole('farmer', theme));
  ok(`${theme} working clip tends`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: 'farmer', themeId: theme }) === 'tend');
}
// V3.2618: orchard hands tend trees, never hoe.
ok('orchard farmer tends trees',
  actionForRole('farmer', 'orchard') === 'tend');

// No other workplace is left bodiless, and no non-workplace
// gained a worker role.
const bodiless = Object.entries(THEMES)
  .filter(([, t]: any) => t.workers > 0)
  .filter(([id]: any) => professionForTheme(id) === null)
  .map(([id]) => id);
ok('every worker theme has a visible profession',
  bodiless.length === 0, bodiless.join(','));
for (const theme of ['house', 'garden', 'mosque'] as const) {
  ok(`${theme} stays workerless`,
    themeToWorkerRole(theme) === null,
    String(themeToWorkerRole(theme)));
}
// Neighbour roles untouched.
ok('orchard still farmer', professionForTheme('orchard') === 'farmer');
ok('sea still fisher', professionForTheme('sea') === 'fisher');
ok('palace still police', professionForTheme('palace') === 'police');
ok('mill still miller', professionForTheme('mill') === 'miller');

// Staffed gate + visible-body cap unchanged in source: a
// slot enters only when staffed (sea excepted), and the
// roster still caps at MAX_VISIBLE_AGENTS.
const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('staffed gate kept',
  agents.includes("if (role && (entry.themeId === 'sea' || staffedSlots.has(slotKey)))"));
ok('visible cap kept',
  agents.includes('MAX_VISIBLE_AGENTS') &&
  agents.includes('desiredSpecs.length >= workerCap'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

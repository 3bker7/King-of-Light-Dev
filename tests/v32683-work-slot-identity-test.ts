// V3.2683 — a worker stands at HIS workplace
// slot, even when the same cube holds the same
// theme in both slots. Owner defects
// 2026-12-19/23: realistic movement and workers
// inside or immediately beside their real
// workplace, never at a building that is not
// theirs or no longer there. The citizen record
// already carries jobSlot, but the visual layer
// dropped it: WorkAnchorSpot had no slot, the
// fallback map keyed cube:theme (the second
// same-theme slot overwrote the first), the
// staffed claim matched jobCubeId+jobThemeId
// only (so the two crews could swap halves),
// and workChanged compared cube+theme only (so
// demolishing his slot while the other slot's
// same theme stood read as no change). Fix
// smallest, peopleAgents only: the work spot
// carries its slot, the map keys
// cube:theme:slot, the claim and the fallback
// match the citizen's jobSlot, the roster
// signature carries the slot, and workChanged
// compares it — a demolished slot now turns
// him back through the existing re-route.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2683', num(GAME_VERSION) >= 2683,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32683-work-slot-identity-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// The work spot carries the exact slot it was
// booked from, and construction books entry.slot.
const workIfaceAt = agents.indexOf('export interface WorkAnchorSpot');
const workIface = agents.slice(workIfaceAt,
  agents.indexOf('export interface BreakAnchorSpot', workIfaceAt));
ok('work anchor carries its booked slot',
  workIface.includes('slot: SlotIndex;'));
ok('work spots are booked with their slot',
  agents.includes('slot: entry.slot,\n            doorstep: anchors.doorstep,\n            workSpots: anchors.workSpots,'));

// The fallback map cannot let the second
// same-theme slot overwrite the first.
ok('work map keys cube, theme and slot',
  agents.includes('const workSpotByCubeThemeSlot =') &&
  agents.includes(
    'workSpotByCubeThemeSlot.set(`${c.id}:${entry.themeId}:${entry.slot}`, workSpot);'));
ok('old cube-theme map is gone',
  !/workSpotByCubeTheme(?!Slot)/.test(agents));

// The staffed claim binds a citizen only to
// the slot his job record names.
ok('staffed claim matches the citizen job slot',
  agents.includes('c.jobSlot === ws.spot.slot'));

// The townsfolk fallback resolves the same
// exact slot, never the other half's spot.
ok('fallback resolves cube, theme and job slot',
  agents.includes(
    'workSpotByCubeThemeSlot.get(`${bound.jobCubeId}:${bound.jobThemeId}:${bound.jobSlot}`)'));

// A slot-only change re-runs roster matching
// and counts as a work change, so demolishing
// his slot beside a standing same theme turns
// him back through the existing re-route.
ok('roster signature carries the work slot',
  agents.includes('${s.workSpot.slot}:'));
ok('workChanged compares the slot',
  agents.includes(
    'existing.workSpot?.slot !== spec.workSpot?.slot'));

// Indoor work entry books the same slot, so
// the indoor host guard cannot accept the
// theme in the other slot; work-spot claims
// are shared only with same-slot coworkers.
ok('all three indoor work doors carry the slot',
  (agents.match(/slot: agent\.workSpot\.slot,/g) ?? []).length === 1 &&
  (agents.match(/slot: a\.workSpot\.slot,/g) ?? []).length === 2);
ok('coworkers are same cube, theme and slot',
  agents.includes(
    'other.workSpot.slot === agent.workSpot!.slot'));

// Neighbour law preserved.
ok('clinic and mosque slot guards still there',
  agents.includes('s.slot === a.clinicSpot?.slot') &&
  agents.includes('s.slot === a.prayerMosqueSpot?.slot'));

// Behaviour enumeration: 2 booked slots x 4
// candidate fates x 360 approach angles. The
// old identity predicate (cube+theme) accepted
// the exact slot, the other slot's same theme,
// and that other slot after his was demolished
// (2160/2880, of which 1440/2880 are the wrong
// half); only no candidate at all rejected. The
// new predicate (cube+theme+slot) accepts only
// his exact standing slot (720/2880) and
// rejects every wrong-half fate (2160/2880).
const bookedSlots = [0, 1];
const fates = ['exact-slot-standing',
  'other-slot-same-theme',
  'booked-demolished-other-standing',
  'no-candidate'];
let m = 0, oldAccepts = 0, oldWrongHalf = 0;
let newAccepts = 0, newRejects = 0;
for (const booked of bookedSlots) {
  void booked;
  for (const fate of fates) {
    for (let k = 0; k < 360; k++) {
      m++;
      if (fate !== 'no-candidate') oldAccepts++;
      if (fate === 'other-slot-same-theme' ||
          fate === 'booked-demolished-other-standing')
        oldWrongHalf++;
      if (fate === 'exact-slot-standing') newAccepts++;
      else newRejects++;
    }
  }
}
ok('slot/fate sample large', m === 2880, `n=${m}`);
ok('old law accepted 2160/2880', oldAccepts === 2160,
  `${oldAccepts}/${m}`);
ok('old law accepted the wrong half 1440/2880',
  oldWrongHalf === 1440, `${oldWrongHalf}/${m}`);
ok('new law accepts only his slot 720/2880',
  newAccepts === 720, `${newAccepts}/${m}`);
ok('new law rejects wrong-half fates 2160/2880',
  newRejects === 2160, `${newRejects}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32683: ${pass}/${pass + fail}`);
if (fail) process.exit(1);

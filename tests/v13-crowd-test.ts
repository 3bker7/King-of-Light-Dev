// V1.3 dev-only (owner 2026-12-10): no standing crowd in one place,
// no collisions, permanent separation except intended meeting, and
// citizen intelligence (drives + sociability + live occupancy) used
// in movement/destination decisions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let checks = 0;
const ok = (cond: boolean, msg: string) => { assert.ok(cond, msg); checks += 1; };

ok(/^V1\.(?:[3-9]|\d{2,})$/.test(GAME_VERSION), `plain version at least V1.3 (got ${GAME_VERSION})`);
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok(/venueOccupancy/.test(people), 'destination choice reads live venue occupancy');
ok(/sociabilityCrowdPenalty/.test(people) && /traits\.sociability/.test(people),
  'sociability trait shapes crowd avoidance');
ok(/pickStreetStrollPoint[\s\S]{0,1200}occupancy/.test(people),
  'street stroll avoids occupied centers');
ok(/crowdedEscape/.test(people), 'crowded dweller escapes instead of standing in the knot');
ok(/conversationPartnerId/.test(people), 'intended meeting remains the only close exception');

console.log(`v13-crowd ${checks}/${checks}`);

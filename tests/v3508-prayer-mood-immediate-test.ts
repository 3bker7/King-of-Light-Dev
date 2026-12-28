// V3.508 — Instinct V3.502: prayer attendance 16/16, memory +1,
// buff set, but stored mood literally unchanged across two
// prayers (cache refreshed only monthly). Completion now
// recomputes stored mood from memories at once. Illness jewel
// enlarged (0.11 radius unseen in 8 frames with 13 ill).
import { readFileSync } from 'fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (c) console.log('ok -', n);
  else { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.508', Number(GAME_VERSION.replace('V3.', '')) >= 508, GAME_VERSION);

const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
let crossing: GameState = {
  ...fresh,
  clock: { secondsOfDay: 719 * 60, totalGameSeconds: (719 - 480) * 60 },
  lastPrayerTriggerKey: null,
};
for (let i = 0; i < 4 && !crossing.prayerBanner; i += 1) {
  crossing = gameReducer(crossing, { type: 'TICK' });
}
ok('session started', crossing.activePrayer !== null);
if (crossing.activePrayer) {
  const attendee = crossing.activePrayer.attendees[0];
  const before = crossing.citizens.find((c) => c.id === attendee.citizenId)!;
  const done = gameReducer(crossing, {
    type: 'PRAYER_CITIZEN_COMPLETED',
    sessionId: crossing.activePrayer.id,
    citizenId: attendee.citizenId,
  });
  const after = done.citizens.find((c) => c.id === attendee.citizenId)!;
  ok('stored mood rises at once', (after.mood ?? -999) > (before.mood ?? 0),
    `${before.mood} -> ${after.mood} piety=${after.traits.piety}`);
}
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const geo = people.match(/OctahedronGeometry\(([\d.]+)\)/);
ok('illness jewel visible size', !!geo && parseFloat(geo[1]) >= 0.16, geo?.[1]);
console.log(fails ? `${fails} FAIL` : 'v3508 ok');
process.exit(fails ? 1 : 0);

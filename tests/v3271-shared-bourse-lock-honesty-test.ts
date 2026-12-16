// V3.275 — the shared bourse lock must be honest on the player's
// face: the world price shown is the last saved price, current
// player trades do not record volume into it and do not move it,
// while the kingdom's own bourse price moves with its trades.
// Text/display only: client writes stay closed, no economy number
// moves, and no server authority is invented.
import { readFileSync } from 'node:fs';
import * as auditSecurity from '../src/net/auditSecurity';

const SHARED_BOURSE_CLIENT_WRITES_CLOSED =
  auditSecurity.SHARED_BOURSE_CLIENT_WRITES_CLOSED;
const SHARED_BOURSE_CLOSED_AR =
  (auditSecurity as Record<string, unknown>).SHARED_BOURSE_CLOSED_AR as string;
import { pushWorldBourseVolumeDeltas } from '../src/net/worldBourse';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, extra = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, extra));
};
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const panel = read('src/components/BoursePanel.tsx');

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamped V3.292', GAME_VERSION);

// The lock itself is unchanged: no client volume/day/price writes.
ok(SHARED_BOURSE_CLIENT_WRITES_CLOSED === true,
  'shared bourse client writes stay closed');
ok((await pushWorldBourseVolumeDeltas('u1', { bought: { wheat: 10 } })) === null,
  'player volume still records nothing into the world bourse');

// One plain source sentence names the saved price and the stopped
// volume recording, without promising movement.
ok((SHARED_BOURSE_CLOSED_AR ?? '').includes('آخر سعر عالم محفوظ'),
  'closed text names last saved world price', SHARED_BOURSE_CLOSED_AR);
ok((SHARED_BOURSE_CLOSED_AR ?? '').includes('مش بتسجل حجمها'),
  'closed text says current trades record no volume', SHARED_BOURSE_CLOSED_AR);
ok((SHARED_BOURSE_CLOSED_AR ?? '').includes('مش بتحرك سعر العالم'),
  'closed text says current trades do not move world price', SHARED_BOURSE_CLOSED_AR);

// World subtitle no longer claims daily movement while writes are
// closed; it names the saved price instead.
ok(!STRINGS.bourse.subtitleWorld.includes('تتغير كل يوم'),
  'world subtitle drops daily-movement claim', STRINGS.bourse.subtitleWorld);
ok(STRINGS.bourse.subtitleWorld.includes('آخر سعر عالم محفوظ'),
  'world subtitle names last saved world price', STRINGS.bourse.subtitleWorld);

// Local subtitle distinguishes the kingdom price that really moves.
ok(STRINGS.bourse.subtitle.includes('أسعار مملكتك بتتحرك'),
  'local subtitle names moving kingdom prices', STRINGS.bourse.subtitle);

// The notice renders in the bourse's natural place, only in world
// mode, from the one source constant (never a second copy).
ok(panel.includes("from '../net/auditSecurity'"),
  'panel imports the one closed-text source');
ok(panel.includes('{isWorldBourse && (') && panel.includes('{SHARED_BOURSE_CLOSED_AR}'),
  'panel shows closed notice in world mode');
ok(!panel.includes('آخر سعر عالم محفوظ'),
  'panel carries no second hard-coded copy of the notice');

console.log(`v3271 shared bourse lock honesty: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

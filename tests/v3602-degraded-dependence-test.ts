// V3.602: advisor dependence network, seat-capture and private
// evidence counted a degraded (stopped, unpaid upkeep) private
// shop as a live intermediary the kingdom depends on, although a
// stopped building serves nobody (V3.552+ law). A stopped private
// shop is no dependence edge and no captured seat; a standing one
// still counts (control).
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  auditDependenceNetwork,
  buildDependenceEdges,
  privateEvidence,
  seatCaptureShare,
} from '../src/game/kingdomIdentity';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.602', parseFloat(GAME_VERSION.slice(1)) >= 3.602, GAME_VERSION);

const shop = (degraded: boolean, owner = 7) => ({
  id: 1, owner: 'player', privateOwnerId: owner,
  themeId: 'shop', secondThemeId: null, degraded,
});

// Stopped sole intermediary: no edge, no single point of failure.
ok('degraded shop is no dependence edge',
  buildDependenceEdges([shop(true)] as never).length === 0);
ok('degraded shop is no single point of failure',
  auditDependenceNetwork(buildDependenceEdges([shop(true)] as never)).singlePointOfFailure === false);
ok('degraded shop captures no seat',
  seatCaptureShare([shop(true)] as never) === 0);
ok('degraded shop is no private evidence',
  privateEvidence([shop(true)] as never).privateSlots === 0);

// Mixed: only the standing shop counts, whoever owns the stopped one.
const mixed = [shop(true, 7), { ...shop(false, 9), id: 2 }];
ok('mixed: one live edge', buildDependenceEdges(mixed as never).length === 1);
ok('mixed: seat share from standing only',
  seatCaptureShare(mixed as never) === 1);
ok('mixed: evidence slots standing only',
  privateEvidence(mixed as never).privateSlots === 1);

// Control: standing shop still counts everywhere.
ok('control: standing shop is an edge',
  buildDependenceEdges([shop(false)] as never).length === 1);
ok('control: standing shop captures its seat',
  seatCaptureShare([shop(false)] as never) === 1);
ok('control: standing shop is private evidence',
  privateEvidence([shop(false)] as never).privateSlots === 1);

console.log(fails ? `${fails} FAIL` : 'v3602 ok');
process.exit(fails ? 1 : 0);

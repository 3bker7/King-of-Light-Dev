// V3.2049 — embassy panel headings printed fixed plural headers
// «طلبات سفارة واردة (1 طلب)», «السفارات القائمة (1 سفارة)»,
// «طلبات مرسلة بانتظار موافقة المضيف (2 طلبان)» while the counted
// nouns themselves agree; headers now counted via countedVerbAr,
// matching counted headers V3.2013–V3.2048. Cap is 4 agreements
// (pending included) for live/outgoing; incoming is uncapped on
// the host side, so 11+ singularizes too. Display only;
// no embassy rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  countedVerbAr,
  embassiesCountAr,
  requestsCountAr,
} from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2049, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32049-embassy-headings-agreement-test.ts'"));

const src = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
ok('source incoming header counted',
  src.includes(
    "countedVerbAr(incomingPending.length, 'طلب سفارة وارد', 'طلبا سفارة واردان', 'طلبات سفارة واردة')"));
ok('source active header counted',
  src.includes(
    "countedVerbAr(liveAgreements.length, 'السفارة القائمة', 'السفارتان القائمتان', 'السفارات القائمة')"));
ok('source outgoing header counted',
  src.includes(
    "countedVerbAr(outgoingPending.length, 'طلب مرسل', 'طلبا مرسلان', 'طلبات مرسلة')"));
ok('source fixed plural incoming gone',
  !src.includes('طلبات سفارة واردة ({requestsCountAr'));
ok('source fixed plural active gone',
  !src.includes('السفارات القائمة ({embassiesCountAr'));
ok('source fixed plural outgoing gone',
  !src.includes('طلبات مرسلة بانتظار موافقة المضيف ({requestsCountAr'));

const incoming = (n: number) =>
  `${countedVerbAr(n, 'طلب سفارة وارد', 'طلبا سفارة واردان', 'طلبات سفارة واردة')} (${requestsCountAr(n)})`;
const active = (n: number) =>
  `${countedVerbAr(n, 'السفارة القائمة', 'السفارتان القائمتان', 'السفارات القائمة')} (${embassiesCountAr(n)})`;
const outgoing = (n: number) =>
  `${countedVerbAr(n, 'طلب مرسل', 'طلبا مرسلان', 'طلبات مرسلة')} بانتظار موافقة المضيف (${requestsCountAr(n)})`;

ok('incoming 1 singular', incoming(1) === 'طلب سفارة وارد (1 طلب)', incoming(1));
ok('incoming 2 dual', incoming(2) === 'طلبا سفارة واردان (2 طلبان)', incoming(2));
ok('incoming 3 plural kept', incoming(3) === 'طلبات سفارة واردة (3 طلبات)', incoming(3));
// Incoming is not capped by the host cap (send gate checks guest),
// so 11+ is reachable and must singularize.
ok('incoming 11 singular', incoming(11) === 'طلب سفارة وارد (11 طلبًا)', incoming(11));
ok('active 0 plural kept', active(0) === 'السفارات القائمة (0 سفارة)', active(0));
ok('active 1 singular', active(1) === 'السفارة القائمة (1 سفارة)', active(1));
ok('active 2 dual', active(2) === 'السفارتان القائمتان (2 سفارتان)', active(2));
ok('active 4 plural kept', active(4) === 'السفارات القائمة (4 سفارات)', active(4));
ok('outgoing 1 singular',
  outgoing(1) === 'طلب مرسل بانتظار موافقة المضيف (1 طلب)', outgoing(1));
ok('outgoing 2 dual',
  outgoing(2) === 'طلبا مرسلان بانتظار موافقة المضيف (2 طلبان)', outgoing(2));
ok('outgoing 3 plural kept',
  outgoing(3) === 'طلبات مرسلة بانتظار موافقة المضيف (3 طلبات)', outgoing(3));
ok('lines under 12 words',
  [1, 2, 3, 4].every((n) =>
    words(incoming(n)) < 12 && words(active(n)) < 12 &&
    words(outgoing(n)) < 12) && words(active(0)) < 12);

// 60-tick simulation stays sound.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

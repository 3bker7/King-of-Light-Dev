// V3.1810 — embassy panel headings printed their counts bare
// («طلبات سفارة واردة (2)», «السفارات القائمة (3)»,
// «طلبات مرسلة بانتظار موافقة المضيف (11)»), while sibling
// panel headings name the counted noun. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1810, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31810-embassy-headings-counted-noun-test.ts'"));

const mod: any = await import('../src/game/countNounAr');
const { requestsCountAr, embassiesCountAr } = mod;

ok('embassies helper exists', typeof embassiesCountAr === 'function');
ok('one embassy singular',
  embassiesCountAr?.(1) === '1 سفارة', embassiesCountAr?.(1));
ok('two embassies dual',
  embassiesCountAr?.(2) === '2 سفارتان', embassiesCountAr?.(2));
ok('three embassies plural',
  embassiesCountAr?.(3) === '3 سفارات', embassiesCountAr?.(3));
ok('eleven embassies singular',
  embassiesCountAr?.(11) === '11 سفارة', embassiesCountAr?.(11));
ok('two requests dual',
  requestsCountAr?.(2) === '2 طلبان', requestsCountAr?.(2));
ok('three requests plural',
  requestsCountAr?.(3) === '3 طلبات', requestsCountAr?.(3));
ok('eleven requests singular accusative',
  requestsCountAr?.(11) === '11 طلبًا', requestsCountAr?.(11));

const src = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
ok('incoming heading named',
  src.includes("countedVerbAr(incomingPending.length, 'طلب سفارة وارد', 'طلبا سفارة واردان', 'طلبات سفارة واردة')"));
ok('active heading named',
  src.includes("countedVerbAr(liveAgreements.length, 'السفارة القائمة', 'السفارتان القائمتان', 'السفارات القائمة')"));
ok('outgoing heading named',
  src.includes("countedVerbAr(outgoingPending.length, 'طلب مرسل', 'طلبا مرسلان', 'طلبات مرسلة')"));
ok('no bare incoming count',
  !src.includes('طلبات سفارة واردة ({requestsCountAr(incomingPending.length)})'));
ok('no bare active count',
  !src.includes('السفارات القائمة ({embassiesCountAr(liveAgreements.length)})'));
ok('no bare outgoing count',
  !src.includes('طلبات مرسلة بانتظار موافقة المضيف ({requestsCountAr(outgoingPending.length)})'));

for (const line of [
  `طلبات سفارة واردة (${requestsCountAr?.(11) ?? ''})`,
  `السفارات القائمة (${embassiesCountAr?.(3) ?? ''})`,
  `طلبات مرسلة بانتظار موافقة المضيف (${requestsCountAr?.(2) ?? ''})`,
]) {
  ok('line under 12 words', words(line) < 12, line);
}

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

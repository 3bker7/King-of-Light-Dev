// V3.1809 — bulk-buy confirmation bar printed blocked lands bare
// with a fixed adjective («2 غير متاحة», «3 غير متاحة»), the
// selected ratio with a fixed singular («2 / 20 أرض»), and the
// confirm button with a bare count («تأكيد الشراء (2)»), while
// sibling land faces name the counted noun. Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1809, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31809-bulk-buy-bar-counted-noun-test.ts'"));

const mod: any = await import('../src/game/countNounAr');
const { landsCountAr, landsObjectCountAr, unavailableLandsCountAr } = mod;

ok('unavailable helper exists', typeof unavailableLandsCountAr === 'function');
ok('one unavailable singular',
  unavailableLandsCountAr?.(1) === '1 أرض غير متاحة', unavailableLandsCountAr?.(1));
ok('two unavailable dual',
  unavailableLandsCountAr?.(2) === '2 أرضان غير متاحتان', unavailableLandsCountAr?.(2));
ok('three unavailable plural',
  unavailableLandsCountAr?.(3) === '3 أراضٍ غير متاحة', unavailableLandsCountAr?.(3));
ok('eleven unavailable singular accusative',
  unavailableLandsCountAr?.(11) === '11 أرضًا غير متاحة', unavailableLandsCountAr?.(11));
ok('selected two dual', landsCountAr?.(2) === '2 أرضان', landsCountAr?.(2));
ok('cap twenty singular accusative',
  landsCountAr?.(20) === '20 أرضًا', landsCountAr?.(20));
ok('confirm two oblique dual',
  landsObjectCountAr?.(2) === '2 أرضين', landsObjectCountAr?.(2));
ok('confirm three plural',
  landsObjectCountAr?.(3) === '3 أراضٍ', landsObjectCountAr?.(3));
ok('confirm eleven singular accusative',
  landsObjectCountAr?.(11) === '11 أرضًا', landsObjectCountAr?.(11));

const src = readFileSync('src/App.tsx', 'utf8');
ok('selected ratio named',
  src.includes('{landsCountAr(bulkSummary.selectedCount)} / {landsCountAr(BULK_BUY_MAX_CUBES)}'));
ok('blocked named',
  src.includes('`${unavailableLandsCountAr(bulkSummary.blockedIds.length)}. `'));
ok('confirm named',
  src.includes('تأكيد شراء {landsObjectCountAr(bulkSummary.buyableIds.length)}'));
ok('no bare blocked adjective',
  !src.includes('`${bulkSummary.blockedIds.length} غير متاحة. `'));
ok('no fixed singular ratio',
  !src.includes('{bulkSummary.selectedCount} / {BULK_BUY_MAX_CUBES} أرض'));
ok('no bare confirm count',
  !src.includes('تأكيد الشراء ({bulkSummary.buyableIds.length})'));

for (const line of [
  `شراء متعدد ${landsCountAr?.(2) ?? ''} / ${landsCountAr?.(20) ?? ''}`,
  `${unavailableLandsCountAr?.(11) ?? ''}.`,
  `تأكيد شراء ${landsObjectCountAr?.(11) ?? ''}`,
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

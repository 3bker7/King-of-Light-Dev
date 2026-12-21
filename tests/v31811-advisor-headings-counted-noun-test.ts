// V3.1811 — advisor panel headings printed their counts bare
// («طلبات استثمار المواطنين (2)», «عقود استثمار المواطنين (3)»,
// «برقيات الدواوين وتحليل المستشار (11)»), while sibling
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1811, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31811-advisor-headings-counted-noun-test.ts'"));

const mod: any = await import('../src/game/countNounAr');
const { requestsCountAr, contractsCountAr, faxesCountAr } = mod;

ok('two requests dual',
  requestsCountAr?.(2) === '2 طلبان', requestsCountAr?.(2));
ok('three requests plural',
  requestsCountAr?.(3) === '3 طلبات', requestsCountAr?.(3));
ok('eleven requests singular accusative',
  requestsCountAr?.(11) === '11 طلبًا', requestsCountAr?.(11));
ok('two contracts dual',
  contractsCountAr?.(2) === '2 عقدان', contractsCountAr?.(2));
ok('three contracts plural',
  contractsCountAr?.(3) === '3 عقود', contractsCountAr?.(3));
ok('eleven contracts singular accusative',
  contractsCountAr?.(11) === '11 عقدًا', contractsCountAr?.(11));
ok('two faxes dual',
  faxesCountAr?.(2) === '2 برقيتان', faxesCountAr?.(2));
ok('three faxes plural',
  faxesCountAr?.(3) === '3 برقيات', faxesCountAr?.(3));
ok('eleven faxes singular',
  faxesCountAr?.(11) === '11 برقية', faxesCountAr?.(11));

const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('investment requests heading named',
  src.includes("countedVerbAr(state.landRequests.length, 'طلب استثمار المواطنين', 'طلبا استثمار المواطنين', 'طلبات استثمار المواطنين')"));
ok('investment contracts heading named',
  src.includes("countedVerbAr((state.investmentContracts ?? []).length, 'عقد استثمار المواطنين', 'عقدا استثمار المواطنين', 'عقود استثمار المواطنين')"));
ok('office faxes heading named',
  src.includes("countedVerbAr(state.officeFaxes.length, 'برقية الدواوين وتحليل المستشار', 'برقيتا الدواوين وتحليل المستشار', 'برقيات الدواوين وتحليل المستشار')"));
ok('no bare investment requests count',
  !src.includes('طلبات استثمار المواطنين ({state.landRequests.length})'));
ok('no bare investment contracts count',
  !src.includes('عقود استثمار المواطنين ({(state.investmentContracts ?? []).length})'));
ok('no bare office faxes count',
  !src.includes('برقيات الدواوين وتحليل المستشار ({state.officeFaxes.length})'));

for (const line of [
  `طلبات استثمار المواطنين (${requestsCountAr?.(11) ?? ''})`,
  `عقود استثمار المواطنين (${contractsCountAr?.(3) ?? ''})`,
  `برقيات الدواوين وتحليل المستشار (${faxesCountAr?.(2) ?? ''})`,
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

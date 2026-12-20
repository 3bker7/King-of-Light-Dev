// V3.1478 — the «شراء وبناء» land+build offer bar disables its
// confirm button when the two funding legs cannot complete, but
// the bar only showed the total in red: no line named the real
// gold shortfall, so the player could not tell how much more
// gold the offer needs (mirror of the disabled-button honesty
// slices V3.1474-V3.1477). Name the exact shortfall then; stay
// silent when the offer is affordable.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as construction from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: unknown) =>
  typeof s === 'string'
    ? s.trim().split(/\s+/).filter(Boolean).length
    : 99;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1478, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31478-land-build-offer-shortfall-line-test.ts'"));

const line = (construction as any).landBuildOfferShortfallLineAr as
  | ((shortfallGold: number) => string | null)
  | undefined;
ok('land-build shortfall line exists', typeof line === 'function');

if (line) {
  const short = line(37);
  console.log('LINE', JSON.stringify(short));
  ok('shortfall names exact gold',
    typeof short === 'string' && short.includes('37'), String(short));
  ok('shortfall line under 12 words', words(short) < 12, String(short));
  // Quarter-price land can leave a fractional shortfall; name it
  // exactly, never floored away.
  const frac = line(11.25);
  console.log('LINE', JSON.stringify(frac));
  ok('fractional shortfall named exactly',
    typeof frac === 'string' && frac.includes('11 ذهب و25 فضة'), String(frac));
  ok('fractional line under 12 words', words(frac) < 12, String(frac));
  // Affordable / nonsense: silent.
  ok('zero shortfall stays silent', line(0) === null);
  ok('negative shortfall stays silent', line(-5) === null);
  ok('nan shortfall stays silent', line(Number.NaN) === null);
}

// The offer details carry the real plan shortfall and the bar
// renders the line beside the disabled confirm button.
const app = readFileSync('src/App.tsx', 'utf8');
ok('offer details carry shortfall', app.includes('shortfall,'));
ok('bar renders shortfall line',
  app.includes('landBuildOfferShortfallLineAr('));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

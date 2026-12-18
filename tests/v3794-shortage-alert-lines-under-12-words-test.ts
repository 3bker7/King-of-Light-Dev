// V3.794 — shortage alert obeys under-12-words law on screen.
// The covered-input detail was one 19+ word sentence appended to the
// exact-need line, and Inspector swallowed every \n in alert
// detail/remedy (no whitespace-pre-line), so all alert lines showed
// as one long paragraph.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const fresh = createFreshGameState(5);
const cube = (over: any = {}) => ({
  ...fresh.cubes[0], id: 10, row: 5, col: 5, owner: 'player',
  themeId: 'bakery', secondThemeId: null, degraded: false,
  shortage: 'no_flour', secondShortage: null,
  privateOwnerId: null, privateIntendedTheme: null, ...over,
});
const shortageAlert = (warehouse: any) =>
  deriveBuildingAlerts({
    cubes: [cube()], citizens: [], landRequests: [], warehouse,
  }).find((a) => a.kind === 'shortage');

// Covered central stock: stamp waits on building store/transport.
const covered = shortageAlert({ flour: 50, water: 50 });
check('covered shortage alert present', !!covered, JSON.stringify(covered));
for (const [i, line] of (covered?.detailAr ?? '').split('\n').entries()) {
  check(`covered detail line ${i} under 12 words`, words(line) < 12,
    `${words(line)}:${line}`);
}
check('covered meaning kept',
  (covered?.detailAr ?? '').includes('المخزن المركزي مغطي') &&
  (covered?.detailAr ?? '').includes('مش شراء'),
  covered?.detailAr);
for (const [i, line] of (covered?.remedyAr ?? '').split('\n').entries()) {
  check(`covered remedy line ${i} under 12 words`, words(line) < 12,
    `${words(line)}:${line}`);
}

// Actually missing input.
const missing = shortageAlert({ flour: 0, water: 50 });
check('missing shortage alert present', !!missing, JSON.stringify(missing));
for (const [i, line] of (missing?.detailAr ?? '').split('\n').entries()) {
  check(`missing detail line ${i} under 12 words`, words(line) < 12,
    `${words(line)}:${line}`);
}
check('missing need kept',
  (missing?.detailAr ?? '').includes('ينقص') &&
  (missing?.detailAr ?? '').includes('يوصل للمبنى'),
  missing?.detailAr);

const insp = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
check('inspector renders alert detail line breaks',
  /whitespace-pre-line[^"]*">\{alert\.detailAr\}/.test(insp));
check('inspector renders alert remedy line breaks',
  /whitespace-pre-line[^"]*">\{alert\.remedyAr\}/.test(insp));

check('version is V3.794', GAME_VERSION === 'V3.794', GAME_VERSION);
console.log(`\n==== V3.794 SHORTAGE ALERT LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);

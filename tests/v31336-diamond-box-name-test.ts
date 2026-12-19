// V3.1336 — «متجر الماس» promises a shop, yet diamonds are
// reward-only balance (never sold, never spent) and the packs
// are free in trial. Team ruling (ChatGPT + Gemini): the place
// is «صندوق الماس» everywhere on the player's face; the old name
// stays a search key so nobody who learned it gets lost.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { searchEverything } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1336, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31336-diamond-box-name-test.ts'"));

// No player-facing «متجر الماس» left in src (search keys exempt:
// the old name must keep finding the place).
const offenders: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(name)) {
      for (const line of readFileSync(p, 'utf8').split('\n')) {
        if (line.includes('متجر الماس') && !line.includes('keys:')) {
          offenders.push(`${p}: ${line.trim().slice(0, 80)}`);
        }
      }
    }
  }
};
walk('src');
ok('no «متجر الماس» on the face', offenders.length === 0,
  offenders.slice(0, 5).join(' | '));

const read = (p: string) => readFileSync(p, 'utf8');
ok('overlay titled صندوق الماس',
  read('src/components/DesignsStoreOverlay.tsx')
    .includes('>صندوق الماس</h2>'));
ok('menu row named صندوق الماس',
  read('src/components/TopBar.tsx').includes('<span>صندوق الماس</span>'));
ok('building name صندوق الماس',
  read('src/game/strings.ts').includes("name: 'صندوق الماس'"));
ok('return pill names صندوق الماس',
  read('src/game/lastPanel.ts').includes("return 'صندوق الماس'"));

const findDesigns = (q: string) => searchEverything(q)
  .find((r) => r.kind === 'menu' && r.menuId === 'designs');
ok('search صندوق الماس finds it, labelled صندوق الماس',
  findDesigns('صندوق الماس')?.labelAr === 'صندوق الماس',
  JSON.stringify(findDesigns('صندوق الماس')));
ok('search old name متجر الماس still finds it',
  !!findDesigns('متجر الماس'),
  JSON.stringify(searchEverything('متجر الماس').slice(0, 3)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31336 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);

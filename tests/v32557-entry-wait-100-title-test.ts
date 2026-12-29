// V3.2557 — entry wait 100% title truth: percent counts
// 14 boot units only; cloud gate / classification can
// still block entry at a real 100%, so «لسه بنجهّز
// دخولك… 100%» + disabled button reads finished-but-
// stuck. At 100 the title says loading is done and the
// account check is what remains. Percent/count honest,
// no 99% cap, no invented unit.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const src = read('src/components/EntryExperience.tsx');

ok('version V3.2574', Number(GAME_VERSION.replace('V3.', '')) >= 2574, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32557-entry-wait-100-title-test.ts'"));
ok('100 title names account check',
  src.includes('التحميل خلص — بنشوف حسابك…'));
ok('title switches on progress 100',
  /progress >= 100|progress === 100/.test(src));
ok('loading title kept below 100',
  src.includes('لسه بنجهّز دخولك…'));
ok('honest count kept',
  src.includes('أنجزنا {detail.doneUnits} من {detail.totalUnits}'));
ok('no 99 cap invented',
  !/Math\.min\(99|progress = 99/.test(src));
ok('wait element serves three branches',
  (src.match(/entryWaitProgressEl/g) ?? []).length >= 4);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

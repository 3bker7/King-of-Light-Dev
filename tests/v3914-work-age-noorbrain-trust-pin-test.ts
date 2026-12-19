// V3.914 — two claims verified by execution and pinned:
// (1) Work-seeking age is 18 in execution (MIN_WORK_SEEKING_AGE_YEARS
//     = ADULT_AGE_YEARS) and on the face («١٨ لـ٦٤»); the stale
//     dailyMatching header comment said 14 and is corrected.
// (2) NoorBrain's independent trust (runNoorBrainMonth) is NOT
//     called by the game loop, and the face promises no such
//     effect: stars «الثقة المكتسبة» is reputation above 50.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ADULT_AGE_YEARS, MIN_WORK_SEEKING_AGE_YEARS } from '../src/game/citizens';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(Number(GAME_VERSION.split('.')[1]) >= 914, `version at least V3.914 (${GAME_VERSION})`);

// (1) Execution age and face age agree at 18.
ok(ADULT_AGE_YEARS === 18, 'adult age 18');
ok(MIN_WORK_SEEKING_AGE_YEARS === 18, 'work-seeking age 18');
const daily = readFileSync('src/game/dailyMatching.ts', 'utf8');
ok(!daily.includes('14th birthday') && !daily.includes('turned 14'),
  'dailyMatching comment no longer says 14');
ok(daily.includes('18th birthday'), 'dailyMatching comment says 18');
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok(hud.includes('١٨ لـ٦٤'), 'face declares work age 18-64');
const labor = readFileSync('src/game/laborOffice.ts', 'utf8');
ok(labor.includes('سن الشغل ١٨–٦٤'), 'labour office face declares 18-64');
// No player-facing work-age 14 anywhere in components.
for (const f of readdirSync('src/components')) {
  if (!f.endsWith('.tsx')) continue;
  const src = readFileSync(join('src/components', f), 'utf8');
  ok(!/شغل[^'\n]{0,20}14|14[^'\n]{0,20}شغل/.test(src),
    `${f} has no work-age 14 face text`);
}

// (2) runNoorBrainMonth has no caller outside its own module, and
// the face's trust is reputation-based, declared as such.
const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const callers = walk('src').filter((p) =>
  /\.(ts|tsx)$/.test(p) &&
  !p.includes('src/ai/noor-brain/') &&
  readFileSync(p, 'utf8').includes('runNoorBrainMonth'));
ok(callers.length === 0, 'runNoorBrainMonth not called by game', callers.join(','));
ok(hud.includes('الثقة المكتسبة') && hud.includes('فوق بداية'),
  'face trust declared as reputation above start 50');
ok(!hud.includes('عقل نور') && !hud.includes('NoorBrain'),
  'face promises no NoorBrain trust effect');

console.log(`v3914: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);

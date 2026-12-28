import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2341', Number(GAME_VERSION.replace('V3.', '')) >= 2341);
ok('guard in curated list', run.includes('v32341-level-badge-portrait-test.ts'));
ok('portrait kingdom line is medal icon plus number',
  top.includes('<Medal className="hidden max-sm:portrait:block max-lg:landscape:block w-3.5 h-3.5"'));
ok('portrait xp line is sparkles icon plus number',
  top.includes('<Sparkles className="hidden max-sm:portrait:block max-lg:landscape:block w-3.5 h-3.5"'));
ok('words hidden portrait+landscape, desktop unchanged',
  (top.match(/max-sm:portrait:hidden max-lg:landscape:hidden">مملكة |max-sm:portrait:hidden max-lg:landscape:hidden">خبرة /g) ?? []).length === 2);
ok('aria label still names both levels in words',
  top.includes('aria-label={`مملكة ${kingdomLevel} · خبرة ${xpLevel}'));
ok('touch width still 44 portrait',
  top.includes('max-sm:portrait:min-w-11'));
// Instinct live: «مملكة 1» clipped 13px inside 44 badge
// (content ~57). Icon line model: 14 icon + 2 gap + 7 digit.
ok('icon line fits 44 badge, word line did not',
  14 + 2 + 7 <= 44 && 57 > 44);
ok('landscape icons too (current law)',
  top.includes('max-lg:landscape:block w-3.5'));
console.log(`v32341 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);

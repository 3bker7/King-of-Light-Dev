// V3.909 — player percent signs attach to their number («45٪»,
// never «45 ٪»): six spaced instances in satisfaction/stars/land/
// private-land/news lines were the stale-spacing half of the v3318
// failure. Scan guards against recurrence.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};

const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const files = walk('src').filter((p) => /\.(ts|tsx)$/.test(p));
const spaced = files.filter((p) => readFileSync(p, 'utf8').includes('} ٪'));
ok(spaced.length === 0, 'no spaced percent after interpolation', spaced.join(','));
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok(hud.includes('بوزن ${Math.round(WEIGHT_FOOD * 100)}٪'),
  'satisfaction weights show attached percent');

console.log(`v3909 percent spacing: ${pass}/${pass + fail}`);
if (fail) process.exit(1);

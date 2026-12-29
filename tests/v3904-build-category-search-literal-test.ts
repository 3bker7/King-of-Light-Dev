// V3.904 — build-category name claim checked: face literal is
// «الرفاهية والمجتمع» (strings.categories.welfare) and search
// indexes exactly that; «الرعاية والمجتمع» was a paraphrase.
// All five category literals must match their search labels, and
// the natural synonym «رعاية» must also find the welfare section.
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const search = readFileSync(
  new URL('../src/game/globalSearch.ts', import.meta.url), 'utf8');
for (const [key, label] of Object.entries(STRINGS.categories)) {
  check(`category ${key} literal indexed`, search.includes(`labelAr: '${label}'`), label);
}
check('synonym رعاية finds welfare section',
  /build-welfare'[^}]*keys: '[^']*رعاية/.test(search));
check('version at least V3.904', Number(GAME_VERSION.replace('V3.', '')) >= 904, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3904 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);

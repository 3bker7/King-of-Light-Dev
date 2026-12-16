// V3.296 — owner law: cubes are data units the player never sees.
// The word «مكعب» (and plurals) must not appear in any player-facing
// text: src/ strings and index.html. Logic/numbers unchanged.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_VERSION } from '../src/game/updateGuard';
import { BRIDGE_DEFS, validateBridge } from '../src/game/bridges';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const root = new URL('..', import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), 'utf8');

check('version stamp V3.296', GAME_VERSION === 'V3.418', GAME_VERSION);

// Scan every source file + index.html for the forbidden word.
const offenders: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(join(root, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(join(root, rel)).isDirectory()) walk(rel);
    else if (/\.(ts|tsx)$/.test(name) && read(rel).includes('مكعب')) offenders.push(rel);
  }
};
walk('src');
check('no cube word anywhere in src/', offenders.length === 0, offenders.join(','));
check('no cube word in index.html', !read('index.html').includes('مكعب'));

// Natural replacements are in place.
check('bridge desc says any terrain piece', BRIDGE_DEFS.wooden.descAr.includes('قطعة واحدة في أي مكان'));
check('stone bridge desc says two pieces any terrain', BRIDGE_DEFS.stone.descAr.includes('قطعتين في أي مكان'));
const verdict = validateBridge([], [], 'wooden', 0, 0, 'E');
check('bridge rejection explains without cube word',
  !verdict.ok && verdict.messageAr.includes('أرض المملكة') && !verdict.messageAr.includes('مكعب'),
  verdict.messageAr);
check('market card uses land piece wording',
  read('src/game/buildingInfo.ts').includes('قطعة أرض كاملة') &&
  read('src/game/buildingInfo.ts').includes('نصف قطعة أرض'));
check('house summary uses land piece wording',
  read('src/game/strings.ts').includes('يؤوي 5 من السكان في نصف قطعة أرض.'));
check('empty half wording natural',
  read('src/game/strings.ts').includes('النصف الفاضي'));

// Logic untouched: bridge spans/costs unchanged.
check('bridge spans/costs unchanged',
  BRIDGE_DEFS.wooden.span === 1 && BRIDGE_DEFS.wooden.cost === 50 &&
  BRIDGE_DEFS.stone.span === 2 && BRIDGE_DEFS.stone.cost === 120);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);

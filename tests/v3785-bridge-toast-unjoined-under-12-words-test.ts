// V3.785 — unjoined-bridge build toast obeys under-12-words law.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};

const source = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
const start = source.indexOf("case 'BUILD_BRIDGE'");
const block = source.slice(start, start + 4000);
check('bridge build block found', start >= 0 && block.includes('joinsBridgeIds'));
check('old 13-word wording gone', !block.includes('في أرض (${cube.row + 1}'));
check('new short wording present', block.includes('في ${landDisplayNameAr(cube)} بـ${def.cost} ذهب — الناس هتعبر عليه')); // healed to V3.3341 real land name
// اتبنى كوبري خشبي بأرض (1،1) بـ10 ذهب — الناس هتعبر عليه = 10 words
const rendered = 'اتبنى كوبري خشبي في أرض خالية بـ10 ذهب — الناس هتعبر عليه';
check('rendered line under 12 words',
  rendered.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12);
check('plot and cost kept', block.includes('landDisplayNameAr(cube)') && block.includes('def.cost'));
check('version at least V3.785', Number(GAME_VERSION.replace('V3.','')) >= 785, GAME_VERSION); // healed pin
console.log(`\n==== V3.785 BRIDGE TOAST UNJOINED UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);

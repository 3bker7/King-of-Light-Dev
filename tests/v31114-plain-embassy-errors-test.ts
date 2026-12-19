// V3.1114 — embassy player errors said «قاعدة بيانات العالم» and
// «الوضع المتصل» (technical wording on the player's face).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const embassies = strip(read('../src/net/worldEmbassies.ts'));
ok('no database wording', !embassies.includes('قاعدة') && !embassies.includes('بيانات العالم'));
ok('no connected-mode wording', !embassies.includes('الوضع المتصل'));
ok('plain sign-in guidance', embassies.includes('سجّل الدخول أولًا من «العالم المشترك»'));
ok('plain retry guidance', embassies.includes('تحقق من الاتصال وحاول تاني'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1114, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31114 ok ${pass}/${pass}`);
if (fail) process.exit(1);

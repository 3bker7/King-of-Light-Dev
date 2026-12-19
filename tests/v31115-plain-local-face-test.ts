// V3.1115 — name-save messages said «اتحفظ محليًا» and the bourse
// newsletter said «المؤشر المحلي» (technical wording on player's face).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const app = strip(read('../src/App.tsx'));
ok('no local-save wording', !app.includes('اتحفظ محليًا'));
ok('plain device-save wording', app.includes('اتحفظ على جهازك'));

const news = strip(read('../src/net/worldNewsletter.ts'));
ok('no local-index wording', !news.includes('المؤشر المحلي'));
ok('plain kingdom-inflation wording', news.includes('غلاء مملكتك'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1115, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31115 ok ${pass}/${pass}`);
if (fail) process.exit(1);

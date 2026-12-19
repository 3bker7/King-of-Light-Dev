// V3.1208 — no liquidity jargon on player face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const files = [
  '../src/components/Inspector.tsx',
  '../src/game/classes.ts',
  '../src/game/construction.ts',
  '../src/game/gameState.ts',
  '../src/game/houses.ts',
  '../src/game/kingdomIdentity.ts',
  '../src/game/liveBourse.ts',
  '../src/game/pathMemory.ts',
];
const all = files.map(read).join('\n');
const face = all.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')
  .filter(l => /[؀-ۿ]/.test(l) && !/^\s*\/\//.test(l)).join('\n');

ok('no liquidity jargon', !/سيولة/.test(face));
ok('no realizable-assets jargon', !/أصول للتحقق/.test(face));
ok('plain cash kept', /فلوس في الإيد/.test(all));
ok('plain tight cash kept', /الفلوس ضيقة/.test(all));
ok('plain bank cash kept', /فلوس بنك الشعب الجاهزة/.test(all));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1208, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31208 ok ${pass}/${pass}`);
if (fail) process.exit(1);

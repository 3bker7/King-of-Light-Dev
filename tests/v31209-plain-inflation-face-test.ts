// V3.1209 — no index jargon on player face: «مؤشر الغلاء» -> «الغلاء».
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const files = [
  '../src/components/BoursePanel.tsx',
  '../src/components/Inspector.tsx',
  '../src/game/advisor.ts',
  '../src/game/bourseView.ts',
  '../src/game/gameState.ts',
  '../src/net/worldNewsletter.ts',
];
const all = files.map(read).join('\n');
const face = all.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')
  .filter(l => /[؀-ۿ]/.test(l) && !/^\s*\/\//.test(l)).join('\n');

ok('no index jargon', !/مؤشر/.test(face));
ok('plain bourse inflation kept', /الغلاء: \{state\.inflationIndex\} نقطة/.test(all));
ok('plain advisor inflation kept', /الغلاء \$\{input\.inflationIndex\} نقطة — الأسعار تلتهم المرتبات/.test(all));
ok('plain world inflation kept', /الغلاء العالمي اليوم/.test(all));
ok('plain kingdom inflation kept', /غلاء مملكتك/.test(all));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1209, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31209 ok ${pass}/${pass}`);
if (fail) process.exit(1);

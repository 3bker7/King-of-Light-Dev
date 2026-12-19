// V3.1240 — plain place/due wording: «إحداثيات/استحقاق/التزامات/أصول»
// are technical words on the player's face. Say مكان/الموعد/اللي عليك/حاجات.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const files = [
  'src/game/citizenOrigin.ts',
  'src/game/hudDetails.ts',
  'src/game/supplyContracts.ts',
  'src/game/insolvency.ts',
  'src/game/buildingAlerts.ts',
  'src/components/SharesPanel.tsx',
  'src/game/mizanDetectors.ts',
  'src/net/worldNewsletter.ts',
];
const face = files.map((f) => readFileSync(f, 'utf8')).join('\n');
ok('no coordinates jargon', !/إحداثيات/.test(face));
ok('no due-date jargon', !/الاستحقاق/.test(face));
ok('no obligations jargon', !/الالتزامات/.test(face));
ok('no assets jargon', !/أصول/.test(face));
ok('plain mother-kingdom place present', face.includes('مكان مملكته الأم:'));
ok('plain due wording present', face.includes('لم يحن الموعد ولا تسليم بعد'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1240, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31240 ok ${pass}/${pass}`);
if (fail) process.exit(1);

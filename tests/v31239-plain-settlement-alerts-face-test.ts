// V3.1239 — plain settlement wording in alerts/contracts: «تسوية» is
// engine jargon on the player's face (building alerts, supply contract
// toasts, quarrel labels, investment line, wage arrears label, estate
// gathering). Say دفع/حل/تقسيم instead, each line under 12 words.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const files = [
  'src/game/buildingAlerts.ts',
  'src/game/supplyContracts.ts',
  'src/game/quarrelResolution.ts',
  'src/game/investmentFinance.ts',
  'src/game/wageSettlement.ts',
  'src/world3d/peopleAgents.ts',
];
const face = files.map((f) => readFileSync(f, 'utf8')).join('\n');
ok('no settlement jargon on player face', !/تسوية|تسويات|بتتسوى|اتسوّى/.test(face),
  String((face.match(/تسوية|تسويات|بتتسوى|اتسوّى/g) || []).length));
ok('plain pay wording present', face.includes('المطلوب مع دفع الشهر الجاي'));
ok('plain quarrel wording present', face.includes("'حل نزاع'"));
ok('plain arrears wording present', face.includes("'دفع متأخرات رواتب مجمعة'"));
ok('plain estate wording present', face.includes('يحضر تقسيم تركة'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1239, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31239 ok ${pass}/${pass}`);
if (fail) process.exit(1);

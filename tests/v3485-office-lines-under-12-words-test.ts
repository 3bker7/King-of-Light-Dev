// V3.485 — detail-text slice 3 (Instinct live count V3.483:
// 79 blocks >=12 words): every office explanation line — labor,
// housing, marriage, minister, King's Coin funding — plus
// building-alert hints, under 12 words each. Long explanations
// split into short lines; facts and numbers stay.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import { housingCapacityView } from '../src/game/housingOffice';
import { marriageFormationView } from '../src/game/marriageOffice';
import { ministerStatusView } from '../src/game/minister';
import { createKingsCoinState, kingsCoinFundingView } from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp', GAME_VERSION);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const checkLines = (name: string, lines: string[]) => {
  ok(lines.length > 0, `${name} lines present`, String(lines.length));
  for (const line of lines) {
    ok(words(line) < 12, `${name} line under 12`, `${words(line)}: ${line}`);
  }
};

const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
ok(sim.citizens.length > 0, 'one-minute simulation ran');

checkLines('labor', jobsSkillUnemploymentView(sim.citizens, sim.cubes, sim.citizens.length, sim.totalMonths).linesAr);
checkLines('housing', housingCapacityView(sim.citizens, sim.cubes, sim.totalMonths).linesAr);
checkLines('marriage', marriageFormationView(sim.citizens, sim.totalMonths).linesAr);
checkLines('minister', ministerStatusView(sim).linesAr);
checkLines('kingsCoin locked', kingsCoinFundingView(createKingsCoinState()).linesAr);
checkLines('kingsCoin unlocked', kingsCoinFundingView({ ...createKingsCoinState(), unlocked: true }).linesAr);

// Building-alert hint literals in source stay under the cap too.
const alerts = readFileSync('src/game/buildingAlerts.ts', 'utf8');
for (const m of alerts.matchAll(/hintAr:\s*'([^']*)'/g)) {
  ok(words(m[1]) < 12, 'alert hint under 12', `${words(m[1])}: ${m[1]}`);
}

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);

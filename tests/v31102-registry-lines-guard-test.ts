// V3.1102 — civil registry + population lines stay under 12 words.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { civilRegistryView, populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const base: any = createFreshGameState(7);
const variants: any[] = [
  base,
  { ...base, population: base.citizens.length + 3 },
  { ...base, citizens: base.citizens.map((c: any) => ({ ...c, homeCubeId: null })) },
  { ...base, eternalRecord: [{ citizenId: 9999, name: 'سابق', gender: 'm', ageAtDeath: 70, parentIds: [] }] },
];
let maxWords = 0; let lineCount = 0;
for (const v of variants) {
  for (const line of civilRegistryView(v).linesAr) { lineCount++; maxWords = Math.max(maxWords, words(line)); }
  const d = populationDashboard(v);
  maxWords = Math.max(maxWords, words(d.adviceAr));
  for (const st of d.stats) if (st.adviceAr) maxWords = Math.max(maxWords, words(st.adviceAr));
}
ok('registry lines exist', lineCount >= 100, String(lineCount));
ok('every line under 12 words', maxWords < 12, `max=${maxWords}`);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1102, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31102 ok ${pass}/${pass} maxWords=${maxWords} lines=${lineCount}`);
process.exit(fail ? 1 : 0);

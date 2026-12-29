// V3.2907 — labour advice must name real seekers, never invent farm demand.
import { readFileSync } from 'node:fs';
import { adviseFax } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2907', Number(GAME_VERSION.replace('V3.', '')) >= 2907, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32907-advisor-labor-demand-evidence-test.ts'"));

const fax: any = { id: 'fax-labor-test', office: 'labor', textAr: 'طلب توظيف', read: false, month: 0 };
function stateWithSeeker(attrs: any) {
  const s: any = createFreshGameState(Date.UTC(2026, 11, 29, 12));
  s.privateAds = [];
  s.citizens = s.citizens.map((c: any) => ({ ...c, cvFiled: false }));
  const seeker = s.citizens.find((c: any) => c.id === 8);
  seeker.cvFiled = true;
  seeker.cvFiledMonth = s.totalMonths;
  seeker.jobCubeId = null;
  seeker.birthMonth = -30;
  seeker.attrs = attrs;
  return s;
}

const professional = adviseFax(fax, stateWithSeeker({
  physical: 10, professional: 90, social: 10, health: 10, intelligence: 20,
}));
ok('no invented farm demand', !professional.recommendationAr.includes('المزارع'), professional.recommendationAr);
ok('professional seekers named with evidence', professional.recommendationAr.includes('الورش'), professional.recommendationAr);
ok('locked workshop is not armed', professional.action.type === 'none', JSON.stringify(professional.action));
ok('professional advice under 12 words', professional.recommendationAr.split(/\s+/).length < 12, professional.recommendationAr);

const physical = adviseFax(fax, stateWithSeeker({
  physical: 90, professional: 10, social: 10, health: 20, intelligence: 10,
}));
ok('real farm seekers can recommend farm', physical.recommendationAr.includes('المزارع') && physical.action.type === 'arm_theme', physical.recommendationAr);
ok('farm advice names seeker evidence', /باحث|طالب عمل/.test(physical.recommendationAr), physical.recommendationAr);
ok('farm advice under 12 words', physical.recommendationAr.split(/\s+/).length < 12, physical.recommendationAr);

const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);

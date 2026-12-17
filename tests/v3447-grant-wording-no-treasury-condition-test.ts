// V3.447 — ChatGPT V3.445 King-coin/daily-login reviews flagged a
// funding-source conflict. V3.446 fixed the advisor card; this slice
// removes the remaining old-model wording: XP text said claim works
// only «والخزينة تغطي فعلًا», and four views called it «الاستلام
// المدفوع». Owner law V3.409: goal rewards are a game grant, manual
// press only, never treasury deduction or treasury-cover condition.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { levelXpUnlockView } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const srcFiles = walk('src').filter((p) => /\.(ts|tsx)$/.test(p));
const offenders = srcFiles.filter((p) => {
  const s = readFileSync(p, 'utf8');
  return s.includes('الاستلام المدفوع') || s.includes('الخزينة تغطي فعلًا')
    || s.includes('بتموّلها الخزينة');
});
check('no old treasury-funded claim wording anywhere in src',
  offenders.length === 0, offenders.join(','));

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const xpLines = levelXpUnlockView(fresh).linesAr.join('\n');
check('XP view: grant on press, no treasury condition',
  xpLines.includes('منحة من اللعبة لما تضغط «استلم الجائزة»')
  && xpLines.includes('من غير خصم من الخزينة ولا وقوف على رصيدها')
  && !xpLines.includes('الخزينة تغطي'));

// Execution: empty treasury claim still pays, treasury untouched.
const st: any = { ...fresh, toasts: [], gold: 0, treasurySilver: 0,
  openGoals: { ...fresh.openGoals, ready: ['login:2026-12-17'] } };
const before = st.citizens.reduce(
  (n: number, c: any) => n + c.wealth * 100 + (c.wageSilver ?? 0), 0);
const a: any = gameReducer(st,
  { type: 'CLAIM_GOAL_REWARD', claimId: 'login:2026-12-17', now: T } as never);
const after = a.citizens.reduce(
  (n: number, c: any) => n + c.wealth * 100 + (c.wageSilver ?? 0), 0);
check('empty-treasury grant pays every citizen',
  Math.round(after - before) === 10 * st.citizens.length,
  `delta=${after - before}`);
check('treasury untouched by grant', a.gold === 0 && (a.treasurySilver ?? 0) === 0);

let sim = a;
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never) as any;
}
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);

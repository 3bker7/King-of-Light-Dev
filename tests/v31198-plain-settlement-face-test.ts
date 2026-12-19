// V3.1198 — no settlement/due jargon on the player face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

const advisor = read('../src/components/AdvisorOverlay.tsx');
ok('no due-month jargon in advisor', !/استحقاق شهر/.test(advisor));
ok('no settle/breach button jargon', !/تسوية\/إخلال/.test(advisor));
ok('plain due wording kept', /ميعاد التسليم شهر/.test(advisor));
const embassy = read('../src/components/EmbassyOverlay.tsx');
ok('no settled jargon in embassy', !/تمت التسوية/.test(embassy));
ok('no fee-due jargon in embassy', !/بعد استحقاق رسم/.test(embassy));
const bourse = read('../src/game/bourseView.ts');
ok('no net-demand settlement jargon', !/تسوية صافي الطلب/.test(bourse));
const invest = read('../src/game/citizenInvestmentView.ts');
ok('no monthly-settlement jargon', !/التسوية شهرية|في التسوية/.test(invest));
const finance = read('../src/game/investmentFinance.ts');
ok('no next-settlement jargon', !/مفيش تسوية جاية|التسوية:/.test(finance));

const supply = read('../src/game/supplyContracts.ts');
ok('no settled/proven jargon in supply', !/مسوّاة|مسوّى|مخلّة|تخصص مثبت|مستحق شهر/.test(supply));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1198, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31198 ok ${pass}/${pass}`);
if (fail) process.exit(1);

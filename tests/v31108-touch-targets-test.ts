// V3.1108 — remaining small player touch targets -> game sizes:
// advisor help 24px, build-dock close 28px, designs-store preview/
// activate and embassy dissolve buttons ~24px tall.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

const advisor = read('../src/components/AdvisorOverlay.tsx');
ok('advisor help button 44px', !advisor.includes('w-6 h-6 rounded-full') && advisor.includes('w-11 h-11 rounded-full'));

const dock = read('../src/components/BuildDock.tsx');
// V3.2167: expectation corrected 40px -> 44px. Both category
// close buttons (desktop aside + mobile sheet) later grew to
// min-h-11 w-11 h-11 in touch-target slices, so the old
// 40px-class expectation was stale, not a player defect.
ok('build dock close 44px', !dock.includes('w-7 h-7 rounded-lg') && (dock.match(/min-h-11 w-11 h-11 rounded-lg/g) ?? []).length >= 2);

const designs = read('../src/components/DesignsStoreOverlay.tsx');
ok('designs preview/activate 44px', !designs.includes('px-2 py-1 rounded-lg') && (designs.match(/min-h-11 px-3 py-1 rounded-lg/g) ?? []).length >= 3);

const embassy = read('../src/components/EmbassyOverlay.tsx');
ok('embassy dissolve 44px', embassy.includes('min-h-11 px-2.5 py-1 rounded-lg bg-[#FBE2DF]'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1108, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31108 ok ${pass}/${pass}`);
if (fail) process.exit(1);

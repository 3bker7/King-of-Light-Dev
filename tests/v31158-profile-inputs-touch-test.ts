// V3.1158 — people-search, profile-name and promo inputs plus
// province event button were under 44px touch height.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
const province = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
ok('people search input 44px', /بحث في الشعب بالاسم"[\s\S]{0,200}min-h-11/.test(palace));
ok('kingdom name input 44px', (shared.match(/w-full min-h-11 px-2\.5 py-1\.5/g) ?? []).length >= 2);
ok('promo input 44px', /placeholder="أدخل الكود هنا"[\s\S]{0,200}min-h-11/.test(shared));
ok('province event button 44px', /w-full min-h-11 text-right rounded-lg border px-2 py-1\.5/.test(province));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1158, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31158 ok ${pass}/${pass}`);
if (fail) process.exit(1);

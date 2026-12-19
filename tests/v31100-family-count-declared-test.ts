// V3.1100 — family count declared: self included, kin outside/deceased.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getFamilyView } from '../src/game/family';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const fresh: any = createFreshGameState(7);
const cs = fresh.citizens.slice(0, 8).map((c: any) => ({ ...c, spouseId: null, parentIds: [] }));
// household 1: self + spouse + 4 others = 6; two children live in household 2
cs.forEach((c: any, i: number) => { c.householdId = i < 6 ? 1 : 2; });
cs[0].spouseId = cs[1].id; cs[1].spouseId = cs[0].id;
cs[6].parentIds = [cs[0].id]; cs[7].parentIds = [cs[0].id];
const view: any = getFamilyView(cs[0], cs, [], fresh.totalMonths);
ok('household size 6 incl self', view.householdSize === 6, String(view.householdSize));
ok('kin outside counted', view.kinOutsideHousehold === 2, String(view.kinOutsideHousehold));
ok('deceased kin counted', view.deceasedKin === 0, String(view.deceasedKin));
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
ok('card declares self in count', /العدد يشمل صاحب البطاقة/.test(card));
ok('card declares kin outside', /kinOutsideHousehold/.test(card) && /يسكنون بيتًا آخر/.test(card));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1100, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31100 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);

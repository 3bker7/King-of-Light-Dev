// V3.1202 — no identifier/raw-field jargon in storage refusal reasons.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const cap = read('../src/game/capacityLedger.ts');
const store = read('../src/game/storageDistribution.ts');
const mat = read('../src/game/materialChains.ts');
const all = cap + store + mat;
// Player-face lines only: Arabic string literals.
const face = all.split('\n').filter(l => /[؀-ۿ]/.test(l) && /['`]/.test(l)).join('\n');

ok('no identifier jargon', !/معرف/.test(face));
ok('no raw field names', !/maxWeightGrams|maxVolumeMl/.test(face));
ok('no raw id interpolation', !/[؀-ۿ][^'\n]*\$\{[a-zA-Z_.]*[Ii]d\}/.test(face));
ok('no raw state interpolation', !/[؀-ۿ][^'\n]*\$\{r\.state\}/.test(face));
ok('no corrupt-data jargon', !/بيانات حامل فاسدة|بلا رمي|مرجع مرتجع فاسد/.test(face));
ok('plain duplicate kept', /حجز مكرر — نفس الحجز موجود/.test(cap));
ok('plain unknown shipment kept', /الشحنة دي مش موجودة عندنا/.test(store));
ok('plain carrier kept', /أرقام الحامل مش مظبوطة/.test(store));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1202, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31202 ok ${pass}/${pass}`);
if (fail) process.exit(1);

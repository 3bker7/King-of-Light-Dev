// V3.1207 — no invalid/matching/zeroing jargon on player face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const files = [
  '../src/components/PalaceOfficesOverlay.tsx',
  '../src/components/MarketOverlay.tsx',
  '../src/game/assetShares.ts',
  '../src/game/production.ts',
  '../src/game/strings.ts',
  '../src/net/worldMarket.ts',
  '../src/net/worldVisas.ts',
];
const all = files.map(read).join('\n');
const face = all.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')
  .filter(l => /[؀-ۿ]/.test(l) && !/^\s*\/\//.test(l)).join('\n');

ok('no invalid jargon', !/غير صالح/.test(face));
ok('no matching jargon', !/مطابقة/.test(face));
ok('no zeroing jargon', !/يُصفَّر|يُقيَّد/.test(face));
ok('plain hiring kept', /التعيين يوميًا وشهريًا/.test(all));
ok('plain offers kept', /لا عروض شغالة مناسبة/.test(all));
ok('plain collect kept', /الرصيد بيروح الخزينة مرة واحدة/.test(all));
ok('plain amount kept', /مبلغ الإيداع مش مظبوط/.test(all));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1207, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31207 ok ${pass}/${pass}`);
if (fail) process.exit(1);

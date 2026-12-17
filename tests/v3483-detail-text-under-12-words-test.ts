// V3.483 — owner correction 2026-12-17: detail text in full,
// even after opening «تفاصيل», must not reach 12 words — a quick
// understandable summary, no long text hidden behind the fold.
// (Supersedes the V3.421 15-word face cap.) This slice covers
// every building summary (the detail text of the build menu and
// inspector) plus bridge descriptions: each under 12 words, with
// its real numbers kept. Remaining player-facing explanation
// families are named in the AUD ledger for following slices.
import { STRINGS } from '../src/game/strings';
import { BRIDGE_DEFS } from '../src/game/bridges';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp', GAME_VERSION);

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const themes = (STRINGS as any).themes as Record<string, { summary?: string }>;
let checked = 0;
for (const [id, t] of Object.entries(themes)) {
  if (!t.summary) continue;
  checked++;
  ok(words(t.summary) < 12, `summary ${id} under 12 words`, `${words(t.summary)}: ${t.summary}`);
}
ok(checked >= 50, 'all building summaries checked', String(checked));

// Numbers and real logic survive the shortening.
ok(themes.wheat_farm.summary!.includes('90'), 'numbers kept wheat');
ok(themes.mosque.summary!.includes('+30'), 'numbers kept mosque');
ok(themes.shop.summary!.includes('20'), 'numbers kept shop');
ok(themes.warehouse_bldg.summary!.includes('40'), 'numbers kept warehouse');
ok(themes.cemetery.summary!.includes('30'), 'numbers kept cemetery');
ok(themes.school.summary!.includes('6'), 'numbers kept school');

for (const d of Object.values(BRIDGE_DEFS)) {
  ok(words(d.descAr) < 12, `bridge ${d.nameAr} under 12 words`, d.descAr);
}

const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
ok(sim.citizens.length > 0, 'one-minute simulation ran');

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);

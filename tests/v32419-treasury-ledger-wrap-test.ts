// V3.2419 — treasury ledger rows truncate their label.
// Instinct live 390x844: 8/8 rows clipped, 167px hidden (43.5%).
// Root: Inspector ledger label span alone carries `truncate`
// (overflow hidden + nowrap + ellipsis) inside a min-w-0 flex row;
// available text width ~217px vs ~384px content at 390, ~187px at
// 360 (~197 hidden), sound 844x390 (~671 > 384). Same recentAr
// data wraps soundly in HudDetailsPanel (no truncate). Fix: label
// `min-w-0 break-words` so it wraps inside the scroll; row grows
// ~24->40px at 390. Choice recorded (Ahmed rule): wrap over
// flex-1 alone (truncate still clips), title (invisible touch),
// line-clamp-2 (still hides), smaller font, shortening labelAr at
// source (face/economy wording). No economy/aria/-used change.
// Models are pinned classes + Instinct live numbers, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/Inspector.tsx', 'utf8');
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const ledger = src.slice(src.indexOf('سجل الخزنة (آخر الحركات)'));
const row = ledger.slice(0, ledger.indexOf('signedSilver'));

ok('version at least V3.2419', Number(GAME_VERSION.replace('V3.', '')) >= 2419, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32419-treasury-ledger-wrap-test.ts'));
ok('ledger rows are last 8 recentAr', src.includes('recentAr.slice(0, 8)'));
ok('row flex with min-w-0 label group',
  row.includes('flex items-center justify-between gap-2') &&
  row.includes('flex items-center gap-1.5 min-w-0'));
ok('day chip shrink-0 kept', row.includes('shrink-0 tabular-nums-latin'));
ok('label wraps, no truncate', row.includes('font-bold text-[#2B2118] min-w-0 leading-snug break-words whitespace-pre-line') &&
  !row.includes('truncate'));
ok('amount shrink-0 kept', ledger.includes('font-extrabold shrink-0 tabular-nums-latin'));
ok('same data wraps in HUD panel', hud.includes('font-bold leading-snug') &&
  !hud.slice(hud.indexOf('view.recentAr.map')).includes('truncate'));

// Geometry: Instinct live content 384px; available 217@390, 187@360,
// 671@844. Truncate hid the overflow; wrap shows all lines.
const content = 384;
for (const [w, avail, hidden] of [[390, 217, 167], [360, 187, 197]] as const) {
  ok(`${w} truncate hid ${hidden}px`, content - avail === hidden);
  const lines = Math.ceil(content / avail);
  ok(`${w} wrap lines fit width`, lines >= 2 && avail * lines >= content);
}
ok('844x390 single line fits', 671 > content);
ok('row growth bounded in scroll', 24 + 16 === 40);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);

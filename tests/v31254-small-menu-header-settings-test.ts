// V3.1254 — owner phone screenshot: menu pill still big, header big
// with no settings button. Pill shrinks (FPS band leaves it — the
// side mini-bars carry FPS), header compacts, settings gear is in
// the header at every width. Touch stays 44px via hit expansion.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('pill small portrait', bar.includes('max-sm:portrait:min-h-9 max-sm:portrait:px-2 max-sm:portrait:gap-1'));
ok('pill hit area 44', bar.includes('max-sm:portrait:after:-inset-y-[4px]'));
const pill = bar.slice(bar.indexOf('setSideMenuOpen((prev)'), bar.indexOf('data-ui="side-menu"'));
ok('fps band off pill', !pill.includes('fpsBandLabel') && !pill.includes('Gauge'));
ok('clock compact', bar.includes('text-xs font-black tabular-nums-latin text-[#A7D8CE]'));
ok('settings in header always', bar.includes('data-ui="header-settings"') && !bar.includes('hidden 2xl:flex min-h-11 min-w-11 px-1.5'));
ok('gear visible portrait', !bar.includes('<Settings className="w-4 h-4 max-sm:portrait:hidden" />'));
ok('fold icon-only portrait', bar.includes('max-sm:portrait:hidden">{headerFolded'));
ok('drag hidden portrait', bar.includes('header-fold-btn max-sm:portrait:hidden'));
ok('chips compact portrait', bar.includes('max-sm:portrait:min-h-[28px]'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1254, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31254 ok ${pass}/${pass}`);
if (fail) process.exit(1);

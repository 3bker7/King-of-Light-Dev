// V3.1143 — header stock/settings/smoothness chips and province
// toggle/close were under 44px touch targets on wide screens.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const top = readFileSync(new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');
const perf = readFileSync(new URL('../src/components/perf.tsx', import.meta.url), 'utf8');
const prov = readFileSync(new URL('../src/components/ProvincePanel.tsx', import.meta.url), 'utf8');
const stock = top.match(/onClick=\{onOpenStock\}[\s\S]{0,300}?className="([^"]*)"/)?.[1] ?? '';
ok('stock button 44px', stock.includes('min-h-11') && stock.includes('min-w-11'), stock.slice(0, 80));
const settings = top.match(/onClick=\{onOpenSettings\}[\s\S]{0,300}?className="([^"]*)"/)?.[1] ?? '';
ok('settings button 44px', settings.includes('min-h-11') && settings.includes('min-w-11') && !settings.includes('h-8'), settings.slice(0, 80));
const chip = perf.match(/onClick=\{onMenuToggle\}[\s\S]{0,600}?className="([^"]*)"/)?.[1] ?? '';
ok('smoothness chip 44px', chip.includes('min-h-11') && !/(^|\s)h-8(\s|$)/.test(chip), chip.slice(0, 80));
const toggle = prov.match(/onClick=\{onToggle\}[\s\S]{0,200}?className="([^"]*)"/)?.[1] ?? '';
ok('province toggle 44px', toggle.includes('min-h-11'), toggle.slice(0, 80));
ok('province close 44px', prov.includes('w-11 h-11') && !prov.includes('w-10 h-10'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1143, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31143 ok ${pass}/${pass}`);
if (fail) process.exit(1);

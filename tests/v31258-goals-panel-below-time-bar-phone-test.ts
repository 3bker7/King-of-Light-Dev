// V3.1258 — Instinct live V3.1245 (390x844, twice): the time/menu
// bar (264x44 at 118,158, z-40) covered the goals panel header and
// clipped «مكتمل 3 / 4» to «3/». Geometry: chip row y108-152, panel
// opened right below it at ~158 — exactly the bar's band 158-202.
// Fix per team guidance: anchor the panel's top edge below the bar
// with a breathing gap on phone portrait; do NOT raise panel z
// (that would bury the clock/menu). Clock/menu stays visible and
// >=44px touchable; panel header fully readable.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');

// Time bar anchor unchanged: phone portrait top 158, z-40, 44px.
ok('time bar portrait top 158', bar.includes('max-sm:portrait:top-[158px]'));
ok('time bar z-40 kept', bar.includes('max-2xl:z-40'));
ok('advisor segment 44px kept', /data-ui="advisor-touch"[\s\S]{0,400}min-h-11 min-w-11/.test(bar));

// Panel card: on phone portrait it is fixed below the bar
// (158 + 44 + 8 gap = 210) instead of sliding under it.
const cardIdx = obj.indexOf('data-ui="goals-panel"');
ok('goals panel exists', cardIdx >= 0);
const card = cardIdx >= 0 ? obj.slice(cardIdx, cardIdx + 500) : '';
const topMatch = card.match(/max-sm:portrait:top-\[(\d+)px\]/);
ok('panel portrait top anchored', !!topMatch, card.slice(0, 220));
ok('panel top below time bar with gap', !!topMatch && Number(topMatch[1]) >= 210,
  topMatch ? topMatch[1] : 'none');
ok('panel portrait fixed', card.includes('max-sm:portrait:fixed'));
ok('panel portrait left inset', card.includes('max-sm:portrait:left-3'));
ok('panel portrait height fits below anchor',
  /max-sm:portrait:max-h-\[calc\(100dvh-(\d+)px\)\]/.test(card) &&
  Number(card.match(/max-sm:portrait:max-h-\[calc\(100dvh-(\d+)px\)\]/)![1]) >= 222);
// No z-index raise on the panel (clock must not be buried).
ok('panel z not raised', !/z-\d+/.test(card), card.slice(0, 220));
// Header content intact: completed count + 44px close.
ok('completed count in header', obj.includes('مكتمل {completedCount} / {currentObjectives.length}'));
ok('close button 44px', /aria-label=\{STRINGS\.modals\.close\}[\s\S]{0,200}w-11 h-11/.test(obj));
// Desktop/landscape flow unchanged: base classes still there.
ok('panel base flow kept', card.includes('mt-1.5') && card.includes('w-[340px]'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1258, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31258 ok ${pass}/${pass}`);
if (fail) process.exit(1);

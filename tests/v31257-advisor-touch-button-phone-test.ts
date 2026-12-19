// V3.1257 — Instinct live V3.1245 (390x844): the advisor button
// measured 0x0 on the main screen because it lived only inside the
// folded side menu (max-2xl:hidden while closed), badge 10 unreachable
// without opening the menu first. The advisor must be a real >=44px
// touch target on the main screen, merged into the existing menu pill
// (its duplicated fps segment is replaced; the header FpsChip and the
// in-menu quality block still carry smoothness), not a new block.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');

// The always-visible advisor segment exists outside the folded menu:
// it is rendered before the side-menu container and is not gated by
// sideMenuOpen.
const segIdx = bar.indexOf('data-ui="advisor-touch"');
const menuIdx = bar.indexOf('data-ui="side-menu"');
ok('advisor touch segment exists', segIdx >= 0);
ok('advisor segment outside folded menu', segIdx >= 0 && menuIdx > segIdx);
const seg = segIdx >= 0 ? bar.slice(segIdx, segIdx + 1400) : '';
ok('advisor segment 44px touch', /min-h-11/.test(seg) && /min-w-11/.test(seg));
ok('advisor segment opens advisor', /onOpenAdvisor\(\)/.test(seg));
ok('advisor segment closes menu first', /setSideMenuOpen\(false\)/.test(seg));
ok('advisor segment shows badge', /advisorBadge > 0/.test(seg) && /\{advisorBadge\}/.test(seg));
ok('advisor segment plain label', seg.includes('المستشار'));
ok('advisor segment hidden at 2xl (header button there)', /2xl:hidden/.test(bar.slice(Math.max(0, segIdx - 1600), segIdx + 200)));

// Merge, not clutter: the pill no longer duplicates the fps readout
// (header FpsChip remains), and the in-menu advisor row is 2xl-only
// so the phone never shows two advisor buttons at once.
ok('pill fps duplicate replaced', !bar.includes("fpsBandLabel(fps)}\n                </span>"));
ok('header fps chip remains', bar.includes('<FpsChip'));
ok('in-menu advisor row 2xl only', /hidden 2xl:flex[^"]*"[^>]*>\s*<Sparkles/.test(bar) || bar.includes('hidden 2xl:flex items-center gap-1 px-2.5'));

// Badge honesty: menu pill badge no longer double-counts the advisor
// count now shown on its own segment.
ok('pill badge excludes advisor', /const sideMenuBadge =\s*notificationsUnread \+ pendingEmbassyProposals/.test(bar));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1257, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31257 ok ${pass}/${pass}`);
if (fail) process.exit(1);

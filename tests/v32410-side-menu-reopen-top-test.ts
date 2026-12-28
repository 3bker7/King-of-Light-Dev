// V3.2410 — side menu reopens mid-content (Instinct live V3.2406:
// «لوحة القائمة تفتح على نص المحتوى (y −230)», no viewport noted).
// Team audit re-proved in source: #side-menu in TopBar is always
// mounted (v32184 contract), hidden below 2xl by max-2xl:hidden
// only, and nothing in the file resets its scroll — so a scroll
// down to a late row («صندوق الماس») survives close (display:none)
// and the next open shows mid-content. First open is always top.
// Geometry (pinned classes, content ~624px: 9 rows x44 + quality
// block ~160 + gaps 54 + padding/border 14; +50 world-map row):
// 390x844 cap min(62dvh, 844-158-126)=523, max scroll ~101;
// 360x740 cap min(62dvh, 740-158-126)=456, max scroll ~168;
// 844x390 cap 390-186=204, max scroll ~420 — only landscape can
// reach a 230px offset, matching Instinct's landscape round.
// Fix: ref on #side-menu + useLayoutEffect resetting scrollTop=0
// on open (before paint, no flash, covers every close path:
// pill, Escape, advisor, diamond box, settings). Scrolling while
// open and resize untouched; 2xl header row untouched (pill
// hidden, state never opens there).
// Choice recorded (Ahmed rule): reset on open over remount by key
// (loses clock/speed sub-state, breaks v32184 always-mounted) or
// reset on close only (narrower coverage). No economy/aria-label/
// -used/face change. Models are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2410', Number(GAME_VERSION.replace('V3.', '')) >= 2410, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32410-side-menu-reopen-top-test.ts'));
ok('useLayoutEffect imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(top));
ok('side menu ref declared',
  top.includes('const sideMenuRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on open, before paint',
  top.includes('useLayoutEffect(() => {') &&
  top.includes('if (sideMenuOpen && sideMenuRef.current)') &&
  top.includes('sideMenuRef.current.scrollTop = 0;') &&
  top.includes('}, [sideMenuOpen]);'));
ok('ref bound to #side-menu container',
  /<div id="side-menu" ref=\{sideMenuRef\}/.test(top));
ok('always-mounted contract kept (v32184)',
  top.includes("${sideMenuOpen ? '' : 'max-2xl:hidden'}") &&
  top.includes('max-2xl:overflow-y-auto'));
ok('caps pinned all orientations',
  top.includes('max-2xl:max-h-[calc(100dvh-186px)]') &&
  top.includes('max-sm:portrait:max-h-[min(calc(62dvh+49px),calc(100dvh-var(--scene-top,158px)-114px))]'));
ok('pill toggle + aria kept',
  top.includes('aria-controls="side-menu"') &&
  top.includes('setSideMenuOpen((prev) => !prev)'));
ok('no remount key on side menu',
  !/id="side-menu"[^>]*key=/.test(top));

// Geometry model: content scrolls in every orientation, and only
// landscape reaches the live 230px offset.
const content = 624;
const cap390 = Math.min(0.62 * 844, 844 - 158 - 126);
const cap360 = Math.min(0.62 * 740, 740 - 158 - 126);
const cap844 = 390 - 186;
ok('390x844 scrolls, max < 230', content > cap390 && content - cap390 < 230,
  String(content - cap390));
ok('360x740 scrolls, max < 230', content > cap360 && content - cap360 < 230,
  String(content - cap360));
ok('844x390 max scroll reaches live 230', content - cap844 >= 230,
  String(content - cap844));
ok('reset target top in all models', [cap390, cap360, cap844].every((c) => c > 0));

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

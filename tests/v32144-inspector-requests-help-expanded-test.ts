// V3.2147 — Requests help «؟»:
// the Inspector land-request
// help button toggled
// businessReqHelpOpen and
// revealed its card with no
// disclosure state — a
// screen reader heard
// «ما هذه الطلبات؟» and
// never knew whether the
// help was open.
// Choice recorded: expanded
// + id + controls, mirror
// of shares/mizan help
// V3.2141-V3.2143, name and
// press path untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32144-inspector-requests-help-expanded-test.ts'"));
const ins = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const at = ins.indexOf('aria-label="ما هذه الطلبات؟"');
const door = at >= 0
  ? ins.slice(Math.max(0, at - 80), at + 460) : '';
ok('help button found once in inspector',
  at >= 0 &&
  ins.indexOf('aria-label="ما هذه الطلبات؟"', at + 1) === -1 &&
  door.includes('aria-expanded={businessReqHelpOpen}'),
  door);
ok('controls names the help container',
  door.includes('aria-controls="business-requests-help"'),
  door);
ok('container carries the id once',
  ins.split('id="business-requests-help"').length === 2);
ok('state is single source, setter only on button',
  ins.split('setBusinessReqHelpOpen').length === 3 &&
  ins.includes(
    'const [businessReqHelpOpen, setBusinessReqHelpOpen]') &&
  ins.includes('{businessReqHelpOpen &&'));
const chains = readFileSync('src/game/chains.ts', 'utf8');
ok('help card really exists when open',
  chains.includes("id: 'business_requests'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('inspector mounted once, id cannot duplicate',
  app.split('<Inspector').length === 2);
ok('no aria-pressed on help button',
  !door.includes('aria-pressed'), door);
ok('touch target preserved',
  door.includes('w-11 h-11'), door);
const tut: any = await import('../src/game/tutorial');
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('help name is no glow target',
  !tutSrc.includes('ما هذه الطلبات'));
ok('no generic press finishes a used flag',
  tut.tutorialUsePressCounts('palace-used', 'ما هذه الطلبات؟') === false &&
  tut.tutorialUsePressCounts('bourse-used', 'ما هذه الطلبات؟') === false);
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 334, y: 12, w: 44, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 170 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap card help ring',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);

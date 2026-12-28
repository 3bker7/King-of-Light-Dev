// V3.2178 — live entry dialogs lacked aria-modal.
// On head V3.2177 (caf13c9c49cd6b3947754e5f387e4eef87da342b;
// started on V3.2176 514169c2, parallel worker pushed
// V3.2177 settings dialog mid-slice, renumbered, no overwrite)
// the two live entry screens are real modals: BootFirstScreen
// (painted first from main.tsx) and EntryExperience (the App
// entry gate) are fixed full-screen z-[100] dialogs with an
// Arabic aria-label and no outside-press close — yet neither
// carried aria-modal, unlike every sibling backdrop dialog
// (bourse V3.2172, stock V3.2173, shared world V3.2175,
// panel-error V3.2176). A screen reader announced the entry
// dialog but the kingdom behind it stayed reachable in the
// accessibility tree before the player ever entered.
// EntryScreen is dead (imported, never rendered) and stays
// untouched: not player-visible.
// Choice recorded (take-the-most-suitable, احمد absent):
// one attribute on each live entry dialog, aria-modal="true",
// sibling pattern verbatim — no behaviour, layout, visible
// text, economy, Firebase or public change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2178', Number(GAME_VERSION.replace('V3.', '')) >= 2178, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32178-entry-dialogs-aria-modal-test.ts'"));
for (const f of ['BootFirstScreen', 'EntryExperience']) {
  const src = readFileSync(`src/components/${f}.tsx`, 'utf8');
  const at = src.indexOf('role="dialog"');
  ok(`${f} dialog found`, at >= 0);
  const tag = src.slice(src.lastIndexOf('<div', at), at + 220);
  ok(`${f} dialog role stands`, tag.includes('role="dialog"'), tag);
  ok(`${f} dialog aria-modal true`,
    tag.includes('aria-modal="true"'), tag);
  ok(`${f} dialog named in plain Arabic`,
    tag.includes('aria-label="شاشة دخول نور الشعب"'), tag);
  ok(`${f} full-screen top layer stands`,
    src.includes('fixed inset-0 z-[100]'));
}
// Both entry screens are actually mounted live.
ok('BootFirstScreen mounted from main',
  readFileSync('src/main.tsx', 'utf8')
    .includes('<BootFirstScreen'));
ok('EntryExperience mounted from App',
  readFileSync('src/App.tsx', 'utf8')
    .includes('<EntryExperience'));
// Sibling pattern the fix mirrors, still standing.
for (const f of ['MarketOverlay', 'BankOverlay', 'StockOverlay',
  'SharedWorldOverlay', 'PanelErrorBoundary']) {
  const s = readFileSync(`src/components/${f}.tsx`, 'utf8');
  ok(`${f} sibling dialog semantics stand`,
    s.includes('aria-modal="true"'));
}
// Geometry 390x844 from proven classes: px-5 shell (40px of
// padding), card/shell w-full max-w-md (448px cap).
const cardW = Math.min(390 - 40, 448);
ok('390x844 entry width 350 inside screen, no overflow',
  cardW === 350 && cardW < 390);
const boot = readFileSync(
  'src/components/BootFirstScreen.tsx', 'utf8');
ok('boot px-5 + max-w-md card stands',
  boot.includes('overflow-hidden px-5 py-6') &&
  boot.includes('mt-7 w-full max-w-md'));
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
ok('entry max-w-md px-5 shell stands',
  entry.includes('w-full max-w-md flex-col items-center ' +
    'overflow-y-auto px-5 py-6'));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);

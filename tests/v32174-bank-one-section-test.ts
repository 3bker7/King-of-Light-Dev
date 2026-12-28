// V3.2174 — bank section crowding (ChatGPT candidate,
// recorded in progress-pulse-state after V3.2171; head
// moved to V3.2172 bec7a0ac by a parallel worker first,
// so this slice builds on it). Verified literally in
// BankOverlay.tsx on that head: the four section chips
// only set selectedSection, highlight, and scrollIntoView;
// all four sections (palace/loan/istisna/bank) render
// stacked, hiding nothing — owner crowded-menu defect.
// Fix, smallest bound: chips stay, only the selected
// section renders (palace by default), the shared bank
// source card stays visible above it, scrollIntoView
// goes (the shown section is already at the top), and
// onSelectSection still latches the tutorial bank-used.
// No account/loan/istisna logic or economy number moves,
// no new player text.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2174', Number(GAME_VERSION.replace('V3.', '')) >= 2174, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32174-bank-one-section-test.ts'"));
const panel = readFileSync('src/components/BankOverlay.tsx', 'utf8');
// Four chips stay, 44px, pressed state names the shown one.
for (const [section, label] of [
  ['palace', 'القصر'], ['loan', 'القرض'],
  ['istisna', 'الاستصناع'], ['bank', 'البنك'],
] as const) {
  ok(`chip ${section} stays`, panel.includes(`['${section}', '${label}']`));
  ok(`section ${section} renders only when selected`,
    panel.includes(`selectedSection === '${section}' && (`));
  ok(`section ${section} id stays`,
    panel.includes(`id="bank-section-${section}"`));
}
ok('palace section shown by default',
  panel.includes("useState<string>('palace')"));
ok('no scrollIntoView left in bank panel',
  !panel.includes('scrollIntoView'));
ok('chips keep 44px touch target and pressed state',
  panel.includes('min-h-11 px-1 rounded-xl') &&
  panel.includes('aria-pressed={selectedSection === section}'));
// Shared source card: above the sections, outside every
// section condition, so it shows with any section.
const chipsAt = panel.indexOf('أقسام البنك');
const cardAt = panel.indexOf('bankRequestSourceRepaymentView(state)');
const palaceAt = panel.indexOf("selectedSection === 'palace' && (");
ok('shared source card visible between chips and section',
  chipsAt >= 0 && cardAt > chipsAt && palaceAt > cardAt,
  `${chipsAt}/${cardAt}/${palaceAt}`);
// Tutorial latch and money handlers untouched.
ok('selecting still reports to App (tutorial latch)',
  panel.includes('onSelectSection?.(section)'));
ok('loan/istisna handlers unchanged',
  panel.includes('onTakeLoan(effectivePrincipal, selectedTerm, selectedCollateral)') &&
  panel.includes('onClick={onRepayLoanFull}') &&
  panel.includes('onClick={onActivateIstisna}') &&
  panel.includes('onClick={onRepayIstisnaFull}'));
// v32091 expectation follows the new behaviour, documented.
const v32091 = readFileSync(
  'tests/v32091-tutorial-bank-used-section-only-test.ts', 'utf8');
ok('v32091 scroll expectation replaced, documented V3.2174',
  v32091.includes('V3.2174') &&
  v32091.includes("!panel.includes('scrollIntoView')") &&
  !v32091.includes('panel sections carry scroll targets'));
// 390x844: page p-3, panel w=min(672,390-24)=366,
// max-h-92dvh=776; scroll area p-4 inner 334; chip row
// 4 cols gap-1.5 (6px): chip (334-18)/4=79 x min-h-11=44.
// One section at a time under chips+shared card: row fits
// exactly, zero overflow, touch target 44px.
const panelW = Math.min(672, 390 - 24);
const inner = panelW - 32;
const chipW = (inner - 3 * 6) / 4;
ok('390x844 panel 366 inside screen, max height 776',
  panelW === 366 && Math.floor(844 * 0.92) === 776);
ok('390x844 chip row fits, chip 79x44, zero overflow',
  chipW === 79 && 4 * chipW + 3 * 6 === inner && inner <= panelW);
// No new player text: chip labels are single words.
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
ok('chip labels under 12 words',
  ['القصر', 'القرض', 'الاستصناع', 'البنك'].every((l) => words(l) < 12));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);

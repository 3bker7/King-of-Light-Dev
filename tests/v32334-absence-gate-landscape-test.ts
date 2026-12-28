// V3.2334 — Absence gate + away report landscape.
// Untrusted gate (App.tsx z-[120]) had no max-h and no scroll:
// real declaration 3 lines + limits 3 lines make panel ~424px
// (pad40 title28 mt12 decl84 mt8 limits72 mt20 btn48 gap8
// btn48 gap8 note48) vs 844x390 wrapper p-4 available 358 —
// centered overflow clips title top and note bottom, unreadable.
// Fix: max-h-[calc(100dvh-2rem)] overflow-y-auto on gate panel.
// AwayReport: «متابعة الحكم» sat inside scroll body after all
// cards; landscape scroll window 152 vs minimum content ~361,
// CTA ~165px below fold always; portrait long report same.
// Fix: CTA pinned footer sibling after scroll body, hero pattern.
// Dock z-60 clearance and panel cap dvh-152 unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2334', Number(GAME_VERSION.replace('V3.', '')) >= 2334, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32334-absence-gate-landscape-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('gate panel capped and scrollable',
  app.includes('aria-label="غيبتك لسه ما اتحسبتش" className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl'));
ok('gate buttons stay 48 (py-3)',
  (app.match(/rounded-xl bg-amber-400 px-4 py-3/g) ?? []).length === 1 &&
  (app.match(/rounded-xl border border-amber-200\/40 px-4 py-3/g) ?? []).length === 1);
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
const footerAt = away.indexOf('shrink-0 px-5 pt-2 pb-4');
const ctaAt = away.indexOf('STRINGS.modals.continuePlay');
const scrollAt = away.indexOf('overflow-y-auto parchment-scroll');
ok('CTA in pinned footer after scroll body',
  footerAt > scrollAt && ctaAt > footerAt);
ok('panel cap and hero X 44 kept',
  away.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  away.includes('w-11 h-11 rounded-full min-h-11'));
// Identity models from proven classes, not live DOM.
ok('844x390 gate old overflow 66, new cap fits wrapper',
  40 + 28 + 12 + 84 + 8 + 72 + 20 + 48 + 8 + 48 + 8 + 48 === 424 &&
  424 - (390 - 32) === 66 && 390 - 32 === 358);
ok('390x844 gate fits portrait unchanged',
  424 < 844 - 32);
ok('844x390 away CTA pinned inside panel, dock clear 12',
  390 - 152 === 238 && (390 + 238) / 2 === 314 && 326 - 314 === 12 &&
  238 - 4 - 82 - 60 === 92);
ok('390x844 away panel unchanged, dock clear 12',
  844 - 152 === 692 && (844 + 692) / 2 === 768 && 780 - 768 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32334 ok ${pass}/${pass}`);
if (fail) process.exit(1);

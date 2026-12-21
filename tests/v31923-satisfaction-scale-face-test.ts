// V3.1923 — satisfaction scale bare on two live faces: the HUD
// details header printed «الرضا الآن 72.» with no scale while its
// own reason rows and hudDetails name «من 100», and the TopBar
// satisfaction chip aria/title named no scale either. Name
// «من 100» on both. Display only; no satisfaction number or
// frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1923, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31923-satisfaction-scale-face-test.ts'"));

const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('hud satisfaction names scale',
  hud.includes('الرضا الآن <span className="tabular-nums-latin">{state.satisfaction} من 100</span>.'));
ok('hud no bare satisfaction',
  !hud.includes('الرضا الآن <span className="tabular-nums-latin">{state.satisfaction}</span>.'));
ok('hud line under 12 words', words('الرضا الآن 72 من 100.') < 12);

const top = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('topbar aria names scale',
  top.includes('aria-label={`رضا الناس ${state.satisfaction} من 100 — اضغط للسبب وطريقه`}'));
ok('topbar title names scale',
  top.includes('title={`رضا الناس ${state.satisfaction} من 100`}'));
ok('topbar no bare aria',
  !top.includes('aria-label="رضا الناس — اضغط للسبب وطريقه"'));
ok('topbar aria under 12 words',
  words('رضا الناس 72 من 100 — اضغط للسبب وطريقه') < 12);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0
  && Number.isFinite(s.satisfaction),
  `${s.gold}/${s.population}/${s.satisfaction}`);

console.log(fail === 0 ? `v31923 OK ${pass}/${pass}` : `v31923 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);

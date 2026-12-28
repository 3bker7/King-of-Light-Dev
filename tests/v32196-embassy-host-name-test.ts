// V3.2196 — host-kingdom select programmatic name.
// Team research on V3.2195: the «المملكة المضيفة» <select>
// in the propose-embassy form (EmbassyOverlay.tsx) had no
// aria-label and no id, and its visible <label> had no
// htmlFor, so a screen reader heard an unnamed dropdown
// falling back to the chosen kingdom name. The label is
// static text with no dynamic bounds. Fix mirroring the
// offered-resource select V3.2193: one aria-label naming
// the visible label in its form context. No other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2196', Number(GAME_VERSION.replace('V3.', '')) >= 2196, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32196-embassy-host-name-test.ts'"));
const embassy = readFileSync(
  'src/components/EmbassyOverlay.tsx', 'utf8');
const at = embassy.indexOf('المملكة المضيفة');
ok('host label found', at >= 0);
const selectAt = embassy.indexOf('value={effectiveTargetHostUid}');
const select = embassy.slice(
  embassy.lastIndexOf('<select', selectAt), selectAt + 500);
ok('host select named for its form purpose',
  select.includes('aria-label="المملكة المضيفة"'), select);
ok('select value and handler stand',
  select.includes('value={effectiveTargetHostUid}') &&
  select.includes('setTargetHostUid(e.target.value)'));
ok('select options stand',
  select.includes('otherKingdoms.map') &&
  select.includes('value={k.uid}'));
ok('select touch target 44px stands',
  select.includes('min-h-11'));
ok('form heading stands',
  embassy.includes('اقتراح سفارة جديدة'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('embassy overlay mounted once',
  (app.match(/<EmbassyOverlay\n/g) || []).length === 1);
// Tutorial: glow scans aria-label only; this name matches
// no glow target, and changing the select latches nothing
// (embassy-used finishes only on selecting a real card).
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no glow target in host name',
  !tutorial.includes('المملكة المضيفة') &&
  !'المملكة المضيفة'.includes('اضغط سفارة') &&
  !'المملكة المضيفة'.includes('السفارات الثنائية'));
ok('host select latches no -used flag',
  !select.includes('-used'));
// Geometry 390x844 from proven classes: embassy panel
// w-full capped 580, max-h 85dvh.
ok('390x844 panel width inside screen',
  embassy.includes('max-w-[580px]') && 390 < 580);
ok('390x844 panel height inside screen',
  embassy.includes('max-h-[85dvh]') &&
  Math.floor(844 * 0.85) < 844);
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

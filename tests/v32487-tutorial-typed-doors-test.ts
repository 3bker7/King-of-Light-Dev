// V3.2487 — tutorial typed doors: advisor, satisfaction,
// goals and level beats publish data-tutorial-target so
// «وديني هناك»/ring press the exact door, never an
// Arabic-label substring match against a duplicate.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  TUTORIAL_STEPS, tutorialBeats, tutorialTargetKey,
} from '../src/game/tutorial';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const run = read('scripts/run-tests.mjs');
const top = read('src/components/TopBar.tsx');
const obj = read('src/components/Objectives.tsx');
const adv = read('src/components/AdvisorOverlay.tsx');
const overlay = read('src/components/TutorialOverlay.tsx');

ok('version at least V3.2491', Number(GAME_VERSION.replace('V3.', '')) >= 2491, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32487-tutorial-typed-doors-test.ts'));

// Beat keys are exactly the published door keys.
const beatKey = (id: string, flags: string[] = []) => {
  const step = TUTORIAL_STEPS.find((s) => s.id === id)!;
  const beats = tutorialBeats(step, [], flags, 1, false);
  const cur = beats.find((b) => !b.done) ?? beats[0];
  return tutorialTargetKey(cur.target);
};
ok('advisor door key', beatKey('advisor-goals') === 'panel:advisor-goals');
ok('advisor use key',
  beatKey('advisor-goals', ['advisor-opened']) === 'panel:advisor-goals:use');
ok('satisfaction door key', beatKey('satisfaction') === 'panel:satisfaction');
ok('goals door key', beatKey('goals-claim') === 'panel:goals-claim');
ok('level badge key', beatKey('level-growth') === 'panel:level-badge');
ok('level details key',
  beatKey('level-growth', ['level-opened']) === 'panel:level-details');

// Publishers: both advisor doors (pill + wide), satisfaction
// chip, level badge, goals chip, level details summary,
// advisor first-step button.
const count = (src: string, key: string) =>
  src.split(`data-tutorial-target="${key}"`).length - 1;
ok('advisor door published twice (pill+wide)',
  count(top, 'panel:advisor-goals') === 2,
  `${count(top, 'panel:advisor-goals')}`);
ok('satisfaction door published', count(top, 'panel:satisfaction') === 1);
ok('level badge published', count(top, 'panel:level-badge') === 1);
ok('goals door published', count(obj, 'panel:goals-claim') === 1);
ok('level details published', count(obj, 'panel:level-details') === 1);
ok('advisor use published', count(adv, 'panel:advisor-goals:use') === 1);

// Typed-first law stays: no text fallback where typed exists.
ok('typed queried before aria scan',
  overlay.includes('const typedEls = [...document.querySelectorAll(') &&
  !overlay.includes("querySelectorAll('[aria-label]')"));
ok('no text fallback when typed exists',
  overlay.includes('// V3.2496 typed-only: absent typed element ='));
// Folded route serves typed AND text doors; first usable
// route wins (show-bar before pill), retry bounded.
ok('route queryAll find usable, show-bar first',
  overlay.indexOf('[aria-label="إظهار الشريط"],[data-ui="menu-pill"]') > 0 &&
  overlay.includes('.find((n) => usable(n) &&'));
ok('guide attempt retries route chain',
  overlay.includes('attempt(4)') &&
  overlay.includes('attempt(tries - 1)'));
ok('one finder typed-or-text',
  overlay.includes('const findTarget') &&
  overlay.includes('return direct;'));

// 390x844 / 844x390 models: guide button + ring are real
// pressables; card text stays under 12 words.
ok('guide pressable exists', overlay.includes('وديني هناك') &&
  overlay.includes('data-tutorial-guide-ring'));
for (const id of ['advisor-goals', 'satisfaction', 'goals-claim',
  'level-growth']) {
  const step = TUTORIAL_STEPS.find((s) => s.id === id)!;
  ok(`${id} text under 12 words`,
    step.textAr.split(/\s+/).length < 12, step.textAr);
}

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);

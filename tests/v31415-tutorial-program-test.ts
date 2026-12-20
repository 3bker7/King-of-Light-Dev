// V3.1415 — interactive tutorial program (Ahmed order): advisor
// character + speech box + pulsing highlight on the explained
// place, فهمت/التالي + تخطي + إعادة, phased (not all at once),
// light gold reward per learned step by press only, never twice.
import { readFileSync, existsSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1415, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31415-tutorial-program-test.ts'"));

ok('tutorial data exists', existsSync('src/game/tutorial.ts'));
ok('tutorial overlay exists', existsSync('src/components/TutorialOverlay.tsx'));

const tut = existsSync('src/game/tutorial.ts')
  ? await import('../src/game/tutorial') : null;
const steps = tut?.TUTORIAL_STEPS ?? [];
ok('steps cover whole game', steps.length >= 12, String(steps.length));
const chapters = new Set(steps.map((s: any) => s.chapter));
ok('phased chapters', chapters.size >= 3, [...chapters].join(','));
ok('start chapter short', steps.filter((s: any) => s.chapter === 1).length <= 6);
const topics = steps.map((s: any) => s.id).join(' ');
for (const t of ['build', 'water', 'food', 'house', 'work', 'advisor',
  'goals', 'bourse', 'market', 'visit', 'settings', 'chain'])
  ok(`topic ${t}`, topics.includes(t), topics);
ok('every line under 12 words', steps.every((s: any) =>
  s.textAr.trim().split(/\s+/).length < 12 &&
  s.titleAr.trim().split(/\s+/).length < 12));
// V3.1417: welcome carries no reward; learned steps stay light.
ok('light reward each learned step', steps.every((s: any) =>
  s.id === 'welcome-treasury' ? s.rewardGold === 0
    : s.rewardGold > 0 && s.rewardGold <= 5));
ok('every step has highlight target', steps.every((s: any) => !!s.targetAr));

// Reward by press only, once per step, grant from the game.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const first = steps[0];
const claimed = gameReducer(s, { type: 'CLAIM_TUTORIAL_REWARD', stepId: first?.id } as any);
ok('press grants light gold', claimed.gold === s.gold + (first?.rewardGold ?? -1),
  `${s.gold} -> ${claimed.gold}`);
const again = gameReducer(claimed, { type: 'CLAIM_TUTORIAL_REWARD', stepId: first?.id } as any);
ok('restart never re-grants', again.gold === claimed.gold);
const forged = gameReducer(s, { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'forged-step' } as any);
ok('forged step grants nothing', forged.gold === s.gold);

// Overlay face: buttons + pulsing highlight + covered advisor.
const overlay = existsSync('src/components/TutorialOverlay.tsx')
  ? readFileSync('src/components/TutorialOverlay.tsx', 'utf8') : '';
for (const label of ['فهمت', 'التالي', 'تخطي', 'إعادة'])
  ok(`button ${label}`, overlay.includes(label));
ok('pulsing highlight', /animate-pulse|tutorial-pulse/.test(overlay));
ok('advisor character', overlay.includes('المستشار'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app mounts tutorial', app.includes('TutorialOverlay'));
ok('restart reachable in settings or advisor',
  /tutorial/i.test(app) && app.includes('البرنامج التعليمي'));

// 60-tick simulation stays sound with a claimed tutorial step.
let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

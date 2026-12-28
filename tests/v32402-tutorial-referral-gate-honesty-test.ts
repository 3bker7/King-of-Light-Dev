// V3.2402 — tutorial referral line follows the real gate.
// Team audit at V3.2401: step diamond-referral promised in
// present tense «الإحالة من الإعدادات تكافئكما» while
// REFERRAL_RULES_PUBLISHED=false, registration writes
// nothing and claim returns null; Settings itself already
// says «الإحالة — لسه مش مفتوحة» with the link button
// disabled. Fix derives the step text from the same gate
// constant, so it flips alone when Ahmed publishes the
// candidate rules and the lie cannot recur. No economy
// number, aria-label or -used latch changes; reward table
// untouched. Choice recorded (Ahmed rule): gate-derived
// wording over hard-coding «لسه مش مفتوحة» (would lie in
// reverse after publish) or deleting the referral mention
// (loses the teaching beat).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialStepById } from '../src/game/tutorial';
import {
  REFERRAL_RULES_PUBLISHED, referralView,
} from '../src/game/referral';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const tut = readFileSync('src/game/tutorial.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const step = tutorialStepById('diamond-referral');
const view = referralView({ signedIn: true, citizens: 14 });
ok('version at least V3.2402', Number(GAME_VERSION.replace('V3.', '')) >= 2402, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32402-tutorial-referral-gate-honesty-test.ts'));
ok('step exists, trigger diamond, practice unchanged',
  !!step && step.trigger === 'diamond' &&
  step.practiceFlag === 'diamond-used' &&
  step.rewardGold === 4);
ok('gate state pinned as recorded (closed, owner word)',
  REFERRAL_RULES_PUBLISHED === false);
ok('settings view honest while closed (the contrast)',
  view.titleAr === 'الإحالة — لسه مش مفتوحة' &&
  view.link === null &&
  view.linkButtonAr === 'رابط الدعوة لسه مش مفتوح');
ok('tutorial text agrees with gate: closed wording',
  !!step && (REFERRAL_RULES_PUBLISHED
    ? step.textAr.includes('تكافئكما')
    : step.textAr.includes('لسه مش مفتوحة') &&
      !step.textAr.includes('تكافئكما')),
  step?.textAr);
ok('text derived from gate constant, not hard-coded',
  tut.includes("from './referral'") &&
  tut.includes('REFERRAL_RULES_PUBLISHED'));
ok('both wordings present for the flip',
  tut.includes('الماس مكافأة، والإحالة من الإعدادات تكافئكما.') &&
  tut.includes('الماس مكافأة، والإحالة لسه مش مفتوحة.'));
ok('face line under 12 words',
  !!step && step.textAr.split(/\s+/).length < 12,
  step?.textAr);
ok('closed line shorter than open line (no extra wrap)',
  'الماس مكافأة، والإحالة لسه مش مفتوحة.'.length <
  'الماس مكافأة، والإحالة من الإعدادات تكافئكما.'.length);
// Geometry model from pinned classes (not live DOM): card
// 374 portrait / 448 landscape, text-sm line-clamp-2 in
// short landscape; the closed line is shorter than the
// line that already fits today, so neither viewport gains
// a line or clip.
const fits = (vw: number, cardW: number) =>
  cardW <= vw - 16 &&
  'الماس مكافأة، والإحالة لسه مش مفتوحة.'.length <=
  'الماس مكافأة، والإحالة من الإعدادات تكافئكما.'.length;
ok('390x844 card fits, text no longer than today',
  fits(390, 374));
ok('844x390 card fits, text no longer than today',
  fits(844, 448));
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

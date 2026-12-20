// V3.1660 — opinion of the king is a -100..+100 scale
// (clampOpinion bounds it; opinionBandAr bands it), but every
// player face printed the bare number: citizen card «راضٍ (+42)»,
// deceased record «رأيه الأخير … (42)», defection reason
// «رأي الأسرة في الملك متدنٍّ (-45)», and the decision-evidence
// change «تغيّر رأيه في الملك +5» with no points. Name the scale
// «على مقياس -100 لـ100» / «نقطة». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { assessHousehold, type DefectionContext } from '../src/game/defection';
import { latestDecisionEvidence } from '../src/game/decisionEvidence';
import { formatCitizenCardPersonality } from '../src/game/personality';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1660, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31660-opinion-scale-test.ts'"));

// Citizen card opinion names the bipolar scale (positive/negative/zero).
for (const [value, signed] of [[42, '+42'], [-45, '-45'], [0, '0']] as const) {
  const view = formatCitizenCardPersonality({
    traits: null, memories: [], opinionOfKing: value,
  } as never);
  ok(`card opinion ${value} names scale`,
    view.opinionSignedText === `${signed} على مقياس -100 لـ100`,
    view.opinionSignedText);
  ok(`card opinion ${value} under 12 words`,
    words(`رأيه في الملك ${view.opinionBandAr} (${view.opinionSignedText})`) < 12,
    view.opinionSignedText);
}

// Defection reason names the scale for a furious household.
const citizen = {
  id: 1, name: 'مواطن', householdId: 10, birthMonth: -360,
  homeCubeId: 130, inCamp: false,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  spouseId: null, wealth: 500, opinionOfKing: -45,
  needHistory7: [80, 80, 80], cvFiled: false, cvFiledMonth: null,
  deniedLandMonth: null, illness: null, memories: [],
  traits: { ambition: 'balanced' } as Citizen['traits'],
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
} as Citizen;
const assessed = assessHousehold(10, [citizen], {
  totalMonths: 10, satisfaction: 55, reputation: 55,
  taxPolicy: { mode: 'none', percent: 0 }, arrears: 0,
} as DefectionContext);
ok('defection opinion reason produced',
  assessed.reasonsAr.some((r) => r.includes('رأي الأسرة في الملك')),
  assessed.reasonsAr.join('|'));
ok('defection opinion names scale',
  assessed.reasonsAr.some((r) =>
    r.includes('رأي الأسرة في الملك متدنٍّ (-45 على مقياس -100 لـ100)')),
  assessed.reasonsAr.join('|'));
ok('defection reasons under 12 words',
  assessed.reasonsAr.every((r) => words(r) < 12),
  assessed.reasonsAr.join('|'));

// Decision-evidence opinion change names points.
const evidence = latestDecisionEvidence(
  [{ citizenId: 1, month: 3, action: 'mood_opinion', factors: [], outcome: 5 }] as never,
  1,
);
ok('evidence opinion change names points',
  evidence?.outcomeAr === 'تغيّر رأيه في الملك +5 نقاط',
  evidence?.outcomeAr ?? '');
ok('evidence line under 12 words',
  words(evidence?.outcomeAr ?? '') < 12, evidence?.outcomeAr ?? '');

// Deceased-record opinion names the scale (source pin: JSX row).
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('deceased opinion names scale',
  palace.includes('({rec.lifeSummary.opinionOfKing} على مقياس -100 لـ100)'));

let t = createFreshGameState(21);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

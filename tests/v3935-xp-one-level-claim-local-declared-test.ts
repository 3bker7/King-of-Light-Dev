// V3.935 — XP grant raises at most one level, surplus banked for
// the next grant; face must declare it. Claim anti-repeat is a
// local claimed-list in the save, with no server-atomic proof;
// the claim face promised no-repeat absolutely without declaring
// the local limit.
import { createFreshGameState } from '../src/game/gameState';
import {
  createPersonalGoalState, grantGoalXp, levelXpUnlockView, xpForLevel,
} from '../src/game/personalGoals';
import {
  claimOpenGoalReward, claimPressFundingSpendView, createOpenGoalsState,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const pg0 = createPersonalGoalState();
const big = grantGoalXp(pg0, 100000, 1);
check('one grant raises exactly one level', big.levelsGained === 1 && big.pg.level === 2,
  `level=${big.pg.level} gained=${big.levelsGained}`);
check('surplus banked, not lost', big.pg.xp === 100000 - xpForLevel(1), `xp=${big.pg.xp}`);
const next = grantGoalXp(big.pg, 1, 1);
check('next grant opens banked surplus one more level',
  next.levelsGained === 1 && next.pg.level === 3, `level=${next.pg.level}`);

const state = createFreshGameState(1_700_000_000_000);
const levelLines = levelXpUnlockView(state).linesAr.join('\n');
check('face declares one level per big grant',
  levelLines.includes('خبرة كبيرة تطلع مستوى واحدًا'));
check('face declares surplus kept',
  levelLines.includes('والباقي يتحفظ، مش بيضيع'));
check('face declares unlocks stop at level 2',
  levelLines.includes('مفيش مبنى فوق المستوى 2') &&
  levelLines.includes('الأهداف الرئيسية للمستويين 1 و2'));

const now = 1_700_000_000_000;
const g0 = { ...createOpenGoalsState(), ready: ['invest-500'] };
const first = claimOpenGoalReward(g0, 'invest-500', now);
check('first press pays', first.status === 'paid' && first.reward.coins === 2);
const second = claimOpenGoalReward(first.goals, 'invest-500', now);
check('second press pays nothing (local claimed list)',
  second.status === 'already' && second.reward.coins === 0);

const claimLines = claimPressFundingSpendView(
  first.goals, 10, 0, 1000, false, 0, now).linesAr.join('\n');
check('face declares no-repeat', claimLines.includes('المسجل مستلم في حفظك ما يتصرفش تاني'));
check('face declares claim record is local',
  claimLines.includes('سجل الاستلام في حفظك على جهازك'), claimLines.slice(0, 300));
check('face declares no server proof against tampering',
  claimLines.includes('مش تأكيد رسمي ضد التلاعب'));
check('no face line promises server protection',
  !/حماية خادمية|خادم بيمنع|مضمون من الخادم/.test(claimLines));

const all = [...levelXpUnlockView(state).linesAr,
  ...claimPressFundingSpendView(first.goals, 10, 0, 1000, false, 0, now).linesAr];
check('all face lines under 12 words',
  all.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  all.filter((l) => l.split(/\s+/).filter(Boolean).length >= 12).join(' | '));

check('version bumped', Number(GAME_VERSION.replace('V3.','')) >= 935, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3935 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);

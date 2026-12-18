// V3.963 — stars + level/XP claims re-verified by execution.
// Stars are a displayed rating only and reputation is separate;
// a huge XP grant raises exactly one level, surplus is retained,
// and building/main-objective unlocks stop at level 2. Face
// defects pinned here: the level-2 completion modal must not say
// level 3 itself is still closed (XP level 3 and story chapter 3
// are reachable), period expiry must name the unclaimed ready
// goal rather than earned XP, and modal line breaks must render.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { kingdomStars, starsTrustInfluenceView } from '../src/game/hudDetails';
import {
  createPersonalGoalState, grantGoalXp, levelXpUnlockView,
} from '../src/game/personalGoals';
import { pruneExpiredReady } from '../src/game/openGoals';
import { THEMES } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Stars: displayed rating only, reputation separate.
const sv = starsTrustInfluenceView(fresh);
check('face declares stars rating only',
  sv.linesAr.some((l) => l.includes('النجوم نفسها تقييم معروض بس')),
  sv.linesAr.join(' | '));
check('face declares no building/prize/price/attraction from stars',
  ['بتفتحش مبنى', 'ولا بتدي جائزة', 'ولا بتغير سعر',
    'بتجذب ناس لوحدها']
    .every((p) => sv.linesAr.join(' ').includes(p)));
check('face declares reputation separate from stars',
  sv.linesAr.some((l) => l.includes('السمعة منفصلة عنها')));
check('stars view segments under 12 words',
  sv.linesAr.every((s) => words(s) < 12),
  sv.linesAr.filter((s) => words(s) >= 12).join(' | '));
check('stars aspect detail segments under 12 words',
  kingdomStars(fresh).aspects.every((a) =>
    a.detailAr.split('\n').every((s) => words(s) < 12)),
  kingdomStars(fresh).aspects.map((a) => a.detailAr).join(' | '));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
check('topbar stars chip promises no world effect',
  !top.includes('تأثيرها في العالم'));
check('topbar stars chip declares rating only',
  top.includes('تقييم معروض بس'));

// XP execution: huge grant = one level, surplus retained.
const g1 = grantGoalXp(createPersonalGoalState(), 100000);
check('huge XP grant raises exactly one level',
  g1.levelsGained === 1 && g1.pg.level === 2,
  `gained=${g1.levelsGained} level=${g1.pg.level}`);
check('surplus XP retained above next requirement',
  g1.pg.xp > 200, `xp=${g1.pg.xp}`);
const g2 = grantGoalXp(g1.pg, 1);
check('next grant opens level 3 from surplus',
  g2.levelsGained === 1 && g2.pg.level === 3,
  `gained=${g2.levelsGained} level=${g2.pg.level}`);
check('no building unlocks above level 2',
  Object.values(THEMES).every((t: any) => t.unlockLevel <= 2));
const lv = levelXpUnlockView(fresh);
check('face declares one level per big grant',
  lv.linesAr.some((l) => l.includes('خبرة كبيرة تطلع مستوى واحدًا')));
check('face declares surplus kept',
  lv.linesAr.some((l) => l.includes('والباقي يتحفظ، مش بيضيع')));
check('face declares no building above level 2',
  lv.linesAr.some((l) => l.includes('مفيش مبنى فوق المستوى 2')));
check('level view segments under 12 words',
  lv.linesAr.every((s) => words(s) < 12),
  lv.linesAr.filter((s) => words(s) >= 12).join(' | '));

// Period expiry removes the unclaimed ready id, not earned XP.
const pruned = pruneExpiredReady(
  ['login:2000-01-01', 'invest-500'], Date.UTC(2026, 11, 18, 12));
check('expired period ready id is pruned, non-period kept',
  !pruned.includes('login:2000-01-01') && pruned.includes('invest-500'),
  pruned.join(','));
check('face names unclaimed ready expiry, not earned XP loss',
  lv.linesAr.some((l) =>
    l.includes('جاهز الدوري غير المستلم ينتهي بفترته'))
    && !lv.linesAr.some((l) => l.includes('خبرة الدوري تضيع')),
  lv.linesAr.join(' | '));

// Level-2 completion modal: main objectives stop at 2, but XP
// level 3 / story chapter 3 are not closed.
check('modal subtitle stops main objectives, not level 3 itself',
  STRINGS.modals.level3Subtitle.includes('لا أهداف رئيسية فوق المستوى 2')
    && !STRINGS.modals.level3Subtitle.includes('المستوى 3 قادم'),
  STRINGS.modals.level3Subtitle);
check('modal body does not say level 3 is closed',
  !STRINGS.modals.level3Body.includes('لسه قادم')
    && !STRINGS.modals.level3Body.includes('مش مفتوح بعد'),
  STRINGS.modals.level3Body);
check('modal body declares chapter 3 at level 3',
  STRINGS.modals.level3Body.includes('الفصل الثالث عند المستوى 3'),
  STRINGS.modals.level3Body);
check('modal body segments under 12 words',
  [STRINGS.modals.level2Body, STRINGS.modals.level3Body]
    .every((b) => b.split('\n').every((s) => words(s) < 12)),
  `${STRINGS.modals.level2Body} | ${STRINGS.modals.level3Body}`);
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
check('level modal bodies preserve explicit breaks',
  (modals.match(/whitespace-pre-line/g) ?? []).length >= 2
    && modals.includes('level2Body')
    && modals.includes('level3Body'));

check('version at least V3.963',
  Number(GAME_VERSION.replace('V3.','')) >= 963, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

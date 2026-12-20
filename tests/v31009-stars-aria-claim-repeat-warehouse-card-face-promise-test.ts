// V3.1009 — stars/level + claim/warehouse claims re-verified
// by execution: stars are a displayed rating only (no building,
// prize, price or attraction; reputation separate), no building
// unlocks above level 2, a huge XP grant raises exactly one
// level with the surplus retained; the claim record is local
// with no official anti-tamper proof, and central storage is
// 3000 per good that built warehouses do not raise. Face
// defects: the top-bar stars aria still promised trust and
// influence for the stars themselves, monthly/daily claim lines
// promised absolute once-only/no-repeat with no local-record
// scope beside them, and the building card capacity rows showed
// warehouse capacity with no central-cap limit beside it.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { starsTrustInfluenceView } from '../src/game/hudDetails';
import { THEMES, getStorageCapacityPerGood, STORAGE_BASE_PER_GOOD }
  from '../src/game/constants';
import {
  createPersonalGoalState, grantGoalXp, levelXpUnlockView,
} from '../src/game/personalGoals';
import {
  claimPressFundingSpendView, createOpenGoalsState,
  loginDayHourView, monthlyRewardsView,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const now = Date.UTC(2026, 11, 18, 12);
const fresh: any = createFreshGameState(now, 11, createSeededRng(11));

// Stars execution pin: rating only, reputation separate.
const sv = starsTrustInfluenceView(fresh);
const svJoined = sv.linesAr.join('\n');
check('stars face declares rating only, no privilege',
  svJoined.includes('النجوم نفسها تقييم معروض بس')
  && svJoined.includes('بتفتحش مبنى ولا بتدي جائزة')
  && svJoined.includes('السمعة منفصلة عنها'),
  svJoined);
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('stars panel declares no privilege, reputation separate',
  panel.includes('النجوم — تقييم، والسمعة لوحدها')
  && panel.includes('النجوم تقييم من جوانب الحياة، بلا امتياز.'));

// Top-bar aria must not promise trust/influence for stars.
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
check('topbar stars aria promises no trust/influence',
  !top.includes('اضغط لحسابها وثقة ونفوذ')
  && top.includes('اضغط لحسابها، والسمعة لوحدها'));

// Level execution pins: unlocks stop at 2, surplus retained.
check('no building unlocks above level 2',
  Object.values(THEMES).every((t: any) => t.unlockLevel <= 2));
const g1 = grantGoalXp(createPersonalGoalState(), 100000);
check('huge XP grant raises exactly one level, surplus kept',
  g1.levelsGained === 1 && g1.pg.level === 2 && g1.pg.xp > 200,
  `gained=${g1.levelsGained} level=${g1.pg.level} xp=${g1.pg.xp}`);
const g2 = grantGoalXp(g1.pg, 1);
check('next grant opens another level from surplus',
  g2.levelsGained === 1 && g2.pg.level === 3);
const lv = levelXpUnlockView(fresh);
check('level face declares no building above 2, surplus kept',
  lv.linesAr.includes('مفيش مبنى فوق المستوى 2.')
  && lv.linesAr.includes('والباقي يتحفظ، مش بيضيع.'),
  lv.linesAr.join(' | '));

// Claim execution pin: local record, no official proof.
const cv = claimPressFundingSpendView(
  createOpenGoalsState(), 10, 10000, 100, false, 0, now);
check('claim face declares local record, no official proof',
  cv.linesAr.some((l) => l.includes('سجل الاستلام في حفظك على جهازك'))
  && cv.linesAr.some((l) => l.includes('مش تأكيد رسمي ضد التلاعب')),
  cv.linesAr.join(' | '));

// Monthly/daily once-only lines scoped to the local record.
const mv = monthlyRewardsView(undefined, 0, now);
check('monthly once-only scoped to recorded claim',
  !mv.linesAr.includes('كل واحد مرة واحدة بس.')
  && mv.linesAr.some((l) => l.includes('المسجل مستلم في حفظك')),
  mv.linesAr.join(' | '));
const dv = loginDayHourView(undefined, 0, now);
check('daily once-only scoped to recorded claim',
  !dv.linesAr.includes('كل هدف مرة واحدة بيومه.')
  && dv.linesAr.some((l) => l.includes('المسجل مستلم في حفظك')),
  dv.linesAr.join(' | '));
const og = readFileSync('src/game/openGoals.ts', 'utf8');
check('no absolute no-repeat claim line remains',
  !og.includes("'مش هتتكرر في نفس الشهر.'")
  && !og.includes("'مش هتتكرر في نفس اليوم.'")
  && og.includes('المسجلة في حفظك مش هتتكرر بالشهر')
  && og.includes('المسجلة في حفظك مش هتتكرر باليوم'));
check('monthly/daily segments under 12 words',
  [...mv.linesAr, ...dv.linesAr].every((s) => words(s) < 12),
  [...mv.linesAr, ...dv.linesAr]
    .filter((s) => words(s) >= 12).join(' | '));

// Warehouse execution pin: central cap 3000, built adds nothing.
check('central cap is 3000 per good', STORAGE_BASE_PER_GOOD === 3000);
check('built warehouses do not raise central cap',
  getStorageCapacityPerGood([
    { themeId: 'warehouse_bldg' }, { themeId: 'warehouse_bldg' },
    { themeId: 'warehouse_bldg' },
  ] as any) === 3000
  && getStorageCapacityPerGood([] as any) === 3000);

// Building card capacity rows declare the central limit beside
// the warehouse capacity number.
const card = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
const capIdx = card.indexOf('سعة التخزين:');
check('building card capacity declares central cap limit',
  capIdx >= 0
  && card.slice(capIdx, capIdx + 600)
    .includes('ما بيرفعش سعة المركزي 3000 وحدة لكل خامة'),
  card.slice(Math.max(0, capIdx), capIdx + 600));

const versionNum = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1009', versionNum >= 1009, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31009 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);

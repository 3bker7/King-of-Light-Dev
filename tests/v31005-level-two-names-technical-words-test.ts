// V3.1005 — Instinct: level 3 vs 2 on the face + technical
// words in details. The face showed ONE general level number
// (max of kingdom level and XP level) beside main objectives
// capped at 2, so «المستوى 3 — أهداف المستوى 2» read as a
// contradiction. Fix agreed with ChatGPT: no general level
// number on the face; kingdom level and XP level each named.
// Technical words (خادم/محاكاة/الفعّال) replaced with plain
// wording. Entry-return candidate disproven by execution:
// nothing un-enters in-page and the update guard never
// reloads mid-play. No economy numbers, no Firebase.
import { readFileSync } from 'node:fs';
import { levelXpUnlockView, playerLevelFromState } from '../src/game/personalGoals';
import { createUpdateGuard } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS'  : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
// Instinct's state: kingdom level 2, XP level 3.
const state = {
  ...fresh, level: 2,
  personalGoal: { ...(fresh.personalGoal as object), level: 3, xp: 10 },
} as typeof fresh;
check('effective level is the higher track (3)',
  playerLevelFromState(state) === 3);
const view = levelXpUnlockView(state);
check('view names kingdom level 2', view.kingdomLevel === 2);
check('view names xp level 3', view.xpLevel === 3);
check('face lines name kingdom level',
  view.linesAr.some((l) => l.includes('مستوى المملكة 2')),
  view.linesAr.slice(0, 3).join(' | '));
check('face lines name xp level',
  view.linesAr.some((l) => l.includes('مستوى الخبرة 3')));
check('no general level number line',
  !view.linesAr.some((l) => l.includes('مستواك دلوقتي')));
check('no one-number claim',
  !view.linesAr.some((l) => l.includes('برقم واحد')));
check('level lines under 12 words',
  view.linesAr.every((l) => words(l) < 12));

// Header chip: both levels named, no bare general number.
const topBar = src('src/components/TopBar.tsx');
check('header names kingdom and xp levels',
  topBar.includes('مملكة <span') && topBar.includes('{kingdomLevel}</span>') && topBar.includes('خبرة <span') && topBar.includes('{xpLevel}</span>'));
check('header has no bare general level',
  !topBar.includes('مستوى <span className="tabular-nums-latin">{playerLevel}</span>'));

// Objectives header + personal goal: named tracks only.
const objectives = src('src/components/Objectives.tsx');
check('objectives header names both tracks',
  objectives.includes('مملكة ${kingdomLevel} · خبرة ${xpLevel} — أهداف المستوى ${mainObjectiveLevel}'));
check('objectives header has no general-vs-objectives clash',
  !objectives.includes('المستوى ${playerLevel} — أهداف المستوى'));
check('personal goal names xp level',
  objectives.includes('مستوى الخبرة {xpLevel} — هدفك الشخصي'));

// Technical words off the player face (details included).
const faceFiles = [
  'src/game/openGoals.ts', 'src/game/hudDetails.ts',
  'src/game/kingdomShape.ts', 'src/game/bourseView.ts',
];
for (const f of faceFiles) {
  const text = src(f);
  check(`${f}: no خادم on face`, !/خادم/.test(text));
  check(`${f}: no محاكاة on face`, !/محاكاة/.test(text));
  check(`${f}: no الفعّال on face`, !/الفعّال/.test(text));
}

// Entry-return candidate: disproven. Nothing un-enters the
// page, and the update guard defers reload while playing.
const app = src('src/App.tsx');
check('nothing un-enters in-page', !app.includes('setEntered(false)'));
let reloads = 0;
const guard = createUpdateGuard({
  runningStamp: 'index-old111.js',
  fetchLiveStamp: async () => 'index-new222.js',
  reload: () => { reloads++; },
  flushBeforeReload: () => true,
  isBusy: () => false,
  now: () => T0,
});
const midPlay = await guard.check();
check('update guard defers reload mid-play',
  midPlay === 'deferred' && reloads === 0, `${midPlay}/${reloads}`);
guard.onHidden();
const shortHide = await guard.onVisible();
check('short hide returns untouched', shortHide === null && reloads === 0);

const versionNum = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1005', versionNum >= 1005, GAME_VERSION);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);

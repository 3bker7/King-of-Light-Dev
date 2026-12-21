// V3.931 — monthly trade/alliance proof + daily login/hour limits.
// Execution: trade-250 counts a seller only with a unique receipt id
// (no receipt / replayed receipt rejected); alliance readies only
// with a receipt too, and the face declares no confirmed collective
// alliance record and no counting from bilateral embassies (V3.1268:
// pinned by execution in the current plain wording — the old pin
// used the removed technical word «موثوق»). Daily hour: accruePlayTick credits
// real elapsed time while the game runs (capped per tick) with no
// interaction or server-attendance proof — face defect fixed: the
// login/hour view now declares local recording, no server
// attendance proof, and minutes counting game running, not proven
// interaction.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, recordOpenGoalEvent,
  monthlyRewardsView, loginDayHourView,
  openGoalLines, openGoalCards,
} from '../src/game/openGoals';
import {
  createKingsCoinState, accruePlayTick,
} from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';
import { searchEverything } from '../src/game/globalSearch';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((s) => wordCount(s) < 12));

const now = Date.UTC(2026, 11, 18, 12, 0, 0);

// Execution 1: trade seller without receipt does not count.
let g = createOpenGoalsState();
g = recordOpenGoalEvent(g, { tradePlayerId: 'uid:seller1' }, now).goals;
ok(g.tradePlayersMonth.length === 0,
  'trade seller without receipt not counted', g.tradePlayersMonth);
// With a unique receipt it counts once; replay does not recount.
g = recordOpenGoalEvent(g,
  { tradePlayerId: 'uid:seller1', receiptId: 'r1' }, now).goals;
ok(g.tradePlayersMonth.length === 1,
  'trade seller with receipt counted', g.tradePlayersMonth);
g = recordOpenGoalEvent(g,
  { tradePlayerId: 'uid:seller2', receiptId: 'r1' }, now).goals;
ok(g.tradePlayersMonth.length === 1,
  'replayed receipt rejected', g.tradePlayersMonth);
// Alliance without receipt never readies; with receipt it does.
let a = createOpenGoalsState();
a = recordOpenGoalEvent(a, { allianceMembers: 5 }, now).goals;
ok(!a.ready.includes('alliance'),
  'alliance without receipt not ready', a.ready);
a = recordOpenGoalEvent(a,
  { allianceMembers: 5, receiptId: 'ally1' }, now).goals;
ok(a.ready.includes('alliance'),
  'alliance with receipt ready', a.ready);

// Face 1: monthly view declares actual purchase receipt; alliance
// face declares no confirmed collective record and no counting from
// bilateral embassies (execution, current plain wording).
const monthly = monthlyRewardsView(g, 10, now).linesAr;
ok(monthly.includes('لازم إيصال شراء فعلي.'),
  'monthly face declares actual purchase receipt');
ok(monthly.includes('حسابات بائعين مختلفة بسوق اللاعبين.'),
  'monthly face declares distinct seller accounts');
const goalLines = openGoalLines(createOpenGoalsState(), 10);
ok(goalLines.includes('لا يُحسب من السفارات الثنائية بعد.'),
  'alliance face declares not counted from bilateral embassies');
ok(goalLines.includes('مفيش سجل تحالف جماعي مؤكد.'),
  'alliance face declares no confirmed collective record');
const allianceCard = openGoalCards(createOpenGoalsState(), 10, now)
  .find((c) => c.id === 'alliance');
ok(allianceCard?.statusAr === 'لا يُحسب: مفيش سجل تحالف جماعي مؤكد بعد.',
  'alliance card status declares no confirmed collective record',
  allianceCard?.statusAr);
ok(segmentsUnder12(monthly), 'monthly lines under 12 words');

// Execution 2: hour accrual credits elapsed running time, capped,
// with no interaction input at all.
const coin0 = createKingsCoinState();
const coin1 = accruePlayTick(coin0, now);
const coin2 = accruePlayTick(coin1, now + 60000);
ok(coin2.play.playedMs > 0 && coin2.play.playedMs <= 2000,
  'hour minutes credit elapsed running time, capped per tick',
  coin2.play.playedMs);

// Face 2 (defect fixed): login/hour view declares local recording,
// no server attendance proof, minutes = game running not proven
// interaction.
const login = loginDayHourView(g, 30 * 60000, now).linesAr;
ok(login.includes('التسجيل على جهازك بس.'),
  'login face declares local recording');
ok(login.includes('مش تأكيد رسمي لحضورك.'),
  'login face declares no server attendance proof');
ok(login.includes('الدقائق واللعبة شغالة بس.'),
  'hour face declares minutes while game runs');
ok(login.includes('مش تأكيد إنك بتتفاعل بنفسك.'),
  'hour face declares no proven interaction');
ok(!login.some((l) => l.includes('لعب حقيقي')),
  'no proven-play promise on login/hour face');
ok(segmentsUnder12(login), 'login/hour lines under 12 words');

// Instinct V3.928: entry card looked pressable but had no press;
// «تفاصيل الاستلام» missing from search; goal counters unlabeled
// (tabs/chip count claimed, header counts completed).
const entrySrc = readFileSync('src/components/EntryExperience.tsx', 'utf8');
ok(entrySrc.includes('entry-loading-story-start') &&
  /onClick=\{enterKingdom\}[\s\S]{0,400}entry-loading-story-start/.test(entrySrc),
  'entry ready card press enters kingdom');
const found = searchEverything('تفاصيل الاستلام');
ok(found.some((r) => r.kind === 'menu' && r.labelAr === 'استلم كل الجاهز في كل الأهداف'),
  'V3.1260: search finds claim-all by its face name', found);
const appSrc = readFileSync('src/App.tsx', 'utf8');
ok(appSrc.includes("menuId === 'goals-claim-details'"),
  'claim details search result opens goals');
const objSrc = readFileSync('src/components/Objectives.tsx', 'utf8');
// V3.2170: counter literals moved to counted-noun helpers
// («مستلم 3 أهداف من 20 هدفًا»); labels/scopes unchanged —
// «مستلم» = claimed only, header «مكتمل» = completed level
// objectives. Pin the current literal phrasings.
ok(objSrc.includes('مستلم {goalsCountAr(dailyDone)} من {goalsObjectCountAr(dailyCards.length)}'),
  'goals chip counter labeled claimed');
ok(objSrc.includes('مكتمل {goalsCountAr(completedCount)} من {goalsObjectCountAr(currentObjectives.length)}'),
  'main objectives counter labeled completed');
ok(objSrc.includes('مستلم {goalsCountAr(tabDone)} من {goalsObjectCountAr(tabCards.length)}'),
  'tab counter labeled claimed');

ok(Number(GAME_VERSION.replace('V3.','')) >= 931, 'version at least V3.931', GAME_VERSION);
console.log(failures === 0 ? 'PASS' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);

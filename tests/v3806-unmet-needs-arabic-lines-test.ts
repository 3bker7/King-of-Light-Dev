// V3.806 — unmet household needs in the advisor are Arabic, short lines.
// computeAdvisorBriefing joined lastMonthStats.humanNeedUnmet by its raw
// English resource keys into one line («9 أسرة بلا احتياجها الشهر الماضي:
// coal: 4، tea: 2، honey: 3.»), against احمد law (2026-12-17): no
// English/technical wording on the player's face, details in full under
// 12 words. Each unmet need now stands on its own line with its Arabic
// name; counts and total kept. No needs/spending logic change.
import { createFreshGameState } from '../src/game/gameState';
import { advisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const s = createFreshGameState();
s.lastMonthStats = {
  ...s.lastMonthStats,
  humanNeedUnmet: { coal: 4, tea: 2, honey: 3, mystery_good: 1 },
};
const briefing = advisorBriefing(s);
const line = briefing.lines.find((l) => l.textAr.includes('بلا احتياجها'));
check('unmet-needs line exists', !!line, JSON.stringify(briefing.lines.map((l) => l.textAr)));
const text = line?.textAr ?? '';
check('no raw English resource key on the face', !/[A-Za-z]/.test(text), text);
check('total households kept', text.includes('10'), text);
const visual = text.split('\n');
check('coal named in Arabic with its count',
  visual.some((l) => l.includes('الفحم') && l.includes('4')), text);
check('tea named in Arabic with its count',
  visual.some((l) => l.includes('الشاي') && l.includes('2')), text);
check('honey named in Arabic with its count',
  visual.some((l) => l.includes('العسل') && l.includes('3')), text);
check('unknown good never shown raw',
  visual.some((l) => l.includes('احتياج') && l.includes('1')) &&
  !text.includes('mystery'), text);
check('each visual line under 12 words',
  visual.every((l) => words(l) < 12), visual.map((l) => `${words(l)}:${l}`).join(' | '));
check('version bumped', GAME_VERSION === 'V3.806', GAME_VERSION);

console.log(`\nv3806: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

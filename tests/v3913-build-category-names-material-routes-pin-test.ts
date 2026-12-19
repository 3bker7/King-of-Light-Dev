// V3.913 — two claims verified by execution and pinned, no code
// change (both already honest on the face):
// (1) The five build-category face names are identical in the
//     build dock (STRINGS.categories), in dynamic search labels,
//     and no advisor/alert/remedy source names a category by a
//     different literal.
// (2) Material routes declare their limits before any press: the
//     alliance request is recorded awaiting the ally with no
//     guaranteed delivery, and the instant bourse buy names no
//     proven seller/counterparty stock.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { searchEverything } from '../src/game/globalSearch';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { createSeededRng } from '../src/game/rng';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(Number(GAME_VERSION.split('.')[1]) >= 913, `version at least V3.913 (${GAME_VERSION})`);

// (1) Face names, literally.
const faceNames = Object.values(STRINGS.categories);
ok(faceNames.length === 5, 'five build categories');
for (const name of faceNames) {
  const hits = searchEverything(name);
  ok(hits.some((h) => 'labelAr' in h && h.labelAr === name),
    `search label identical to face: ${name}`);
}
// No differing category literal in advisor/alert/remedy/search code.
const wrongVariants = [
  'الرفاه والمجتمع', 'الرعاية والمجتمع', 'التجارة والاستثمار',
  'الصناعة والبناء', 'الموارد والمناجم', 'الزراعة والغذاء',
];
for (const file of [
  'src/game/globalSearch.ts', 'src/game/buildingAlerts.ts',
  'src/game/remedies.ts', 'src/components/AdvisorOverlay.tsx',
  'src/components/BuildDock.tsx',
]) {
  const src = readFileSync(file, 'utf8');
  for (const wrong of wrongVariants) {
    ok(!src.includes(wrong), `${file} has no «${wrong}»`);
  }
}

// (2) Material-route limits declared in the view the card renders
// before any press (level 2, missing material, one ally).
const base = createFreshGameState(Date.UTC(2026, 11, 18, 12), 11,
  createSeededRng(11));
const view = materialRequirementsView({
  themeId: 'clinic', level: 2,
  warehouse: { ...base.warehouse, wood: 0, stone: 0 },
  gold: 1000, prices: base.prices, cubes: base.cubes,
  materialRequests: [], alliedCount: 1,
});
ok(view.missingTypes > 0, 'clinic materials missing in fixture');
const text = view.linesAr.join(' ');
ok(text.includes('طلب الحليف مسجل، مستني الحليف'),
  'alliance request declared recorded awaiting ally');
ok(text.includes('مفيش إرسال أو تسليم مضمون'),
  'alliance delivery declared not guaranteed');
ok(text.includes('مفيش بائع أو مخزون مقابل معروف.'),
  'instant buy declared with no known seller');
ok(text.includes('الفضة بتروح لقصر الشعب.'),
  'instant buy silver destination declared');
ok(text.includes('السعر لحظي وبيتحرك باستمرار.'),
  'instant buy live moving price declared');
ok(!text.includes('مثبت'), 'no technical proven word on the face');
ok(text.includes('البورصة تسلّم بمخزنك فورًا'),
  'instant buy delivery itself declared');
// Button sublabels declare it on the press surface too.
const card = readFileSync(
  'src/components/MaterialRequirementsCard.tsx', 'utf8');
ok(card.includes('طلب مسجل — التنفيذ على الحليف'),
  'alliance button sublabel declares execution on ally');
ok(card.includes('مستني تنفيذ الحليف، مش تسليم مضمون'),
  'open alliance request declares no guaranteed delivery');

console.log(`v3913: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);

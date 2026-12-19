// V3.934 — absence shield count re-counted the same prevented
// departures every day: a 36-citizen level-1 famine absence reported
// «الدرع منع مغادرة 177» — more people than exist. The count must be
// distinct people prevented (actual minus no-shield counterfactual),
// never a daily sum. Also pins: famine absence cannot wipe a level-1
// kingdom (shield allowance + level-1 floor hold, no 36→0), the face
// declares the shield does not prevent deaths/disease/hunger, and
// stars declare no privilege (rating only) with the deal counter
// including simulation chain/shop receipts.
import { createFreshGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { starsTrustInfluenceView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const state: GameState = createFreshGameState(T0);
const tpl = state.citizens[0];
const citizens = [...state.citizens];
let id = Math.max(...citizens.map((c) => c.id)) + 1;
while (citizens.length < 36) {
  citizens.push({
    ...tpl, id, name: `مواطن${id}`, householdId: 1000 + id,
    spouseId: null, parentIds: null, foodPantry: 0, illness: null,
  } as never);
  id++;
}
state.citizens = citizens.map((c) => ({ ...c, foodPantry: 0 }));
state.population = 36;
state.level = 1;
for (const k of Object.keys(state.warehouse)) {
  (state.warehouse as Record<string, number>)[k] = 0;
}
const saved = serializeGameState(state, T0);
saved.lastSavedAt = T0;
saved.trustedSavedAt = T0;
// 90 real hours = 90 kingdom days, the absence cap.
const r = simulateOfflineProgress(saved, T0 + 90 * HOUR, {
  trustedSample: {
    serverNowMs: T0 + 90 * HOUR, deviceNowMs: T0 + 90 * HOUR,
    performanceNowMs: 0, source: 'test',
  },
  deviceNowMs: T0 + 90 * HOUR, legacySimulation: false,
});
const pop = r.restored.population;
const shielded = r.awayReport?.absence?.shieldedDefections ?? -1;
check('famine absence does not wipe level-1 kingdom (no 36→0)',
  pop >= 5, `pop=${pop}`);
check('shield allowance holds: loss at most 10% of 36',
  pop >= 33, `pop=${pop}`);
check('shield prevented somebody', shielded >= 1, `shielded=${shielded}`);
check('shield count is distinct people, never above the 36 who exist',
  shielded <= 36, `shielded=${shielded}`);
check('shield count never above people still present',
  shielded <= pop, `shielded=${shielded} pop=${pop}`);

const view = absenceTimeShieldSettlementView(r.awayReport);
const lines = view.linesAr.join('\n');
check('face declares shield limit (deaths/disease/hunger not prevented)',
  lines.includes('ما بيمنعش الوفيات ولا المرض ولا الجوع'));
check('face shield count matches the distinct count',
  lines.includes(`الدرع منع مغادرة ${shielded}`), lines.slice(0, 200));

const stars = starsTrustInfluenceView(state).linesAr.join('\n');
check('stars declare rating only, no privilege',
  stars.includes('النجوم نفسها تقييم معروض بس') &&
  stars.includes('ما\nبتفتحش مبنى ولا بتدي جائزة'));
check('stars deal counter declares chain/shop receipts included',
  stars.includes('عدّاد إيصالات البورصة') &&
  stars.includes('وصفقات سلاسل الإنتاج والمحلات بتتسجل فيه كمان') &&
  stars.includes('مش صفقات شرائك وبيعك اليدوية بس') &&
  !stars.includes('المحاكاة'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 934, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3934 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);

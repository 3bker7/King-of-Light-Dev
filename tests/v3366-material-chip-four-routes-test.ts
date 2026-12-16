// V3.368 — Instinct on V3.364: the material chip «الطوب 0/1 —
// اختر طريقة الحصول» pressed and opened nothing (level-1 chips
// were spans), and market/alliance routes were explanation text
// with no button while the panel said «اختر طريقة الحصول».
// Ahmed's law: pressing a material shows four real routes —
// every route a button that goes to its place or declares its
// lock before the press.
import { readFileSync } from 'node:fs';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.368 (${GAME_VERSION})`);

const card = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
const level1 = card.slice(
  card.indexOf('if (level < 2 && !isDeveloper)'),
  card.indexOf('const missingItems:'));
ok(level1.includes('<button')
  && level1.includes('اختر طريقة الحصول')
  && level1.includes('setPicked(isPicked ? null : res)'),
  'level-1 material chip is a button that opens the choice');
for (const route of ['بناء المنتج', 'شراء من البورصة',
  'نشر طلب شراء في السوق', 'طلب من التحالف']) {
  ok(level1.includes(route), `level-1 route button present: ${route}`);
}
ok((level1.match(/مقفول — يفتح من المستوى 2/g) ?? []).length === 2
  && level1.includes('طلب التحالف يفتح من المستوى 2')
  && level1.includes('لا حليف بعد — افتح السفارات')
  && level1.includes('onBuildProducer?.(picked)')
  && level1.includes('onOpenAlliance?.()'),
  'locked routes declare level-2 lock before press; open routes route');
// Level 2: all four buttons + disabled reasons named.
const level2 = card.slice(card.indexOf('const missingItems:'));
for (const route of ['بناء', 'شراء من البورصة',
  'نشر طلب شراء في السوق', 'طلب من التحالف']) {
  ok(level2.includes(route), `level-2 route button present: ${route}`);
}
ok(level2.includes('خزينتك ما تكفيش')
  && level2.includes('مساحة التخزين ما تكفيش')
  && level2.includes("onPublishMaterialRequest?.('market', picked, missingQty)")
  && level2.includes("onPublishMaterialRequest?.('alliance', picked, missingQty)"),
  'level-2 disabled reasons named; market/alliance publish wired');

// The view behind the chip: brick entry with a real producer.
const T = Date.UTC(2026, 11, 16, 12);
const s: any = createFreshGameState(T, 11, createSeededRng(11));
const view = materialRequirementsView({
  themeId: 'house', level: 1, warehouse: s.warehouse,
  gold: s.gold, prices: s.prices, cubes: s.cubes,
  materialRequests: [], alliedCount: 0,
});
ok(view.entries.length > 0
  && view.entries.every((e) => e.needed > 0),
  'material entries real behind the chip');

// One minute of real ticks stays consistent.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold}`);
ok(sim.population === sim.citizens.length, '60 ticks population === citizens');

console.log(`v3366-material-chip-four-routes ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);

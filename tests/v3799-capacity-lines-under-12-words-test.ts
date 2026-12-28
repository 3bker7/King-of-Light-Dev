// V3.799 — shop/warehouse capacity obeys under-12-words law.
// Both panels rendered capacity + used + inbound-reserved + remaining
// as ONE visual line (22 words), violating احمد law (2026-12-17):
// details in full must not reach 12 words. Every real value stays;
// only the visual line breaks change.
import { readFileSync } from 'node:fs';
import { shopHouseView } from '../src/game/houses';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const cube = ({
  id: 5, owner: 'player', themeId: 'shop', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: 7,
} as unknown) as Cube;
const view = shopHouseView({
  cube,
  stock: { bread: 10 },
  reserved: { bread: 5 },
  ownerNameAr: 'سارة',
});
check('capacity values come from the real shop view',
  view.capacityKg === 20 && view.capacityLitres === 40 &&
  view.usedKg > 0 && view.usedLitres > 0 &&
  view.reservedKg > 0 && view.reservedLitres > 0 &&
  view.remainingAr.includes('المتبقي'),
  JSON.stringify(view));

const first =
  `السعة ${view.capacityKg} كيلو/${view.capacityLitres} لتر، المستخدم ${view.usedKg} كيلو/${view.usedLitres} لتر`;
const second =
  `والجاي في الطريق حاجز ${view.reservedKg} كيلو/${view.reservedLitres} لتر`;
const third = view.remainingAr;
check('capacity/used line under 12 words', words(first) < 12,
  `${words(first)}:${first}`);
check('inbound-reserved line under 12 words', words(second) < 12,
  `${words(second)}:${second}`);
check('remaining line under 12 words', words(third) < 12,
  `${words(third)}:${third}`);
check('joined capacity line would break the law (defect shape)',
  words(`${first}، ${second} · ${third}`) >= 12,
  `${words(`${first}، ${second} · ${third}`)}`);
check('capacity meaning kept',
  ['السعة', 'المستخدم', 'الجاي في الطريق حاجز', 'المتبقي']
    .every((label) => `${first} ${second} ${third}`.includes(label)));

const panel = readFileSync(
  new URL('../src/components/HousePanels.tsx', import.meta.url), 'utf8');
check('shared capacity block renders three visual lines',
  panel.includes('function CapacityLines') &&
  panel.includes('السعة {view.capacityKg} كيلو/{view.capacityLitres} لتر، المستخدم') &&
  panel.includes('والجاي في الطريق حاجز') &&
  panel.includes('<div>{view.remainingAr}</div>'));
check('shop and warehouse both use the shared capacity block',
  (panel.match(/<CapacityLines view=\{view\} \/>/g)?.length ?? 0) === 2);
check('old one-line capacity shape is gone',
  !panel.includes('لتر · {view.remainingAr}'));

check('version at least V3.799', Number(GAME_VERSION.replace('V3.', '')) >= 799, GAME_VERSION);
console.log(`\n==== V3.799 CAPACITY LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);

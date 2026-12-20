// V3.298 — clinic medicine import names its treasury shortfall with
// the exact amount and the next step, and the doctor's tools are
// shown honestly as his kit, never claimed as a treatment condition.
// Display only — no treatment number or logic changed.
import { readFileSync } from 'node:fs';
import {
  CLINIC_MEDICINE_CAPACITY,
  MEDICINE_IMPORT_PRICE,
  getClinicPanelView,
} from '../src/game/health';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : (fail++, console.log('FAIL', name, detail));
};
const has = (name: string, text: string | null, ...parts: string[]) =>
  check(name, !!text && parts.every((p) => text.includes(p)), text ?? 'null');

check('version stamp V3.299', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('treatment numbers unchanged', CLINIC_MEDICINE_CAPACITY === 24 && MEDICINE_IMPORT_PRICE === 2);

function view(stock: number, treasuryGold: number, sick = true) {
  const s = createFreshGameState(21);
  const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId) ?? s.cubes[0];
  cube.owner = 'player';
  cube.themeId = 'clinic';
  cube.secondThemeId = null;
  cube.degraded = false;
  if (sick && s.citizens[0]) {
    s.citizens[0].illness = {
      diseaseId: 'flu',
      contractedMonth: s.totalMonths - 2,
      monthsSick: 1,
      stage: 1,
      treatedMonths: 0,
      origin: 'onset',
    };
  }
  return getClinicPanelView({
    cubes: s.cubes,
    citizens: s.citizens,
    health: { clinicStock: { [makeSlotKey(cube.id, 0)]: stock }, clinicLastMonth: {} },
    staffedSlots: new Set([makeSlotKey(cube.id, 0)]),
    cubeId: cube.id,
    slot: 0,
    totalMonths: s.totalMonths,
    treasuryGold,
  });
}

// Empty clinic, treasury cannot buy even one unit: exact shortfall.
{
  const v = view(0, 1);
  check('missing units = full capacity', v.medicineMissing === 24, String(v.medicineMissing));
  check('full restock cost named', v.restockCostGold === 48, String(v.restockCostGold));
  check('affordable units zero', v.affordableUnits === 0, String(v.affordableUnits));
  check('shortfall exact', v.restockShortfallGold === 47, String(v.restockShortfallGold));
  has('blocker names treasury, unit price, missing gold and next step', v.blockerAr,
    'الخزينة فيها 1 ذهب', 'وحدة دواء واحدة بـ2 ذهب', 'ناقص 1 ذهب لأول وحدة', 'زوّد الخزينة');
  has('restock line names missing, cost, shortfall, partial buy and step', v.restockLineAr,
    'دواء ناقص 24 وحدة (48 ذهب)', 'هيتشري 0 وحدة بس');
}

// Partial treasury: buys some, shortfall is the remainder only.
{
  const v = view(20, 5);
  check('partial missing', v.medicineMissing === 4 && v.restockCostGold === 8);
  check('partial affordable', v.affordableUnits === 2, String(v.affordableUnits));
  check('partial shortfall', v.restockShortfallGold === 3, String(v.restockShortfallGold));
  has('partial line honest', v.restockLineAr, 'هيتشري 2 وحدة بس');
  check('stock present means no empty blocker', v.blockerAr === null, v.blockerAr ?? '');
}

// Enough treasury: fills next month, no invented shortfall.
{
  const v = view(0, 48);
  check('full treasury shortfall zero', v.restockShortfallGold === 0 && v.affordableUnits === 24);
  has('full line says it fills', v.restockLineAr, 'تتملي أول الشهر');
  check('no shortfall wording when covered', !(v.restockLineAr ?? '').includes('ناقص 0 ذهب عشان'));
}

// Full clinic: no restock line at all.
{
  const v = view(24, 0);
  check('full clinic missing zero', v.medicineMissing === 0 && v.restockLineAr === null);
}

// Doctor tools: displayed as his kit, explicitly not a condition,
// in both the inspector panel and the clinic help card.
{
  const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
  const chains = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
  check('inspector passes real treasury gold', inspector.includes('treasuryGold: gameState.gold'));
  check('inspector shows restock line', inspector.includes('clinicView.restockLineAr'));
  // V3.812: the kit-only note moved into doctorToolLinesAr (health.ts),
  // rendered by the inspector as its own short line.
  const health = readFileSync(new URL('../src/game/health.ts', import.meta.url), 'utf8');
  check('inspector tools honest', inspector.includes('doctorToolLinesAr(')
    && health.includes('عدّته بس، مش شرط علاج'));
  check('clinic card tools honest', chains.includes('أدواته عدّته بس، مش شرط علاج'));
}

console.log(`v3298 clinic restock/tools: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);

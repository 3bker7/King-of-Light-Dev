// V3.812 — clinic inspector lines obey under-12-words law (احمد
// 2026-12-17): last-month/needing facts and the doctor's kit were
// joined into single visible lines of 18 and 17 words.
import { readFileSync } from 'node:fs';
import {
  clinicLastMonthLinesAr,
  doctorToolLinesAr,
  getClinicPanelView,
} from '../src/game/health';
import { PROFESSION_TOOL_SLOTS } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

function view(withRecord: boolean) {
  const s = createFreshGameState(21);
  const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId) ?? s.cubes[0];
  cube.owner = 'player';
  cube.themeId = 'clinic';
  cube.secondThemeId = null;
  cube.degraded = false;
  const illness = (diseaseId: string) => ({
    diseaseId,
    contractedMonth: s.totalMonths - 2,
    monthsSick: 1,
    stage: 1 as const,
    treatedMonths: 0,
    origin: 'onset' as const,
  });
  if (s.citizens[0]) s.citizens[0].illness = illness('flu');
  if (s.citizens[1]) s.citizens[1].illness = illness('common_cold');
  const key = makeSlotKey(cube.id, 0);
  return getClinicPanelView({
    cubes: s.cubes,
    citizens: s.citizens,
    health: {
      clinicStock: { [key]: 10 },
      clinicLastMonth: withRecord ? { [key]: { treated: 3, waiting: 2 } } : {},
    },
    staffedSlots: new Set([key]),
    cubeId: cube.id,
    slot: 0,
    totalMonths: s.totalMonths,
    treasuryGold: 100,
  });
}

const v = view(true);
check('view counts are real', v.treatedLastMonth === 3 && v.waitingLastMonth === 2
  && v.kingdomNeedingMedicine >= 1 && v.kingdomNoMedicineNeeded >= 1,
  JSON.stringify([v.treatedLastMonth, v.waitingLastMonth, v.kingdomNeedingMedicine, v.kingdomNoMedicineNeeded]));

const lines = clinicLastMonthLinesAr(v);
check('each clinic fact is its own line', lines.length === 4, lines.join(' | '));
check('every clinic line under 12 words', lines.every((l) => words(l) < 12), lines.join(' | '));
check('treated preserved', lines[0].includes('اتعالج') && lines[0].includes('3'));
check('waiting preserved', lines[1].includes('استنى') && lines[1].includes('2'));
check('needing medicine preserved', lines[2].includes('محتاج دواء'));
check('mild preserved', lines[3].includes('خفيف'));

const noRecord = clinicLastMonthLinesAr(view(false));
check('no-record lines under 12 words', noRecord.length === 3
  && noRecord.every((l) => words(l) < 12), noRecord.join(' | '));
check('no-record honesty preserved', noRecord[0].includes('لسه مفيش شهر علاج مسجل'));

const kit = (PROFESSION_TOOL_SLOTS.clinic ?? []).map((t) => t.nameAr);
check('clinic kit is the real three tools', kit.length === 3, kit.join(' | '));
const toolLines = doctorToolLinesAr(kit);
check('each doctor tool is its own line', toolLines.length === kit.length + 2,
  toolLines.join(' | '));
check('every doctor-tool line under 12 words',
  toolLines.every((l) => words(l) < 12), toolLines.join(' | '));
check('kit-not-treatment meaning preserved',
  toolLines[toolLines.length - 1].includes('مش شرط علاج'));
check('all tool names preserved', kit.every((n) => toolLines.includes(n)));

const source = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
check('inspector renders helper lines as blocks',
  source.includes('clinicLastMonthLinesAr(') && source.includes('doctorToolLinesAr('));
check('old joined doctor-tools sentence gone',
  !source.includes("join(' · ')} — عدّته بس"));
check('old joined needing-medicine sentence gone',
  !source.includes('محتاج دواء: {clinicView.kingdomNeedingMedicine}'));
check('version is V3.812', GAME_VERSION === 'V3.812', GAME_VERSION);

console.log(`\n==== V3.812 CLINIC PANEL LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);

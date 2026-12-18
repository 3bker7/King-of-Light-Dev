// V3.825 — «أخبار الناس اليوم» (dailyBond) showed raw English theme
// keys (businessThemeId / cube.themeId, e.g. "shop") on the player's
// face and joined every due-contract counterparty name into one
// visual line (six two-word names alone pass احمد's 2026-12-17 law:
// details in full must not reach 12 words). Building names now read
// Arabic from STRINGS.themes (unknown declared, never raw), each
// counterparty name is its own short line, and the advisor panel
// preserves line breaks.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveDailyBond } from '../src/game/dailyBond';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (lines: string[]) =>
  lines.every((entry) => entry.split('\n').every((l) => words(l) < 12));

const BASE = 1767225600000;
const s = createFreshGameState(BASE, 11, createSeededRng(11));
const names = ['سامي المغربي', 'نور الخباز', 'فارس الخطيب', 'بدر الملاح', 'ليلى السيناوي', 'عمر النوبي'];
names.forEach((name, i) => { s.citizens[i].name = name; });

// 1) Shared project request: Arabic building name, never the raw key.
s.landRequests = [{
  id: 'req-1', citizenId: s.citizens[0].id, cubeId: 1, price: 14, month: 6,
  businessThemeId: 'shop', signal: 'work', source: 'legacy', reasonAr: 'سبب',
  selfContribution: 72, totalCost: 75, crewNeeded: 1, planTotal: 75, grantAsk: 31,
} as never];
const withReq = deriveDailyBond(s);
check('shared project names the building in Arabic, no raw key',
  withReq.sharedProjectAr.join('\n').includes('محل تجاري')
  && !withReq.sharedProjectAr.join('\n').includes('shop'),
  withReq.sharedProjectAr.join(' | '));
check('shared project lines each under 12 words', allShort(withReq.sharedProjectAr),
  withReq.sharedProjectAr.join(' | '));

// 2) Due contracts: every counterparty name its own short line.
s.landRequests = [];
s.supplyContracts = names.map((_, i) => ({
  id: `c-${i}`, kind: 'rescue', counterpartyCitizenId: s.citizens[i].id,
  cubeId: 1, slot: 0, resource: 'bread', quantity: 10, deliveredQuantity: 0,
  unitPriceSilver: 5, escrowSilver: 50, compensationCapSilver: 10,
  createdMonth: 6, dueMonth: 7, status: 'promised', reasonAr: 'سبب',
})) as never;
const withDue = deriveDailyBond(s);
const dueLines = withDue.sharedProjectAr.flatMap((e) => e.split('\n'));
check('each counterparty name is its own line',
  names.every((name) => dueLines.some((l) => l.trim() === name)),
  dueLines.join(' | '));
check('due-contract lines each under 12 words', allShort(withDue.sharedProjectAr),
  withDue.sharedProjectAr.join(' | '));

// 3) Stewardship: Arabic facility name, never the raw key.
const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
cube.themeId = 'shop'; cube.privateOwnerId = s.citizens[0].id;
const bond = deriveDailyBond(s);
check('stewardship names the facility in Arabic, no raw key',
  bond.stewardshipAr.join('\n').includes('رعاية محل تجاري')
  && !bond.stewardshipAr.join('\n').includes('shop'),
  bond.stewardshipAr.join(' | '));

// 4) Advisor panel preserves the line breaks visually.
const overlay = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
const bondBlock = overlay.slice(overlay.indexOf('أخبار الناس اليوم'), overlay.indexOf('أخبار الناس اليوم') + 700);
check('advisor daily-bond block preserves line breaks',
  bondBlock.includes('whitespace-pre-line'), bondBlock.slice(0, 300));

console.log(`v3825-daily-bond-arabic-names-lines: ${pass}/${pass + fail}`);
if (fail) process.exit(1);

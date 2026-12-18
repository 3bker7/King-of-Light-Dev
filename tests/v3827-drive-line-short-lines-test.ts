// V3.827 — the citizen-card drive line («أكثر ما يشغله الآن») carried
// \n breaks in decisions.ts but CitizenCard rendered it without
// whitespace-pre-line, so the browser swallowed the breaks and the
// player read one long visual line. The family case had no breaks at
// all: spouse + children + recent family memory reached 18 words in
// one line, and the mourning/celebration suffix appended more —
// against احمد's 2026-12-17 law (details in full must not reach 12
// words). Family facts and the mood suffix now sit on their own
// short lines, and the card preserves the breaks.
import { readFileSync } from 'node:fs';
import { explainCitizenDrive } from '../src/game/decisions';
import { createFreshGameState } from '../src/game/gameState';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 9001, wealth: 100, memories: [],
  preferredVenueCubeId: null, ...over,
});
const noMosque = fresh.cubes.map((c) => ({
  ...c,
  themeId: c.themeId === 'mosque' ? null : c.themeId,
  secondThemeId: c.secondThemeId === 'mosque' ? null : c.secondThemeId,
}));
// Keep the fresh citizens: their staffed shop/bakery is the real
// operating food source the drive line reads.
const stateWith = (extra: Citizen[]): GameState => ({
  ...fresh, totalMonths: TM, cubes: noMosque,
  citizens: [...fresh.citizens, ...extra],
  population: fresh.citizens.length + extra.length,
} as GameState);

// 1) Family top drive: spouse + 3 children + recent birth memory.
//    Employed seat keeps the work drive below the family weight.
const emptyIdx = noMosque.findIndex(
  (x) => x.owner === 'player' && !x.themeId && !x.secondThemeId
);
const farmCubes = noMosque.map((c, i) =>
  i === emptyIdx ? { ...c, themeId: 'farm' as const } : c);
const farmId = farmCubes[emptyIdx].id;
const father = mk({
  id: 91, name: 'محمود الوراق', gender: 'm', spouseId: 92,
  jobCubeId: farmId, jobSlot: 0, jobThemeId: 'farm',
  memories: [{ month: TM, kind: 'child_born' } as never],
});
const wife = mk({ id: 92, name: 'سلمى الراعي', gender: 'f', spouseId: 91 });
const kids = [93, 94, 95].map((id) => mk({
  id, birthMonth: TM - 5, parentIds: [91, 92] as never,
}));
const familyState = {
  ...stateWith([father, wife, ...kids]), cubes: farmCubes,
} as GameState;
const fam = explainCitizenDrive(father, familyState);
check('family is the top drive', fam.topFactor === 'family',
  `${fam.topFactor} ${JSON.stringify(fam.weights)}`);
check('family line names spouse and children',
  fam.lineAr.includes('سلمى الراعي') && fam.lineAr.includes('3 من الأبناء'),
  fam.lineAr);
check('family line breaks into short visual lines', allShort(fam.lineAr),
  fam.lineAr.replace(/\n/g, ' | '));

// 2) Mourning suffix on its own short line (jobless work line).
const mourner = mk({
  id: 96, name: 'سامي المغربي', wealth: 5,
  memories: [
    { month: TM, kind: 'death_in_family' },
    { month: TM, kind: 'death_in_family' },
  ] as never,
});
const mourn = explainCitizenDrive(mourner, stateWith([mourner]));
check('mourning mood reached', mourn.mood <= -50, String(mourn.mood));
check('mourning suffix is its own line',
  mourn.lineAr.split('\n').some((l) => l.startsWith('وهو حزين')),
  mourn.lineAr.replace(/\n/g, ' | '));
check('mourning line breaks into short visual lines', allShort(mourn.lineAr),
  mourn.lineAr.replace(/\n/g, ' | '));

// 3) The card preserves the breaks instead of swallowing them.
const card = readFileSync(
  new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
const driveRender = card.slice(card.indexOf('{driveView.lineAr}') - 200,
  card.indexOf('{driveView.lineAr}'));
check('citizen card preserves drive line breaks',
  driveRender.includes('whitespace-pre-line'), driveRender);

console.log(fail === 0 ? `v3827 OK ${pass}/${pass}` : `v3827 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);

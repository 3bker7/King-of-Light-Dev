// V3.898 — absence shield count omitted monthly frozen family exits:
// executeReadyDefectionExits returned early under the shield without
// naming the ready households it froze, so the away report's
// «الدرع منع مغادرة N» counted only daily satisfaction shrink.
// The frozen ready households (same selection/cap as a real exit)
// must be reported, and save.ts must add their citizens once.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  createDefectionBook,
  executeReadyDefectionExits,
  type DefectionBook,
  type DefectionContext,
} from '../src/game/defection';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const base = createFreshGameState(1_000_000);
const template = base.citizens[0];
const cit = (id: number, patch: Partial<Citizen>): Citizen => ({
  ...template, id, name: `مواطن${id}`, householdId: 10, spouseId: null,
  parentIds: null, birthMonth: -30, homeCubeId: null, jobCubeId: null,
  jobThemeId: null, wealth: 5, opinionOfKing: -80,
  needHistory7: [10, 15, 10], cvFiled: true, cvFiledMonth: 0,
  lastVisaMonth: null, illness: null, inCamp: false, deniedLandMonth: null,
  ...patch,
} as Citizen);
const family = [cit(1, {}), cit(2, { opinionOfKing: -70 }),
  cit(3, { birthMonth: -8, wealth: 0, needHistory7: [10, 10] })];
const ctx: DefectionContext = {
  totalMonths: 10, satisfaction: 30, reputation: 30,
  taxPolicy: { mode: 'take', percent: 50 }, arrears: 400,
};
const readyBook = (): DefectionBook => {
  const book = createDefectionBook();
  book.households[10] = {
    stage: 4, score: 20, reasonsAr: ['جوع'], readySinceMonth: 9, lastMonth: 9,
  };
  book.lastMonth = 9;
  return book;
};

const shielded = executeReadyDefectionExits(readyBook(), family, ctx, true) as
  ReturnType<typeof executeReadyDefectionExits> & {
    shieldedHouseholds?: Array<{ householdId: number; members: number }>;
  };
check('shielded: nobody departs', shielded.departed.length === 0);
check('shielded: frozen ready household named with members',
  JSON.stringify(shielded.shieldedHouseholds) ===
    JSON.stringify([{ householdId: 10, members: 3 }]),
  JSON.stringify(shielded.shieldedHouseholds));

const open = executeReadyDefectionExits(readyBook(), family, ctx, false) as
  typeof shielded;
check('control unshielded: family departs', open.departed.length === 3);
check('control unshielded: nothing shielded',
  (open.shieldedHouseholds ?? []).length === 0);

const save = readFileSync(new URL('../src/game/save.ts', import.meta.url), 'utf8');
check('save aggregates monthly shielded households once',
  save.includes('shieldedHouseholds') && save.includes('countedShieldedHouseholds'));
const monthly = readFileSync(
  new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
check('monthly summary carries shielded households',
  monthly.includes('shieldedHouseholds: defectionExit.shieldedHouseholds'));
check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 898, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3898 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);

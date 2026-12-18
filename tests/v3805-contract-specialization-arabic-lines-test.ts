// V3.805 — contract specialization in the advisor is Arabic, short lines.
// deriveInterdependenceLines joined settled resources by their raw
// English keys into one line («تخصص مثبت بالتسليم: fish 120، wheat 80»),
// against احمد law (2026-12-17): no English/technical wording on the
// player's face, details in full under 12 words. Each settled resource
// now stands on its own line with its Arabic name; quantities kept.
// No contract logic/numbers change.
import { deriveInterdependenceLines } from '../src/game/supplyContracts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const settled = (resource: string, deliveredQuantity: number) => ({
  id: `c-${resource}`, kind: 'supply', counterpartyCitizenId: 1,
  cubeId: 0, slot: 0, resource, quantity: deliveredQuantity,
  deliveredQuantity, unitPriceSilver: 1, escrowSilver: 0,
  compensationCapSilver: 0, createdMonth: 1, dueMonth: 2,
  status: 'settled', reasonAr: 'عقد توريد',
});
const state = {
  supplyContracts: [
    settled('fish', 120), settled('wheat', 80), settled('bread', 60),
    settled('clothes', 40), settled('tools', 30), settled('honey', 20),
    settled('fish', 30),
  ],
} as never;

const lines = deriveInterdependenceLines(state);
const joined = lines.join(' | ');
check('no raw English resource key on the face',
  !/[A-Za-z]/.test(joined), joined);
check('settled fish summed under its Arabic name',
  lines.some((l) => l.includes('السمك') && l.includes('150')), joined);
check('each settled resource on its own line',
  ['القمح', 'الخبز', 'الملابس', 'الأدوات', 'العسل'].every(
    (name) => lines.some((l) => l.includes(name))), joined);
check('every line under 12 words',
  lines.every((l) => words(l) < 12), joined);

// No settled contract: honest unpublished line, unchanged.
const empty = deriveInterdependenceLines({ supplyContracts: [] } as never);
check('empty state stays honest Arabic',
  empty.some((l) => l.includes('غير منشور')) && !/[A-Za-z]/.test(empty.join(' ')),
  empty.join(' | '));

check('version stamp V3.805', GAME_VERSION === 'V3.805', GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

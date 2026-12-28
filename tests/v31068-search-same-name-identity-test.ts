// V3.1068 — same-name search identity guard (ChatGPT ruling on
// V3.1066). Instinct saw two «سامي المغربي» rows in search;
// ChatGPT audited that search reads ctx.citizens only and every
// row carries its citizenId, so two records with one name was
// likelier than duplication — unproven either way. This guard
// proves both directions and found two real defects: (a) the
// same citizenId repeated in ctx produced two rows with the
// same React key; (b) two same-name citizens with no job shown
// were byte-identical rows («مواطن — يفتح ملفه» twice), so the
// player could not tell them apart. Fix in globalSearch only:
// dedupe citizens by id (first record wins), and when a name is
// shared by distinct ids each row declares its place among the
// same-name citizens («1 من 2 بنفس الاسم», under 12 words).
// Each row still opens only its own citizen's file. No economy/
// Firebase change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { resolveCitizenFile } from '../src/game/citizenFile';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

const citizen = (id: number, name: string): Citizen => ({
  id, name, gender: 'm', birthMonth: -360, householdId: id, homeCubeId: null,
  spouseId: null, parentIds: null, jobCubeId: null, jobThemeId: null,
  wealth: 0,
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  traits: { generosity: 50, sociability: 50, ambition: 50, honesty: 50, religiosity: 50 },
  memories: [], opinionOfKing: 0, needHistory7: [], preferredVenueCubeId: null,
  cvFiled: false, housingRequestMonth: null,
} as Citizen);

// Two citizens, one name, different ids: two clear rows.
const twins = [citizen(11, 'سامي المغربي'), citizen(27, 'سامي المغربي'),
  citizen(5, 'نور الخباز')];
const rows = searchEverything('سامي المغربي', 12, { citizens: twins })
  .filter((r) => r.kind === 'citizen');
check('same name, different ids: exactly two rows', rows.length === 2,
  JSON.stringify(rows));
check('rows carry the two distinct ids',
  rows.every((r) => r.kind === 'citizen') &&
  new Set(rows.map((r) => r.kind === 'citizen' ? r.citizenId : -1)).size === 2 &&
  rows.some((r) => r.kind === 'citizen' && r.citizenId === 11) &&
  rows.some((r) => r.kind === 'citizen' && r.citizenId === 27),
  JSON.stringify(rows));
check('row keys are distinct identities',
  new Set(rows.map(searchResultKey)).size === rows.length,
  rows.map(searchResultKey).join(','));
check('rows are visibly distinguishable to the player',
  new Set(rows.map((r) => `${r.labelAr}|${r.hintAr}`)).size === 2,
  JSON.stringify(rows.map((r) => `${r.labelAr}|${r.hintAr}`)));
check('each row declares its place among same-name citizens',
  rows.every((r) => r.hintAr.includes('بنفس الاسم')) &&
  rows.some((r) => r.hintAr.includes('1 مواطن من 2')) &&
  rows.some((r) => r.hintAr.includes('2 مواطنان من 2')),
  JSON.stringify(rows.map((r) => r.hintAr)));
check('same-name hints stay under 12 words',
  rows.every((r) => words(r.hintAr) < 12),
  JSON.stringify(rows.map((r) => r.hintAr)));

// Each row opens only its own citizen's file.
for (const r of rows) {
  if (r.kind !== 'citizen') continue;
  const sel = resolveCitizenFile({
    citizenId: r.citizenId, citizens: twins, totalMonths: 0,
    agentId: null, agentInfo: null,
  });
  check(`row citizen-${r.citizenId} opens his own file`,
    sel?.kind === 'registry' && sel.citizenId === r.citizenId &&
    sel.info.citizenId === r.citizenId && sel.info.name === 'سامي المغربي',
    JSON.stringify(sel));
}
// Press wiring: dock passes the row citizenId, App resolves it.
const dock = readFileSync(new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');
check('dock press passes row citizenId',
  dock.includes('onSearchCitizen?.(r.citizenId)'));
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const at = app.indexOf('onSearchCitizen=');
check('search press resolves registry id to his file',
  at >= 0 && app.slice(at, at + 900).includes('handleSelectCitizenByRegistryId(id, true)'));

// The same id repeated never produces two rows.
const repeated = searchEverything('سامي المغربي', 12, {
  citizens: [citizen(11, 'سامي المغربي'), citizen(11, 'سامي المغربي'),
    { id: 11, name: 'سامي المغربي', jobAr: 'خباز' }],
}).filter((r) => r.kind === 'citizen');
check('repeated same id: exactly one row', repeated.length === 1,
  JSON.stringify(repeated));
check('repeated same id: no same-name ordinal noise',
  repeated.length === 1 && !repeated[0].hintAr.includes('بنفس الاسم'),
  JSON.stringify(repeated));

// A unique name keeps its plain hint, no ordinal.
const unique = searchEverything('نور الخباز', 12, { citizens: twins })
  .filter((r) => r.kind === 'citizen');
check('unique name: one row, plain hint unchanged',
  unique.length === 1 && unique[0].hintAr === 'مواطن — يفتح ملفه',
  JSON.stringify(unique));

// Same name with jobs shown: job stays, rows still distinct.
const jobbed = searchEverything('سامي المغربي', 12, {
  citizens: [{ id: 11, name: 'سامي المغربي', jobAr: 'خباز' },
    { id: 27, name: 'سامي المغربي', jobAr: 'خباز' }],
}).filter((r) => r.kind === 'citizen');
check('same name and job: rows still distinguishable',
  jobbed.length === 2 &&
  new Set(jobbed.map((r) => `${r.labelAr}|${r.hintAr}`)).size === 2 &&
  jobbed.every((r) => r.hintAr.includes('خباز') && words(r.hintAr) < 12),
  JSON.stringify(jobbed));

// One-minute simulation (احمد law) — game logic untouched.
const T = Date.UTC(2026, 11, 19, 8);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} citizens=${sim.citizens.length}`);

check('boot stamp at least V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

// V3.1898 — crew-skill line printed a raw decimal multiplier
// («مهارة الطاقم ×1.23 … و×1.00 بلا ممارسة») on the player's
// face; sibling percent faces name the gain plainly. Now the
// line names the production gain as a percent, and no practice
// says so in words. Display only; no skill/economy number changed.
import { readFileSync } from 'node:fs';
import * as skills from '../src/game/skills';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1898, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31898-crew-skill-plain-percent-test.ts'"));

const lineAr = (skills as Record<string, unknown>).crewSkillLineAr as
  | ((factor: number) => string)
  | undefined;
ok('crewSkillLineAr exists', typeof lineAr === 'function');

// Behavioural: real factors from real practice.
const master = ({ id: 1, jobThemeId: 'bakery', skills: { bakery: 25 } } as unknown) as Citizen;
const novice = ({ id: 2, jobThemeId: 'bakery', skills: {} } as unknown) as Citizen;
const half = ({ id: 3, jobThemeId: 'bakery', skills: { bakery: 12 } } as unknown) as Citizen;
const fMaster = skills.skillFactorForWorkers([master], 'bakery');
const fNovice = skills.skillFactorForWorkers([novice], 'bakery');
const fHalf = skills.skillFactorForWorkers([half], 'bakery');
ok('master factor 1.5', fMaster === 1.5, String(fMaster));
ok('novice factor 1', fNovice === 1, String(fNovice));

if (lineAr) {
  ok('master line names 50٪ gain',
    lineAr(fMaster) === 'مهارة الطاقم تسرّع الإنتاج 50٪ بالممارسة.', lineAr(fMaster));
  ok('novice line says no speedup in words',
    lineAr(fNovice) === 'الطاقم بلا ممارسة: لا تسريع للإنتاج بعد.', lineAr(fNovice));
  ok('half-practice line names rounded gain',
    lineAr(fHalf) === `مهارة الطاقم تسرّع الإنتاج ${Math.round((fHalf - 1) * 100)}٪ بالممارسة.`,
    lineAr(fHalf));
  ok('tiny gain never claims 0٪',
    lineAr(1.003) === 'مهارة الطاقم تسرّع الإنتاج قليلًا بالممارسة.', lineAr(1.003));
  for (const f of [fMaster, fNovice, fHalf, 1.003]) {
    ok(`line under 12 words f=${f}`, words(lineAr(f)) < 12, lineAr(f));
    ok(`no raw decimal f=${f}`, !/\d\.\d/.test(lineAr(f)), lineAr(f));
  }
}

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector uses plain line', inspector.includes('crewSkillLineAr(crewSkillFactor)'));
ok('no raw multiplier face', !inspector.includes('crewSkillFactor.toFixed(2)'));
ok('no x1.00 face', !inspector.includes('×1.00'));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31898 OK ${pass}/${pass}` : `v31898 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);

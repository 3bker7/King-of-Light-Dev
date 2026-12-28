// V3.2778 — search synonyms lead to the place (dev only):
// owner systems searched by everyday words returned zero —
// فانوس/إضاءة (lamp), مستشفى/طبيب (clinic), جامع/صلاة
// (mosque), طعام (food). Aliases join the building haystack;
// press still opens the same build/existing place. Public
// untouched, no economy number changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { searchEverything } from '../src/game/globalSearch';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2778',
  Number(GAME_VERSION.replace('V3.', '')) >= 2778, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32778-search-synonyms-test.ts'"));

const has = (q: string, themeId: string) =>
  searchEverything(q).some((r) =>
    (r.kind === 'building' || r.kind === 'existingBuilding')
    && r.themeId === themeId);
for (const q of ['فانوس', 'إضاءة', 'إنارة', 'عمود'])
  ok(`search ${q} finds lamp_post`, has(q, 'lamp_post'),
    JSON.stringify(searchEverything(q)));
for (const q of ['مستشفى', 'طبيب', 'دكتور'])
  ok(`search ${q} finds clinic`, has(q, 'clinic'),
    JSON.stringify(searchEverything(q)));
for (const q of ['جامع', 'صلاة'])
  ok(`search ${q} finds mosque`, has(q, 'mosque'),
    JSON.stringify(searchEverything(q)));
ok('search طعام finds a food building',
  searchEverything('طعام').some((r) =>
    r.kind === 'building'
    && ['farm', 'wheat_farm', 'bakery', 'shop'].includes(r.themeId)),
  JSON.stringify(searchEverything('طعام')));
// Existing building by synonym leads to its place first.
const ctx = { cubes: [{ id: 7, row: 0, col: 0, owner: 'player',
  themeId: 'clinic', secondThemeId: null }] };
ok('existing clinic by مستشفى first',
  searchEverything('مستشفى', 12, ctx)[0]?.kind === 'existingBuilding',
  JSON.stringify(searchEverything('مستشفى', 12, ctx)));
// 60 ticks of searching never mutate results identity.
let stable = true;
for (let i = 0; i < 60; i++)
  stable = stable && has('فانوس', 'lamp_post');
ok('60 searches stable', stable);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);

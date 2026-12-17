// V3.713 (Instinct live V3.703): families card read 8 but the
// families filter listed all 29 citizens — it only sorted by
// household, so count and list disagreed and no grouping showed.
// Unemployed 2/2 and sick 13/13 were correct.
import { readFileSync } from 'node:fs';
import { peoplePanelFamilies, peoplePanelFilter } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.713', parseFloat(GAME_VERSION.slice(1)) >= 3.713, GAME_VERSION);

// 29 citizens in 8 households, like Instinct's live save shape.
const sizes = [6, 5, 4, 4, 3, 3, 2, 2];
const citizens: any[] = [];
let id = 0;
sizes.forEach((size, hi) => {
  for (let i = 0; i < size; i++) {
    id++;
    citizens.push({
      id, name: `مواطن ${id}`, birthMonth: 0,
      illness: id <= 13 ? { kind: 'flu' } : null,
      householdId: (hi + 1) * 10, spouseId: null,
    });
  }
});
ok('fixture 29 citizens', citizens.length === 29, String(citizens.length));

const groups = peoplePanelFamilies(citizens);
ok('group count equals families card', groups.length === 8, String(groups.length));
ok('group sizes match households',
  groups.map((g: any) => g.members.length).join(',') === sizes.join(','),
  groups.map((g: any) => g.members.length).join(','));
ok('every citizen in exactly one group',
  groups.flatMap((g: any) => g.members.map((m: any) => m.id)).sort((a: number, b: number) => a - b).join(',')
    === citizens.map((c) => c.id).join(','));
ok('members grouped, not interleaved',
  groups.every((g: any) => g.members.every((m: any) => m.householdId === g.householdId)));

// Controls: the filters Instinct confirmed stay exact.
const working = new Set(citizens.slice(2).map((c) => c.id));
ok('jobless 2/2', peoplePanelFilter(citizens, 'jobless', working, 30).length === 2);
ok('sick 13/13', peoplePanelFilter(citizens, 'sick', working, 30).length === 13);
ok('all 29/29', peoplePanelFilter(citizens, 'all', working, 30).length === 29);

const panel = readFileSync(new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
ok('panel renders family groups', panel.includes('peoplePanelFamilies'));
ok('panel heading counts families when filtered',
  panel.includes("filter === 'families'") && panel.includes('families.length'));

console.log(fails ? `v3713 FAIL ${fails}` : 'v3713 PASS');
process.exit(fails ? 1 : 0);

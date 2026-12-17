// V3.700 (Instinct V3.694): People panel stats were static text
// (no filters) and registry names hid behind a bottom button, so
// the panel read as an empty registry. Names must show inline
// with real filters: all / workers / jobless / sick / families.
import { readFileSync } from 'node:fs';
import { peoplePanelFilter } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.700', parseFloat(GAME_VERSION.slice(1)) >= 3.700, GAME_VERSION);

const citizens: any[] = [
  { id: 1, name: 'عامل', birthMonth: 0, illness: null, householdId: 10, spouseId: 2 },
  { id: 2, name: 'زوجة مريضة', birthMonth: 0, illness: { kind: 'flu' }, householdId: 10, spouseId: 1 },
  { id: 3, name: 'عاطل', birthMonth: 0, illness: null, householdId: 20, spouseId: null },
  { id: 4, name: 'طفل', birthMonth: 25, illness: null, householdId: 10, spouseId: null },
];
const working = new Set([1]);
const ids = (f: any) => peoplePanelFilter(citizens, f, working, 30).map((c: any) => c.id).join(',');
ok('all shows everyone', ids('all') === '1,2,3,4', ids('all'));
ok('workers only working seats', ids('workers') === '1', ids('workers'));
ok('jobless adults only, no child', ids('jobless') === '2,3', ids('jobless'));
ok('sick only ill', ids('sick') === '2', ids('sick'));
ok('families grouped households', ids('families') === '1,2,4,3', ids('families'));

const panel = readFileSync(new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
ok('names inline, no hidden registry screen', !panel.includes('showRegistry'));
ok('filter chips wired', panel.includes('peoplePanelFilter') && panel.includes('المرضى'));

console.log(fails === 0 ? 'v3700 OK' : `v3700 ${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);

// V3.2515 — citizen blob shadow inherited walk bob
// (group.position.y = groundY + bob, shadow is a root
// child) so the shadow pulsed ~1-1.85px instead of
// sticking to the ground; advisor step text clipped
// 3px vertically (Instinct scrollHeight 19 /
// clientHeight 16, font 12/16, truncate overflow).
// Team audits: five bob sites (mill, camp, field,
// main walk, neighbour walkers in WorldEngine);
// naive move floats the body after stopping, so a
// per-frame default zero + teleport zeroing is part
// of the law. Advisor leading-[19px] on the two
// pill spans only (2xl variant untouched).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { sideReturnVisible } from '../src/game/lastPanel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const people = read('src/world3d/peopleAgents.ts');
const engine = read('src/world3d/WorldEngine.ts');
const topbar = read('src/components/TopBar.tsx');

ok('version at least V3.2515',
  Number(GAME_VERSION.replace('V3.', '')) >= 2515, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes(
    'v32515-shadow-ground-advisor-leading-test.ts'));

// No root/group position carries bob anywhere.
ok('no group bob in peopleAgents',
  !/group\.position\.set\([^)]*\+ bob/.test(people));
ok('no root bob in WorldEngine',
  !/root\.position\.set\([^)]*\+ bob/.test(engine));
// Bob lands on bodyPivot at all five sites.
const bobWrites =
  (people.match(/bodyPivot\.position\.y = bob;/g) ?? [])
    .length +
  (engine.match(/bodyPivot\.position\.y = bob;/g) ?? [])
    .length;
ok('bob on bodyPivot at five sites', bobWrites >= 5);
// Shadow stays a root child at fixed ground offset.
ok('shadow root child fixed offset',
  people.includes('shadow.position.y = 0.09;') &&
  people.includes('root.add(shadow);'));
// Per-frame default zero: agents + camp loops.
ok('agent loop default zero',
  /for \(let i = 0; i < this\.agents\.length; i\+\+\) \{\n      const a = this\.agents\[i\];\n      a\.bodyPivot\.position\.y = 0;/
    .test(people));
ok('camp loop default zero',
  /for \(const \[citId, c\] of this\.campAgents\.entries\(\)\) \{\n      c\.bodyPivot\.position\.y = 0;/
    .test(people));
// Teleport/exit helpers zero explicitly.
ok('teleport helpers zero bodyPivot',
  (people.match(/bodyPivot\.position\.y = 0;/g) ?? [])
    .length >= 8);

// Advisor clip: leading 22 = current law (v32359/v32361/v32373);
// 22 + 2 borders < 36 portrait min-h, touch 36+10=46.
ok('advisor label leading 22',
  topbar.includes(
    '<span className="shrink-0 leading-[22px]">المستشار</span>'));
ok('advisor step leading 22',
  topbar.includes(
    'className="text-[#F2CA6B] min-w-0 truncate leading-[22px]"'));
ok('leading fits portrait pill, touch kept',
  22 + 2 < 36 && 36 + 10 === 46 &&
  topbar.includes('max-sm:portrait:min-h-9') &&
  topbar.includes('max-sm:portrait:after:-inset-y-[5px]'));
// 2xl variant must not gain leading (py-1, no min-h).
const wide = topbar.slice(
  topbar.indexOf('relative hidden 2xl:flex'));
ok('2xl advisor untouched',
  !wide.includes('leading-[22px]'));

// Instinct V3.2514: pill after ordinary sheet close
// is the owner V3.403 return door, not an orphan —
// it has a destination, hides while armed, and is
// consumed on use (handleSideReturn clears it).
const app = read('src/App.tsx');
const buildPanel = { kind: 'build' as const, category: 'food' as const };
const closedState = {
  objectivesOpen: false, provincesOpen: false,
  openBuildCategory: null,
};
ok('return pill destination after sheet close',
  sideReturnVisible(buildPanel as never, closedState));
ok('return pill hidden while armed',
  !sideReturnVisible(buildPanel as never,
    { ...closedState, armedOpen: true }));
ok('return pill consumed on use',
  /const handleSideReturn = \(\) => \{[\s\S]{0,300}setLastPanel\(null\);/
    .test(app));

// sim60 sanity: economy untouched.
let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);

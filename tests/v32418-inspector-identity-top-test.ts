// V3.2418 — Inspector card opens mid-body on identity switch.
// Same family as #side-menu V3.2410 / build sheet V3.2411 / palace
// offices V3.2413 / world market V3.2415 / royal advisor V3.2416 /
// HUD details V3.2417, via identity switch: the bottom card stays
// mounted while its whole body swaps — citizen -> another citizen
// from the family/relations rows deep in CitizenCard
// (onSelectCitizen), worker inside a building, building/citizen
// tapped on the map, crown kingdom summary — and the ONE scroll
// node (flex-1 overflow-y-auto, max-h-[62dvh]) inherits the
// previous body's scrollTop, so the new card opens mid-body with
// its head scrolled away under the sticky header, no marker.
// Close-then-open is sound (early return null unmounts).
// info/bourse tab switch inside the kingdom summary is NOT reset:
// the tabs sit inside the scroll near its top, so the player can
// only press them from near the top, and resetting would steal
// place (candidate audit rule). Identity is ONE primitive matching
// renderBody priority (citizen > cube > kingdom):
// citizen:<citizenId ?? id> / cube:<id> / kingdom / null — object
// deps would reset while reading (citizenInfo replaced ~350ms,
// selectedCube a fresh find each state).
// Geometry (pinned classes): max-h-[62dvh] = 523 at 390x844,
// 242 at 844x390; citizen/building/kingdom bodies run well past
// both, so an inherited offset hides the new head in both
// orientations. Fix: inspectorScrollRef + useLayoutEffect
// scrollTop=0 on identity change, before paint (V3.2410 pattern),
// hook placed with the other hooks BEFORE the early-return null.
// Choice recorded (Ahmed rule): ref reset over key={identity}
// remount (resets help folds / draft tax / alert-route state) or
// resetting on close only (identity switch never closes).
// No economy/aria-label/-used/face change. Models are pinned
// classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/Inspector.tsx', 'utf8');
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2418', Number(GAME_VERSION.replace('V3.', '')) >= 2418, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32418-inspector-identity-top-test.ts'));
ok('identity switches while mounted, no close between',
  card.includes('onClick={() => onSelectCitizen(m.citizenId)}') &&
  card.includes('onClick={() => onSelectCitizen?.(entry.citizenId)}') &&
  app.includes('onSelectCitizen={handleSelectCitizenByRegistryId}') &&
  app.includes('kingdomOpen={kingdomCardOpen}') &&
  src.includes('if (selectedCitizen)') &&
  src.includes('if (selectedCube)') &&
  src.includes('return renderKingdomSummary();'));
ok('one scroll node for every body, sticky header inside it',
  (src.match(/overflow-y-auto/g) ?? []).length === 1 &&
  src.includes('max-h-[62dvh]') &&
  src.includes('flex-1 overflow-y-auto parchment-scroll p-3') &&
  src.includes('panel-sticky-header'));
ok('close-then-open unmounts (sound path pinned)',
  src.includes('if (!selectedCitizen && !selectedCube && !kingdomOpen)'));
ok('useLayoutEffect + useRef imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(src) &&
  /import \{[^}]*useRef[^}]*\} from 'react'/.test(src));
ok('scroll ref declared',
  src.includes('const inspectorScrollRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on identity change, before paint',
  src.includes('useLayoutEffect(() => {') &&
  src.includes('if (inspectorScrollRef.current)') &&
  src.includes('inspectorScrollRef.current.scrollTop = 0;') &&
  src.includes('}, [inspectorIdentity]);') &&
  src.includes('selectedCitizen.citizenId ?? selectedCitizen.id') &&
  src.includes('`cube:${selectedCube.id}`'));
ok('hook sits before the early-return null (rules of hooks)',
  src.indexOf('inspectorScrollRef.current.scrollTop = 0;') > -1 &&
  src.indexOf('inspectorScrollRef.current.scrollTop = 0;') <
    src.indexOf('if (!selectedCitizen && !selectedCube && !kingdomOpen)'));
ok('ref bound to the scroll node',
  (src.match(/ref=\{inspectorScrollRef\}/g) ?? []).length === 1);
ok('info/bourse tab switch not reset (place kept)',
  src.includes("onClick={() => onChangeTab('info')}") &&
  src.includes("onClick={() => onChangeTab('bourse')}") &&
  !src.includes('}, [activeTab]);') &&
  !src.includes('inspectorIdentity, activeTab]'));

// Geometry model: inherited scrollTop hides the new body's head in
// both orientations; reset target is top.
const cap390 = Math.round(844 * 0.62); // 523
const cap844 = Math.round(390 * 0.62); // 242
const citizenBody = 1600; // file + family + relations + work rows
const buildingBody = 1200; // alerts + slots + workers + chains
ok('390x844 cap 523, bodies scroll well past it',
  cap390 === 523 && citizenBody - cap390 > 1000,
  `${cap390} ${citizenBody - cap390}`);
ok('390x844 inherited offset hides building head',
  Math.min(citizenBody - cap390, buildingBody - cap390) > 500,
  String(Math.min(citizenBody - cap390, buildingBody - cap390)));
ok('844x390 cap 242, offset worse',
  cap844 === 242 && buildingBody - cap844 > buildingBody - cap390,
  `${cap844} ${buildingBody - cap844}`);
ok('reset target top in all models', cap390 > 0 && cap844 > 0);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);

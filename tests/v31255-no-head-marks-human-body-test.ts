// V3.1255 — owner screenshot: gold diamond still over heads, bodies
// read as mannequins, movement reads as mannequin too.
import { readFileSync, readdirSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const worldFiles = readdirSync('src/world3d').filter((f) => f.endsWith('.ts') && f !== 'jewelSprite.ts');
const offenders = worldFiles.filter((f) =>
  /makeJewelSprite|illnessJewel|statusJewel/.test(readFileSync(`src/world3d/${f}`, 'utf8')));
ok('zero head-mark creation in every world path', offenders.length === 0, offenders.join(','));
ok('syncStatusMarker only removes, never creates',
  /V3\.1255 owner: no mark above any head/.test(people) &&
  !/a\.statusMarker\.visible = true/.test(people));
ok('marker materials/geometry gone', !/markerIllMat|markerMood|markerJewelGeo/.test(people));
// Human body: smoother tapered cloth, articulated tapered limbs,
// shoulder mass, scarf+agal kept, no face parts added.
ok('robe smooth tapered cloth', /robeGeo = new THREE\.CylinderGeometry\(0\.2, 0\.3, 0\.68, 14\)/.test(people));
ok('dress smooth cloth', /dressConeGeo = new THREE\.CylinderGeometry\(0\.18, 0\.44, 1\.04, 14\)/.test(people));
ok('tapered articulated legs/arms', /legGeo = new THREE\.CylinderGeometry\(0\.07, 0\.045, 0\.56, 10\)/.test(people) &&
  /armGeo = new THREE\.CylinderGeometry\(0\.062, 0\.042, 0\.54, 10\)/.test(people));
ok('shoulder mass joins arm to torso', /shoulderGeo/.test(people) && /addPart\(this\.shoulderGeo/.test(people));
ok('scarf cover + agal kept, no eyes/nose/mouth parts',
  /scarfCoverGeo/.test(people) && /agalGeo/.test(people) &&
  !/addPart\(this\.eyeGeo|addPart\(this\.noseGeo|addPart\(this\.mouthGeo/.test(people));
// Human gait readable from afar: counter arm sway outward, hip roll,
// heel-toe leg phase offset, settle keeps rest pose.
ok('gait: arms sway outward in counterphase', /armL\.rotation\.z = -0\.09/.test(people) && /armR\.rotation\.z = 0\.09/.test(people));
ok('gait: hip roll + shoulder counter-roll', /hipRoll/.test(people) && /shoulderRoll/.test(people));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1255, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31255 ok ${pass}/${pass}`);
if (fail) process.exit(1);

// V3.607: illness jewel STILL unseen live daylight close-ups
// (Instinct V3.606, 2:57pm + 5:59pm game, 29 citizens, 13 sick
// stage-1, only house «!» visible) despite V3.598 mesh fixes.
// Headless probe: scene graph holds 13 visible jewels — the mesh
// path itself does not read live. The alert «!» sprites DO read
// live, so the jewel rides that proven sprite path: camera-facing,
// badge-sized, white-outlined, above the head.
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { TransportVisualsManager } from '../src/world3d/transportVisuals';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import type { TransportJob } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.607', parseFloat(GAME_VERSION.slice(1)) >= 3.607, GAME_VERSION);

const s = createFreshGameState(42);
const totalMonths = 20;
const sickCitizen = {
  ...s.citizens[0],
  illness: {
    diseaseId: 'heat_fever', contractedMonth: 18, stage: 1,
    monthsSick: 2, treatedMonths: 0, origin: 'environment',
  },
} as never;
const citizens = [sickCitizen, ...s.citizens.slice(1)] as never[];
const seaCoords = s.cubes
  .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));

type JewelLike = {
  isSprite?: boolean; visible: boolean; renderOrder: number;
  scale: { x: number; y: number };
  material: { depthTest: boolean; transparent?: boolean };
  parent: { position: { y: number } } | null;
};

// Town body.
{
  const mgr = new PeopleAgentsManager(null);
  mgr.sync(
    s.cubes, citizens.length, s.satisfaction,
    computeStaffing(s.cubes, citizens.length, citizens as never).staffedSlots,
    seaCoords, undefined, citizens as never, 14 * 3600, totalMonths,
    null, s.day, [], [], new Set(), []
  );
  for (let t = 0; t < 100; t++) mgr.update(0.1);
  let jewel: JewelLike | null = null;
  mgr.group.traverse((o) => {
    if (o.name === 'illnessJewel' && o.visible) jewel = o as never;
  });
  ok('town jewel exists visible', !!jewel);
  ok('town jewel is camera-facing sprite (proven «!» path)',
    jewel?.isSprite === true);
  ok('town jewel badge-sized scale >=1.4',
    (jewel?.scale.x ?? 0) >= 1.4, String(jewel?.scale.x));
  ok('town jewel depthTest off', jewel?.material.depthTest === false);
  ok('town jewel above head y>=3',
    (jewel?.parent?.position.y ?? 0) >= 3,
    String(jewel?.parent?.position.y));
}

// Carrier body.
{
  const palace = s.cubes.find((c) => c.themeId === 'palace')!;
  const other = s.cubes.find(
    (c) => c.owner === 'player' && c.id !== palace.id && !c.themeId
  )!;
  const job = {
    id: 1, resource: 'bread', amount: 2,
    fromKey: `${palace.id}:0`, toKey: `${other.id}:0`,
    fromCubeId: palace.id, toCubeId: other.id,
    departTick: 0, arriveTick: 10,
    carrierCitizenId: (sickCitizen as { id: number }).id, pathCells: 2,
  } as TransportJob;
  const tv = new TransportVisualsManager();
  tv.sync([job], s.cubes, 1, [], citizens as never, totalMonths, false, []);
  let jewel: JewelLike | null = null;
  tv.group.traverse((o) => {
    if (o.name === 'illnessJewel' && o.visible) jewel = o as never;
  });
  ok('carrier jewel sprite badge-sized',
    jewel?.isSprite === true && (jewel?.scale.x ?? 0) >= 1.4,
    `sprite=${jewel?.isSprite} scale=${jewel?.scale.x}`);
}

// Camp body.
{
  const campCube = s.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
  const mgr = new PeopleAgentsManager(null);
  mgr.sync(
    s.cubes, citizens.length, s.satisfaction,
    computeStaffing(s.cubes, citizens.length, citizens as never).staffedSlots,
    seaCoords,
    { cubeId: campCube.id, residentIds: [(sickCitizen as { id: number }).id] } as never,
    citizens as never, 14 * 3600, totalMonths,
    null, s.day, [], [], new Set(), []
  );
  let jewel: JewelLike | null = null;
  mgr.group.traverse((o) => {
    if (o.name === 'illnessJewel' && o.visible) jewel = o as never;
  });
  ok('camp jewel sprite badge-sized',
    jewel?.isSprite === true && (jewel?.scale.x ?? 0) >= 1.4,
    `sprite=${jewel?.isSprite} scale=${jewel?.scale.x}`);
}

console.log(fails ? `${fails} FAIL` : 'v3607 ok');
process.exit(fails ? 1 : 0);

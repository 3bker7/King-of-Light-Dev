// V3.598: illness jewel still unseen live daylight close-up
// (Instinct V3.567 + V3.594: 13 stage-1 sick, heat fever 2 months,
// no clinic). Headless probe: the town agent's marker exists, but
// (a) it is depth-tested, so a roof/body in front hides the status
// jewel at close zoom, and (b) two real bodies that ARE the citizen
// carry no jewel at all — the transport carrier (people layer
// excludes him, transport layer draws him) and the camp resident.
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
ok('version >=V3.598', parseFloat(GAME_VERSION.slice(1)) >= 3.598, GAME_VERSION);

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

// Town body: jewel present, unoccludable, big enough to read.
{
  const mgr = new PeopleAgentsManager(null);
  mgr.sync(
    s.cubes, citizens.length, s.satisfaction,
    computeStaffing(s.cubes, citizens.length, citizens as never).staffedSlots,
    seaCoords, undefined, citizens as never, 12 * 3600, totalMonths,
    null, s.day, [], [], new Set(), []
  );
  const agents = (mgr as never as { agents: Array<Record<string, never>> }).agents;
  const sick = agents.find((a) => a.citizenId === (sickCitizen as { id: number }).id) as
    | { statusMarker: { visible: boolean; children: Array<{ material: { depthTest: boolean }; renderOrder: number; scale: { x: number } }> } | null }
    | undefined;
  ok('town sick agent exists', !!sick);
  ok('town jewel visible right after sync (no update step needed)',
    !!sick?.statusMarker?.visible);
  const jewel = sick?.statusMarker?.children[0];
  ok('town jewel depthTest off (roof cannot hide it)',
    jewel?.material.depthTest === false);
  ok('town jewel renderOrder badge path', (jewel?.renderOrder ?? 0) >= 25); // V3.607 sprite
  ok('town jewel scale >=1.4 sprite', (jewel?.scale.x ?? 0) >= 1.4, String(jewel?.scale.x)); // V3.607
}

// Carrier body: the same sick citizen carrying a leg shows the jewel.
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
  let jewelFound = false;
  tv.group.traverse((o) => {
    if (o.name === 'illnessJewel' && o.visible) jewelFound = true;
  });
  ok('carrier sick citizen jewel visible', jewelFound);
  // Healthy carrier: no jewel (control).
  const healthy = { ...(sickCitizen as object), illness: null } as never;
  const tv2 = new TransportVisualsManager();
  tv2.sync([job], s.cubes, 1, [], [healthy, ...s.citizens.slice(1)] as never,
    totalMonths, false, []);
  let healthyJewel = false;
  tv2.group.traverse((o) => {
    if (o.name === 'illnessJewel' && o.visible) healthyJewel = true;
  });
  ok('healthy carrier no jewel (control)', !healthyJewel);
}

// Camp body: sick camp resident shows the jewel.
{
  const campCube = s.cubes.find(
    (c) => c.owner === 'player' && !c.themeId
  )!;
  const mgr = new PeopleAgentsManager(null);
  mgr.sync(
    s.cubes, citizens.length, s.satisfaction,
    computeStaffing(s.cubes, citizens.length, citizens as never).staffedSlots,
    seaCoords,
    { cubeId: campCube.id, residentIds: [(sickCitizen as { id: number }).id] } as never,
    citizens as never, 12 * 3600, totalMonths,
    null, s.day, [], [], new Set(), []
  );
  let jewelFound = false;
  mgr.group.traverse((o) => {
    if (o.name === 'illnessJewel' && o.visible) jewelFound = true;
  });
  ok('camp sick resident jewel visible', jewelFound);
}

console.log(fails ? `${fails} FAIL` : 'v3598 ok');
process.exit(fails ? 1 : 0);

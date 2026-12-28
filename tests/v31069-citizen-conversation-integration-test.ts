// V3.1069 — visible citizen-conversation integration guard
// (ChatGPT ruling on V3.1067). Pair formation already requires
// visible, outdoors, home/break state, distance 1.3–7 and a clear
// segment (peopleAgents updateConversations); the approach walks
// to speaking distance without entering buildings/water
// (stepConversation); ending restores spacing. The farm-spacing
// probe only proved >=2 conversations started and >=1 ended —
// never that a pair actually reached speaking distance, faced
// each other while talking, ended when a side vanished or went
// to work, or parted with no phantom pair left hanging. This
// guard drives the real PeopleAgentsManager update loop with two
// adults on open land and proves each of those, in order. The
// harness only holds the leisure state (stateTimer) the way a
// long break would; every conversation transition, step, facing
// and separation offset is the game's own code. No economy/
// Firebase change, no new player text.
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { CONVERSATION_SPEAKING_DISTANCE } from '../src/world3d/streetPathing';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const idAt = (row: number, col: number) => row * 12 + col;
const s = createFreshGameState(99);
// Open owned land with a few houses far from the meeting ground.
const houses = new Set([idAt(11, 10), idAt(11, 11), idAt(10, 11)]);
const cubes: Cube[] = s.cubes.map((c) => {
  const owned = c.row >= 5 && c.col >= 4;
  if (!owned) return c;
  if (houses.has(c.id)) {
    return { ...c, owner: 'player' as const, themeId: 'house' as const,
      secondThemeId: null, builtAt: 1, secondBuiltAt: null };
  }
  return { ...c, owner: 'player' as const, themeId: null, secondThemeId: null };
});
const citizens: Citizen[] = [30, 34, 28, 40, 26, 38].map((age, i) => ({
  ...s.citizens[i % s.citizens.length],
  id: i + 1, name: `مواطن ${i + 1}`,
  gender: i % 2 === 0 ? 'm' as const : 'f' as const,
  birthMonth: -age * 12, householdId: i + 1,
  homeCubeId: idAt(11, 10), spouseId: null, parentIds: null,
  jobCubeId: null, jobThemeId: null,
}));

const mgr = new PeopleAgentsManager(null);
const clock = 10 * 3600;
mgr.sync(cubes, citizens.length, 91,
  computeStaffing(cubes, citizens.length, citizens).staffedSlots,
  [], null, citizens, clock, 0, null, 1);
mgr.setDriveStateView({ citizens, cubes, warehouse: s.warehouse,
  population: citizens.length, totalMonths: 0, eternalRecord: s.eternalRecord });
mgr.setClockSeconds(clock);

type Agent = {
  id: number; role: string; state: string; stateTimer: number;
  x: number; z: number; sepX: number; sepZ: number;
  insideBuilding: boolean; millTarget: unknown;
  conversationPartnerId: number | null; conversationTimer: number;
  conversationCooldown: number;
  group: { visible: boolean; rotation: { y: number };
    position: { set: (x: number, y: number, z: number) => void } };
};
const priv = mgr as unknown as {
  agents: Agent[]; conversationCheckTimer: number;
  getConversationStats: () => { started: number; ended: number };
};
const adults = priv.agents.filter((a) => a.role !== 'child' && a.role !== 'police');
check('two adult agents exist to meet', adults.length >= 2,
  `agents=${priv.agents.length} adults=${adults.length}`);
const [a, b] = adults;
const ground = cellToWorldCenter(8, 8);
const DT = 1 / 30;

function stagePair(dist: number) {
  for (const o of priv.agents) {
    if (o !== a && o !== b) { o.group.visible = false; o.x = ground.x + 40; o.z = ground.z + 40; }
  }
  const place = (o: Agent, x: number) => {
    o.x = x; o.z = ground.z; o.sepX = 0; o.sepZ = 0;
    o.state = 'ON_BREAK'; o.stateTimer = 60;
    o.insideBuilding = false; o.group.visible = true;
    o.millTarget = null; o.conversationPartnerId = null;
    o.conversationTimer = 0; o.conversationCooldown = 0;
    o.group.rotation.y = 0;
    o.group.position.set(o.x, 0, o.z);
  };
  place(a, ground.x - dist / 2);
  place(b, ground.x + dist / 2);
  priv.conversationCheckTimer = 0;
}
const renderedDist = () => Math.hypot(
  (b.x + b.sepX) - (a.x + a.sepX), (b.z + b.sepZ) - (a.z + a.sepZ));
const facingDot = (o: Agent, p: Agent) => {
  const dx = p.x - o.x, dz = p.z - o.z;
  const d = Math.hypot(dx, dz) || 1;
  return (Math.sin(o.group.rotation.y) * dx + Math.cos(o.group.rotation.y) * dz) / d;
};
function tick(holdLeisure = true) {
  if (holdLeisure) { a.stateTimer = 60; b.stateTimer = 60; }
  mgr.update(DT);
}
// Form a pair: formation rolls 0.35 per 1s check; 90 checks make a
// miss astronomically unlikely, and the pair must be mutual.
function formPair(): boolean {
  for (let t = 0; t < 90 * 30; t++) {
    tick();
    if (a.conversationPartnerId === b.id && b.conversationPartnerId === a.id) return true;
    if (a.conversationPartnerId !== null || b.conversationPartnerId !== null) return false;
  }
  return false;
}

// --- 1. Approach to speaking distance + facing while talking ---
// Staged near the maximum formation distance (7u): the pair must
// still actually arrive and talk, not expire mid-approach.
stagePair(6.9);
const startedBefore = priv.getConversationStats().started;
check('pair forms mutually on open land', formPair(),
  `a->${a.conversationPartnerId} b->${b.conversationPartnerId}`);
check('started counter counts the pair',
  priv.getConversationStats().started === startedBefore + 1,
  JSON.stringify(priv.getConversationStats()));
let reachedAt = -1;
let minFacingA = 1, minFacingB = 1, talkSamples = 0;
for (let t = 0; t < 25 * 30; t++) {
  tick();
  if (a.conversationPartnerId !== b.id) break;
  if (talkSamples > 60) break;
  if (reachedAt < 0 && renderedDist() <= CONVERSATION_SPEAKING_DISTANCE + 0.08) {
    reachedAt = t * DT;
  }
  if (reachedAt >= 0) {
    talkSamples++;
    minFacingA = Math.min(minFacingA, facingDot(a, b));
    minFacingB = Math.min(minFacingB, facingDot(b, a));
  }
}
check('pair actually reaches speaking distance <=1.03u',
  reachedAt >= 0 && renderedDist() <= 1.03,
  `reachedAt=${reachedAt.toFixed(2)}s dist=${renderedDist().toFixed(3)}`);
check('both face each other while talking (dot>0.98)',
  talkSamples > 10 && minFacingA > 0.98 && minFacingB > 0.98,
  `samples=${talkSamples} minDotA=${minFacingA.toFixed(3)} minDotB=${minFacingB.toFixed(3)}`);
console.log(`  [conv] reached=${reachedAt.toFixed(2)}s dist=${renderedDist().toFixed(3)} minDot=${Math.min(minFacingA, minFacingB).toFixed(3)}`);

// --- 2. Ending when one side vanishes; spacing returns, no phantom ---
const endedBeforeVanish = priv.getConversationStats().ended;
b.group.visible = false;
tick();
check('vanishing partner ends the pair on both sides',
  a.conversationPartnerId === null && b.conversationPartnerId === null,
  `a->${a.conversationPartnerId} b->${b.conversationPartnerId}`);
check('ended counter counts the vanished pair once',
  priv.getConversationStats().ended === endedBeforeVanish + 1,
  JSON.stringify(priv.getConversationStats()));
b.group.visible = true;
// Cooldown must stop an instant re-pair while they part.
let rePaired = false;
for (let t = 0; t < 6 * 30; t++) {
  tick();
  if (a.conversationPartnerId !== null || b.conversationPartnerId !== null) rePaired = true;
}
check('no phantom pair hangs or instantly re-forms after ending', !rePaired,
  `a->${a.conversationPartnerId} b->${b.conversationPartnerId}`);
check('personal spacing returns after parting (rendered >1.3u)',
  renderedDist() > 1.3, `dist=${renderedDist().toFixed(3)}`);
console.log(`  [conv] after parting dist=${renderedDist().toFixed(3)}`);

// --- 3. Ending when one side starts work ---
stagePair(2.0);
check('second pair forms for the work-ending case', formPair(),
  `a->${a.conversationPartnerId} b->${b.conversationPartnerId}`);
// Let them close in, then b goes to work mid-conversation.
for (let t = 0; t < 3 * 30 && renderedDist() > 1.03; t++) tick();
const endedBeforeWork = priv.getConversationStats().ended;
b.state = 'WORKING';
tick();
check('starting work ends the pair on both sides',
  a.conversationPartnerId === null && b.conversationPartnerId === null,
  `a->${a.conversationPartnerId} b->${b.conversationPartnerId}`);
check('ended counter counts the work-ended pair once',
  priv.getConversationStats().ended === endedBeforeWork + 1,
  JSON.stringify(priv.getConversationStats()));
// Nobody is left pointing at a partner who does not point back.
const phantom = priv.agents.some((o) => {
  if (o.conversationPartnerId === null) return false;
  const p = priv.agents.find((q) => q.id === o.conversationPartnerId);
  return !p || p.conversationPartnerId !== o.id;
});
check('no agent anywhere holds a one-sided phantom pair', !phantom);

mgr.dispose();
check('boot stamp at least V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);

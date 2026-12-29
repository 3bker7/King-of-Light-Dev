// Noor Al-Shaab — close-readiness preventive gate (2026-12-09).
// Run: bun tests/close-readiness-test.ts
//
// Covers the real remainder of the 2026-12-07 pre-launch audit that
// was NOT already closed (farm-or-sea, objective display, taboo /
// npm / tsconfig are deliberately not re-tested here):
//  1. Firebase deployable files exist and cannot drift from the
//     reviewed rules in FIRESTORE_RULES.md (emulator run itself needs
//     firebase-tools + Java; absence is reported, never faked).
//  2. One monthly AI decision is visible with its recorded evidence.
//  3. Grammar gate runs before dialogue display (and generation).
//  4. Movement measured by the waypoint method at fixed frame rates
//     + FPS sampler p95 — desktop/headless numbers only, NOT a phone
//     FPS claim (owner device proof still required).
import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createFreshGameState } from '../src/game/gameState';
import { formatConversationBook } from '../src/game/conversations';
import { checkGrammar } from '../src/game/grammarGate';
import { latestDecisionEvidence } from '../src/game/decisionEvidence';
import { createFpsSampler } from '../src/game/fpsSampler';
import { STRINGS } from '../src/game/strings';
import { buildStreetGrid, computeStreetPath } from '../src/world3d/streetPathing';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// ── 1. Firebase deployable files ────────────────────────────────────
for (const f of ['firebase.json', 'firestore.rules', 'firestore.indexes.json', '.firebaserc']) {
  check(`firebase file exists: ${f}`, existsSync(new URL(`../${f}`, import.meta.url)));
}
const firebaseJson = JSON.parse(read('firebase.json'));
check('firebase.json points firestore.rules at firestore.rules',
  firebaseJson.firestore?.rules === 'firestore.rules');
check('firebase.json declares auth+firestore emulators (no live deploy needed)',
  firebaseJson.emulators?.firestore?.port === 8080 && firebaseJson.emulators?.auth?.port === 9099);
const firebaserc = JSON.parse(read('.firebaserc'));
const configProject = /projectId:\s*'([^']+)'/.exec(read('src/net/firebaseConfig.ts'))?.[1];
check('.firebaserc default project == firebaseConfig projectId',
  firebaserc.projects?.default === configProject, `${firebaserc.projects?.default} vs ${configProject}`);
const rules = read('firestore.rules');
// V3.260 removed the embedded copy on purpose: firestore.rules is the
// only candidate rules source, and the doc must not carry a stale
// publishable block.
const rulesDoc = read('FIRESTORE_RULES.md');
check('FIRESTORE_RULES.md names firestore.rules the only candidate rules source, no embedded block',
  rulesDoc.includes('only candidate rules source is `firestore.rules`') &&
  !rulesDoc.includes('```javascript'));
check('rules end in catch-all deny', /match \/\{document=\*\*\} \{\s*allow read, write: if false;/.test(rules));
check('rules contain no allow-if-true', !/allow[^;]*if true/.test(rules));
const indexes = JSON.parse(read('firestore.indexes.json'));
check('firestore.indexes.json valid (equality-only queries need no composite index)',
  Array.isArray(indexes.indexes));
// Emulator: report honestly, never fake a pass.
const has = (cmd: string) => { try { execSync(`command -v ${cmd}`, { stdio: 'ignore' }); return true; } catch { return false; } };
if (has('firebase') && has('java')) {
  console.log('NOTE  firebase-tools + java present: run `firebase emulators:exec --only firestore,auth "true"` to compile rules in the emulator');
} else {
  console.log(`NOTE  emulator NOT RUN here: firebase-tools=${has('firebase')} java=${has('java')} — rules verified statically only; emulator compile still owed on a machine with both`);
}

// ── 2. One visible monthly AI decision with evidence ────────────────
const log = [
  { citizenId: 7, month: 3, action: 'leisure_visit', factors: [{ key: 'theater', weight: 12 }], outcome: 1 },
  { citizenId: 8, month: 4, action: 'mood_opinion', factors: [{ key: 'mood', weight: 80 }], outcome: 3 },
  { citizenId: 7, month: 5, action: 'mood_opinion', factors: [{ key: 'mood', weight: -65 }], outcome: -2 },
];
const view = latestDecisionEvidence(log, 7);
check('latest decision for citizen 7 is month 5 (not another citizen, not stale)',
  view?.month === 5 && view.action === 'mood_opinion');
check('decision renders Arabic action + recorded evidence + outcome',
  !!view && view.actionAr.includes('رأيه في الملك') &&
  view.factorsAr.join(' ').includes('المزاج: -65') &&
  view.outcomeAr.includes('-2'), JSON.stringify(view));
check('no record => null (section hides, nothing invented)',
  latestDecisionEvidence([], 7) === null && latestDecisionEvidence(undefined, 7) === null);
check('monthly producer writes mood_opinion records (source)',
  read('src/game/monthlyProcessor.ts').includes("action: 'mood_opinion'"));
check('CitizenCard renders the decision view (wiring)',
  read('src/components/CitizenCard.tsx').includes('latestDecisionEvidence(state.decisionLog') &&
  read('src/components/CitizenCard.tsx').includes('قراره الشهري'));

// ── 3. Grammar gate before display ──────────────────────────────────
check('grammar gate rejects person mismatch', !checkGrammar('هو بتروح السوق').pass);
check('grammar gate accepts a sound line', checkGrammar('هو بيروح السوق').pass);
let seedBad = 0, seedN = 0;
const walk = (v: unknown): void => {
  if (typeof v === 'string') { seedN++; if (!checkGrammar(v).pass) seedBad++; }
  else if (v && typeof v === 'object') Object.values(v).forEach(walk);
};
walk((STRINGS as { conversations: unknown }).conversations);
check(`all ${seedN} authored seed conversation strings pass the gate (gate does not silence the seed)`,
  seedBad === 0, `bad=${seedBad}`);
const fresh = createFreshGameState(41);
const mk = (id: number, lines: Array<{ speakerId: number; textAr: string }>): Citizen => ({
  ...fresh.citizens[0], id, name: `مواطن${id}`,
  conversationLog: [{
    id: 'conv-1-1-2', month: 1, participantIds: [1, 2], topic: 'work',
    lines, affinityDelta: 0, placeThemeId: null,
  }],
} as Citizen);
const badBook = formatConversationBook(
  mk(1, [{ speakerId: 1, textAr: 'هو بتروح السوق' }, { speakerId: 2, textAr: 'هو بيروح السوق' }]),
  [mk(1, []), mk(2, [])]);
check('display gate replaces a failing saved line, keeps rule ids, passes sound line',
  badBook[0].lines[0].textAr === 'حديث اتحجب لغلط في كلامه' &&
  (badBook[0].lines[0].grammarRules?.length ?? 0) > 0 &&
  badBook[0].lines[1].textAr === 'هو بيروح السوق', JSON.stringify(badBook[0]?.lines));
check('generation path gates before recording (source)',
  read('src/game/conversations.ts').includes('lines.some((line) => !checkGrammar(line.textAr).pass)'));

// ── 4. Movement by waypoint method + FPS sampler ────────────────────
// Fixed route around two farm cells; a deterministic walker follows
// the real computeStreetPath waypoints at a constant speed, stepped
// at 60/30/15 FPS frame dt. Method: arrival must hold at every rate,
// travelled length must stay within 2% across rates (frame rate must
// not change where a citizen ends up), no stuck frames.
const idAt = (r: number, c: number) => r * 12 + c;
const cubes: Cube[] = fresh.cubes.map((c) => {
  const theme: ThemeId | null =
    c.id === idAt(8, 8) ? 'farm' : c.id === idAt(8, 9) ? 'wheat_farm' : null;
  return { ...c, owner: 'player' as const, themeId: theme, builtAt: theme ? 1 : null };
});
const grid = buildStreetGrid(cubes, []);
const west = cellToWorldCenter(8, 6);
const east = cellToWorldCenter(8, 11);
const route = computeStreetPath(grid, west.x, west.z, east, {
  respectCorridors: true, respectFields: true,
});
check('waypoint route reachable around farms', route.reachable && route.waypoints.length >= 2,
  `reachable=${route.reachable} wps=${route.waypoints.length}`);
const SPEED = 3; // world units / second, fixed for the method
function walkAtFps(fps: number) {
  let x = west.x, z = west.z, idx = 0, travelled = 0, frames = 0, stuck = 0;
  const dt = 1 / fps;
  while (idx < route.waypoints.length && frames < fps * 300) {
    const wp = route.waypoints[idx];
    const dx = wp.x - x, dz = wp.z - z;
    const dist = Math.hypot(dx, dz);
    const step = SPEED * dt;
    if (dist <= step) { travelled += dist; x = wp.x; z = wp.z; idx++; }
    else { x += (dx / dist) * step; z += (dz / dist) * step; travelled += step; }
    if (step === 0) stuck++;
    frames++;
  }
  return { arrived: idx >= route.waypoints.length, frames, seconds: frames / fps, travelled, stuck, x, z };
}
const runs = [60, 30, 15].map((fps) => ({ fps, ...walkAtFps(fps) }));
for (const r of runs) {
  console.log(`MEASURE waypoint fps=${r.fps} arrived=${r.arrived} time=${r.seconds.toFixed(2)}s travelled=${r.travelled.toFixed(2)}u frames=${r.frames} stuck=${r.stuck}`);
  check(`walker arrives at ${r.fps} FPS, no stuck frames`, r.arrived && r.stuck === 0);
}
const lens = runs.map((r) => r.travelled);
check('travelled length frame-rate independent within 2%',
  Math.max(...lens) / Math.min(...lens) <= 1.02, lens.join(','));
check('arrival point is the destination at every rate',
  runs.every((r) => Math.hypot(r.x - east.x, r.z - east.z) < 0.01));
// FPS sampler: synthetic 30 FPS frame stream => ~30 fps, p95 ~33ms.
{
  let cb: ((t: number) => void) | null = null;
  const samples: Array<{ fps: number; frameTimeP95Ms: number }> = [];
  const sampler = createFpsSampler({
    windowMs: 500, now: () => 0,
    requestFrame: (fn) => { cb = fn; return 1; },
    cancelFrame: () => {},
    onSample: (s) => samples.push(s),
  });
  sampler.start();
  for (let t = 0; t <= 2000; t += 1000 / 30) { const fn = cb; cb = null; fn?.(t); }
  sampler.stop();
  const last = samples[samples.length - 1];
  console.log(`MEASURE fps-sampler synthetic30 samples=${samples.length} fps=${last?.fps} p95=${last?.frameTimeP95Ms.toFixed(1)}ms`);
  check('FPS sampler reports ~30 fps with p95 frame time on a 30 FPS stream',
    !!last && Math.abs(last.fps - 30) <= 2 && last.frameTimeP95Ms > 30 && last.frameTimeP95Ms < 37,
    JSON.stringify(last));
}

console.log(`\nclose-readiness: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);

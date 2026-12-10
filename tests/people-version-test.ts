// Owner 2026-12-10 10:27: buildings visible on Redmi 13/Brave but
// «الناس مختفيه», and version must be a plain number like V1.1.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const guard = readFileSync('src/game/updateGuard.ts', 'utf8');
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');

let checks = 0;
const ok = (cond: boolean, msg: string) => { assert.ok(cond, msg); checks += 1; };

ok(/touchSafe/.test(people), 'people manager knows touchSafe');
ok(/MeshBasicMaterial/.test(people) && /basicPeopleMaterials/.test(people),
  'touch people use basic guaranteed-visible materials');
ok(/if \(!this\.touchSafe\) \{[\s\S]*mergeVertexColored\(/.test(people),
  'touch people skip vertex-colour merge');
ok(/new PeopleAgentsManager\(this\.blobShadowTexture, this\.coarsePointer\)/.test(engine),
  'engine passes coarse pointer to people');
ok(/basicPeopleMaterials/.test(engine), 'engine tints basic people by darkness');

ok(/export const GAME_VERSION = 'V[1-9]\d*\.\d+'/.test(guard), 'plain version defined');
ok(/GAME_VERSION/.test(entry) && !/إصدار \{getRunningBuildStamp/.test(entry),
  'loading shows plain version');
ok(/GAME_VERSION/.test(app) && !/إصدار \{getRunningBuildStamp/.test(app),
  'in-game shows plain version');
ok(/GAME_VERSION/.test(perf) && !/\{getRunningBuildStamp\(\) \?\? 'dev'\}/.test(perf),
  'settings shows plain version');
ok(/getRunningBuildStamp/.test(guard), 'bundle stamp kept internally for update guard');

console.log(`people-version ${checks}/${checks}`);

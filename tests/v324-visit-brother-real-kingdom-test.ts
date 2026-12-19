// V3.24 — live defect: brother Mohamed Nasr adjacent, visit still a
// simplified white castle. Root cause chain: shape lived only in the
// separate kingdomShapes collection (rules undeployed => silent deny),
// was fetched only within distance 2, was not published on first
// registration, and a brother on the older public build never
// published one. Fix: shape embedded in the worldKingdoms doc itself
// (readable in the same fetch, any distance), legacy collection as
// fallback fetched on visit for any uid, publish on registration and
// on building change, rules updated + deploy documented exactly.
// Run: bun tests/v324-visit-brother-real-kingdom-test.ts
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const map = read('src/net/worldMap.ts');
check('embedded shape parsed from worldKingdoms doc', /sanitizeKingdomShape\(raw\.shape\)/.test(map));
check('shape fetch not limited to distance 2', !/<= 2\)/.test(map));
check('explicit fetchKingdomShape(uid) for visit at any distance', /export async function fetchKingdomShape/.test(map));

const auth = read('src/net/worldAuth.ts');
check('registry payload embeds real shape', /shape: buildKingdomShape\(state\.cubes/.test(auth));
check('embedded write falls back without shape (undeployed rules never break registry)',
  /writeWorldKingdomDoc/.test(auth) && /delete .*\.shape|shape: _shape|omitShape/.test(auth));
check('shape published on first registration too', (auth.match(/requestVisitorPublish\(user\.uid, state/g) ?? []).length >= 2);

const app = read('src/App.tsx');
check('visit fetches shape then focuses + banner names buildings',
  /fetchKingdomShape\(kingdom\.uid\)/.test(app) && /shapeBuildingSummaryAr/.test(app));
check('own shape republished when buildings change', /requestVisitorPublish\(worldUser\.uid/.test(app));

const rules = read('firestore.rules');
check('rules allow embedded shape on worldKingdoms (create+update)',
  (rules.match(/'goldBand', 'updatedAt', 'shape'/g) ?? []).length >= 2);
check('rules keep kingdomShapes owner-write/signed-read', rules.includes('match /kingdomShapes/{uid}'));

const engine = read('src/world3d/WorldEngine.ts');
check('fallback is not the old white castle blocks', !engine.includes('wallMat'));
check('real shape rendered themed in place', engine.includes('n.shape?.cells') && engine.includes('createBuildingVisual'));

check('version V3.24', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.24'"));
check('deploy doc exact', read('docs/V3.24-visit-brother-real-kingdom.md').includes('Firebase Console'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

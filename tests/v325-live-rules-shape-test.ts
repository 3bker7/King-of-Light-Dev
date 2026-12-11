// V3.25 — live Firestore rules (published 2026-12-08) vs repo rules.
// Live worldKingdoms hasOnly: uid/nameAr/rulerName/wx/wy/reputation/
// population/provincesCount/goldBand/updatedAt (NO shape, NO
// kingdomShapes match) => embedded-shape writes are permission-denied
// and kingdomShapes writes silently denied. Repo firestore.rules
// additionally carries unpublished §16 silver-market changes, so it
// must NOT be published blind. Fix: client retries shape-free ONLY on
// permission-denied (registry never breaks, other errors surface),
// and docs/firestore-rules-live-plus-shape.rules = live rules + ONLY
// optional shape + kingdomShapes, safe to publish in Firebase Console.
// Run: bun tests/v325-live-rules-shape-test.ts
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const safe = read('docs/firestore-rules-live-plus-shape.rules');
check('safe candidate warns against blind repo-rules publish', safe.includes('Do NOT publish repo firestore.rules blind'));
check('safe candidate keeps live registry keys + optional shape (create+update)',
  (safe.match(/'goldBand', 'updatedAt', 'shape'/g) ?? []).length === 2);
check('shape strictly validated (keys/cells<=288/counts/updatedAt)',
  (safe.match(/shape\.keys\(\)\.hasOnly\(\['cells', 'counts', 'updatedAt'\]\)/g) ?? []).length === 2
  && (safe.match(/shape\.cells\.size\(\) <= 288/g) ?? []).length === 2);
check('kingdomShapes owner-write/signed-read, counts map checked',
  safe.includes('match /kingdomShapes/{uid}')
  && /kingdomShapes[\s\S]*?request\.resource\.data\.counts is map/.test(safe));
check('safe candidate has NO unpublished silver-market section', !safe.includes('isValidMarketUnitPriceSilver'));
check('safe candidate keeps live gold market price law', safe.includes('isValidMarketUnitPrice'));

const repo = read('firestore.rules');
check('repo rules shape validation matches safe candidate',
  (repo.match(/shape\.keys\(\)\.hasOnly\(\['cells', 'counts', 'updatedAt'\]\)/g) ?? []).length === 2);

const auth = read('src/net/worldAuth.ts');
check('shape-free retry ONLY on permission-denied', auth.includes("code.includes('permission-denied')") && auth.includes('throw err'));
check('embedded shape attempted after first registration', /writeWorldKingdomDoc\(kingdomRef, registered/.test(auth));
check('registry payload still embeds real shape', /shape: buildKingdomShape\(state\.cubes/.test(auth));

check('version V3.25', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.25'"));
check('doc names exact publish file', read('docs/V3.25-live-rules-shape.md').includes('firestore-rules-live-plus-shape.rules'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

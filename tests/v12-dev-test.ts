// V1.2 dev-only (owner 2026-12-10): signal tower at genesis, stable
// people roster (no sudden appear/disappear), role rebuild preserves
// visibility, automatic plain-version bump V1.2 -> V1.3 -> ...
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createInitialCubes } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let checks = 0;
const ok = (cond: boolean, msg: string) => { assert.ok(cond, msg); checks += 1; };

const cubes = createInitialCubes(1700000000000);
ok(cubes.filter((c) => c.themeId === 'signal_tower').length === 1,
  'exactly one signal tower at genesis');
ok(cubes[9 * 12 + 11].themeId === 'signal_tower' &&
   cubes[9 * 12 + 11].builtAt === 1700000000000,
  'signal tower ready at genesis cube 119');
ok(/^V[1-9]\d*\.\d+$/.test(GAME_VERSION), `plain version format (got ${GAME_VERSION})`);

ok(existsSync('scripts/bump-version.mjs'), 'auto version bump script exists');
if (existsSync('scripts/bump-version.mjs')) {
  const src = readFileSync('scripts/bump-version.mjs', 'utf8');
  ok(/nextVersion/.test(src) && /GAME_VERSION/.test(src),
    'bump script increments GAME_VERSION');
  const mod = await import('../scripts/bump-version.mjs');
  ok(mod.nextVersion('V1.2') === 'V1.3', 'V1.2 bumps to V1.3');
  ok(mod.nextVersion('V1.9') === 'V1.10', 'V1.9 bumps to V1.10');
}
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
ok(pkg.scripts?.['version:bump']?.includes('bump-version'),
  'npm run version:bump wired');

const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok(/existingCitizenIds/.test(people) && /preferExisting/.test(people),
  'roster claim prefers already-rendered citizens (no pop swap)');
ok(/built\.root\.visible = existing\.group\.visible/.test(people),
  'role/wardrobe rebuild preserves visibility (no sudden appear)');
ok(/ownFieldCubeId/.test(people) && /WORKING.*TO_WORK|TO_WORK.*WORKING/.test(people),
  'farm entry only for its working farmer');

console.log(`v12-dev ${checks}/${checks}`);

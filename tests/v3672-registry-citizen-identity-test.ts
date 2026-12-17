// V3.672 Instinct V3.665: search fixed 3/3 (V3.664), but the Civil
// Registry row نور الخباز still opened نور النوبي's card — the same
// registryId/agentId identity bug in the HudDetailsPanel path:
// onOpenCitizen passed the living-registry citizenId straight into
// selectedCitizenId, which the card flow resolves as a live AGENT
// id. Every citizen-card open path must resolve registry id ->
// agent id (handleSelectCitizenByRegistryId); the only raw setter
// left is the world tap, which already carries an agent id.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.672', parseFloat(GAME_VERSION.slice(1)) >= 3.672, GAME_VERSION);

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const at = app.indexOf('onOpenCitizen=');
ok('onOpenCitizen wired', at >= 0);
const block = app.slice(at, at + 520);
ok('registry resolves registry id to agent',
  block.includes('handleSelectCitizenByRegistryId(citizenId)'), block);
ok('registry never sets raw registry id as agent',
  !block.includes('setSelectedCitizenId(citizenId)'), block);
// No path anywhere sets a raw citizenId as the selected agent.
ok('no raw citizenId selection in App',
  !app.includes('setSelectedCitizenId(citizenId)'));
ok('no raw id selection in App', !app.includes('setSelectedCitizenId(id)'));
// Every non-null selection carries an agent id (world tap + resolver).
const setters = [...app.matchAll(/setSelectedCitizenId\(([^)]+)\)/g)]
  .map((m) => m[1]).filter((a) => a !== 'null');
ok('all selections are agent ids',
  setters.length > 0 && setters.every((a) => a === 'agentId'),
  setters.join(','));
// Search and Inspector/family paths stay on the resolver.
const searchAt = app.indexOf('onSearchCitizen=');
ok('search still resolves', app.slice(searchAt, searchAt + 420)
  .includes('handleSelectCitizenByRegistryId'));
ok('inspector still resolves',
  app.includes('onSelectCitizen={handleSelectCitizenByRegistryId}'));

console.log(fails ? `${fails} FAIL` : 'v3672 registry ok');
process.exit(fails ? 1 : 0);

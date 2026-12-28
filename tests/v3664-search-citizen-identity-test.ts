// V3.664 Instinct V3.650: dynamic search citizen result opened a
// different citizen's card (نور الخباز→نور النوبي x3, فارس
// الخطيب→خالد المغربي, بدر الملاح→سلمى الراعي) though the result
// row and elementFromPoint were correct. Root: search passed the
// living-registry citizenId straight into selectedCitizenId, which
// the card flow resolves as a live AGENT id (getAgentInfo) — two
// id namespaces. Family navigation already resolves registry id
// -> agent id (handleSelectCitizenByRegistryId); search must too.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
// V3.2785 neighbour heal: parseFloat reads V3.2785 as 3.2785.
ok('version >=V3.664', Number(GAME_VERSION.replace('V3.', '')) >= 664, GAME_VERSION);

// Result row identity is the registry id, by name.
const citizens = [
  { id: 41, name: 'نور الخباز', jobAr: 'خباز' },
  { id: 7, name: 'نور النوبي' },
  { id: 23, name: 'فارس الخطيب', jobAr: 'نساج' },
  { id: 9, name: 'خالد المغربي' },
];
const r = searchEverything('نور الخباز', 12, { citizens });
const hit = r.find((x) => x.kind === 'citizen');
ok('search hit is نور الخباز id 41', hit?.kind === 'citizen' && hit.citizenId === 41, JSON.stringify(hit));

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const at = app.indexOf('onSearchCitizen=');
ok('onSearchCitizen wired', at >= 0);
const block = app.slice(at, at + 900); // V3.2785: comments lengthened
ok('search resolves registry id to agent', block.includes('handleSelectCitizenByRegistryId'), block);
ok('search never sets raw registry id as agent', !block.includes('setSelectedCitizenId(id)'), block);
// The resolver itself goes through getAgentIdForCitizen.
const resAt = app.indexOf('const handleSelectCitizenByRegistryId');
const resBlock = app.slice(resAt, resAt + 320);
ok('resolver uses getAgentIdForCitizen', resBlock.includes('getAgentIdForCitizen(citizenId)'), resBlock);

ok('row key is citizen identity', hit !== undefined && searchResultKey(hit) === 'citizen-41');
const dock = readFileSync(new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');
ok('dock keys rows by identity', dock.includes('key={searchResultKey(r)}'));
ok('dock has no index key', !dock.includes('key={`${r.kind}-${i}`}'));

console.log(fails ? `${fails} FAIL` : 'v3664 search ok');
if (fails) process.exit(1);

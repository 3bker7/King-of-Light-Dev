// V3.1054 — citizen file for a non-visible citizen (search + hotel).
// Defect (ChatGPT audit): search indexes every registry citizen and
// the hotel lists tenants by citizenId, but App resolved the id to
// a live agent only; past the 36 visible bodies agentId is null and
// the promised «مواطن — يفتح ملفه» press opened nothing. Law now:
// live agent when he is visible, his own registry file when he is
// not, never another citizen's file, never a file for the absent.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { searchEverything } from '../src/game/globalSearch';
import { hotelTenantsView } from '../src/game/hotelView';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
check('version V3.1054', Number(GAME_VERSION.replace('V3.','')) >= 1054, GAME_VERSION);

const citizen = (id: number, name: string, extra: Partial<Citizen> = {}): Citizen => ({
  id, name, gender: 'm', birthMonth: -360, householdId: id, homeCubeId: null,
  spouseId: null, parentIds: null, jobCubeId: null, jobThemeId: null,
  wealth: 0,
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  traits: { generosity: 50, sociability: 50, ambition: 50, honesty: 50, religiosity: 50 },
  memories: [], opinionOfKing: 0, needHistory7: [], preferredVenueCubeId: null,
  cvFiled: false, housingRequestMonth: null, ...extra,
} as Citizen);
const owner = citizen(42, 'صاحب الملف');
const other = citizen(99, 'مواطن تاني');
const citizens = [owner, other];
const liveInfo = (citizenId: number, name: string) => ({
  id: 7, citizenId, name, role: 'man' as const, roleLabelAr: 'مواطن',
  destinationAr: 'في بيته يستريح', moodAr: 'عادي', moodTone: 'neutral' as const,
  workThemeId: null, prayerStatus: null, x: 0, z: 0,
});

const mod = await import('../src/game/citizenFile').catch(() => null);
check('citizenFile resolver exists', mod !== null);
if (mod) {
  const { resolveCitizenFile } = mod;
  // Visible: his live agent file, unchanged path.
  const vis = resolveCitizenFile({
    citizenId: 42, citizens, totalMonths: 0,
    agentId: 7, agentInfo: liveInfo(42, 'صاحب الملف'),
  });
  check('visible citizen opens his own live file',
    vis?.kind === 'agent' && vis.agentId === 7 && vis.info.citizenId === 42,
    JSON.stringify(vis));
  // Non-visible (past the 36 cap): his own registry file.
  const hid = resolveCitizenFile({
    citizenId: 42, citizens, totalMonths: 0, agentId: null, agentInfo: null,
  });
  check('non-visible citizen opens his own registry file',
    hid?.kind === 'registry' && hid.citizenId === 42 &&
    hid.info.citizenId === 42 && hid.info.name === 'صاحب الملف',
    JSON.stringify(hid));
  check('registry file invents no live body',
    hid?.kind === 'registry' && hid.info.liveAgent === false);
  // citizenId/agentId mismatch: never the other citizen's file.
  const mis = resolveCitizenFile({
    citizenId: 42, citizens, totalMonths: 0,
    agentId: 7, agentInfo: liveInfo(99, 'مواطن تاني'),
  });
  check('mismatched agent never opens another file',
    mis?.kind === 'registry' && mis.info.citizenId === 42 &&
    mis.info.name === 'صاحب الملف', JSON.stringify(mis));
  // Absent from the registry: no fake file, even with a live body.
  const gone = resolveCitizenFile({
    citizenId: 123, citizens, totalMonths: 0,
    agentId: 7, agentInfo: liveInfo(99, 'مواطن تاني'),
  });
  check('absent citizen opens no file', gone === null, JSON.stringify(gone));
}

// Search reaches the non-visible citizen and closes over his file.
const hit = searchEverything('صاحب الملف', 12, { citizens })
  .find((r) => r.kind === 'citizen');
check('search finds registry citizen by name',
  hit?.kind === 'citizen' && hit.citizenId === 42, JSON.stringify(hit));
const app = src('src/App.tsx');
const searchAt = app.indexOf('onSearchCitizen=');
const searchBlock = app.slice(searchAt, searchAt + 700);
check('search press closes search and opens the file',
  searchBlock.includes('setSearchPanelOpen(false)') &&
  searchBlock.includes('handleSelectCitizenByRegistryId'), searchBlock);
const dock = src('src/components/BuildDock.tsx');
check('dock closes search before the citizen press lands',
  dock.indexOf('setSearchOpen(false);') >= 0 &&
  dock.indexOf('setSearchOpen(false);') < dock.indexOf('onSearchCitizen?.(r.citizenId)'));
// One handler serves search, hotel, family and registry rows.
const handlerAt = app.indexOf('const handleSelectCitizenByRegistryId');
const handler = app.slice(handlerAt, handlerAt + 900);
check('handler resolves through citizenFile, not agent-only',
  handler.includes('resolveCitizenFile') &&
  handler.includes('setSelectedRegistryCitizenId'), handler);
check('inspector citizen press uses the same handler',
  app.includes('onSelectCitizen={handleSelectCitizenByRegistryId}'));
const inspector = src('src/components/Inspector.tsx');
check('hotel tenant press passes his citizenId',
  inspector.includes('onSelectCitizen(t.citizenId)'));

// Hotel count/names/zero unchanged by the slice.
const hotelState = {
  citizens: [
    citizen(42, 'صاحب الملف', { hotelCubeId: 5 }),
    citizen(99, 'مواطن تاني', { hotelCubeId: 5 }),
    citizen(7, 'ساكن بيت', { hotelCubeId: 5, homeCubeId: 9 }),
    // V3.1360: tenants list only under a staffed hotel (crew of 3).
    citizen(201, 'طاقم', { cvFiled: true }),
    citizen(202, 'طاقم', { cvFiled: true }),
    citizen(203, 'طاقم', { cvFiled: true }),
  ],
  hotelGuests: [],
  cubes: [
    { id: 5, owner: 'player', themeId: 'hotel', secondThemeId: null },
    { id: 9, owner: 'player', themeId: 'house', secondThemeId: null },
  ],
} as unknown as GameState;
const view = hotelTenantsView(hotelState, 5);
check('hotel count and names unchanged',
  view.count === 2 && view.tenants.map((t) => t.name).join(',') === 'صاحب الملف,مواطن تاني',
  JSON.stringify(view));
check('hotel zero stays zero',
  hotelTenantsView(hotelState, 6).count === 0 &&
  inspector.includes('مفيش مستأجرين ساكنين هنا دلوقتي — صفر.'));

// No follow promise for a body that is not on screen.
const card = src('src/components/CitizenCard.tsx');
check('follow button hidden without a live body',
  card.includes('citizen.liveAgent !== false'));

console.log(`\nv31054 citizen-file-nonvisible: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

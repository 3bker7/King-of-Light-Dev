// V3.624 — monthly bought-need ability effects read the raw job
// record: a worker seated in a degraded stopped workplace
// (produces nothing, paid no wage, walks to no shift —
// V3.552/V3.621), a demolished workplace, or a degraded second
// slot still gained work-linked ability points (protein muscles,
// dates work energy, steel tools) and read as employed for the
// mobility effect, although he does no work at all. Same law as
// workingCitizenIds (V3.611). Standing controls keep every gain;
// non-work effects (social, warmth) are untouched.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { applyMonthlyInstitutions } from '../src/game/institutions';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.624', parseFloat(GAME_VERSION.slice(1)) >= 3.624, GAME_VERSION);

const base: any = createFreshGameState();
const TM = base.totalMonths;
const cubeId = base.cubes[0].id;
const worker = (effectKind: string, patch: any = {}): any => ({
  ...base.citizens[0],
  birthMonth: TM - 30,
  jobCubeId: cubeId,
  jobSlot: 0,
  jobThemeId: 'quarry',
  employerId: null,
  needComfortMonth: TM,
  needComfortPoints: 4,
  needEffectKind: effectKind,
  attrs: { ...base.citizens[0].attrs, physical: 50, professional: 50 },
  ...patch,
});
const cubesWith = (cubePatch: any): any[] =>
  base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', themeId: 'quarry', secondThemeId: undefined, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : { ...c, themeId: undefined, secondThemeId: undefined });
const after = (cubePatch: any, citizen: any): any =>
  applyMonthlyInstitutions([citizen], cubesWith(cubePatch), TM)[0];

// Protein muscles: physical +1 only for a citizen actually working.
ok('degraded workplace: no protein muscles gain',
  after({ degraded: true }, worker('protein_muscles')).attrs.physical === 50);
ok('degraded second-slot workplace: no protein muscles gain',
  after({ themeId: 'house', secondThemeId: 'quarry', degraded: true },
    worker('protein_muscles', { jobSlot: 1 })).attrs.physical === 50);
ok('demolished workplace: no protein muscles gain',
  after({ themeId: undefined }, worker('protein_muscles')).attrs.physical === 50);
ok('standing workplace: protein muscles gain kept',
  after({}, worker('protein_muscles')).attrs.physical === 51);
ok('standing second-slot workplace: protein muscles gain kept',
  after({ themeId: 'house', secondThemeId: 'quarry' },
    worker('protein_muscles', { jobSlot: 1 })).attrs.physical === 51);

// Dates work energy + steel tools: professional +1 only when working.
ok('degraded workplace: no work-energy professional gain',
  after({ degraded: true }, worker('work_energy')).attrs.professional === 50);
ok('standing workplace: work-energy professional gain kept',
  after({}, worker('work_energy')).attrs.professional === 51);
ok('degraded workplace: no production-tools professional gain',
  after({ degraded: true }, worker('production_tools')).attrs.professional === 50);
ok('standing workplace: production-tools professional gain kept',
  after({}, worker('production_tools')).attrs.professional === 51);

// Mobility: employed reads professional, jobless reads physical —
// a stopped workplace must read jobless (physical), not employed.
const mobDegraded = after({ degraded: true }, worker('mobility'));
ok('degraded workplace: mobility gains physical like jobless',
  mobDegraded.attrs.physical === 51 && mobDegraded.attrs.professional === 50,
  `${mobDegraded.attrs.physical}/${mobDegraded.attrs.professional}`);
const mobStanding = after({}, worker('mobility'));
ok('standing workplace: mobility gains professional like employed',
  mobStanding.attrs.professional === 51 && mobStanding.attrs.physical === 50,
  `${mobStanding.attrs.physical}/${mobStanding.attrs.professional}`);

console.log(fails ? `${fails} FAIL` : 'v3624 ok');
process.exit(fails ? 1 : 0);

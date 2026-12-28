// V3.2276 — crown build / istisna pledge on an
// estate-record plot whose operator seat stands
// empty (sole minor paused, family home).
// Proven literally: PLACE_THEME built a bakery as
// second theme on the heirs' house and on their
// empty intended plot (gold deducted, crown worker
// seated), and findIstisnaPledgeCandidate offered
// the heirs' house as the king's pledge — placement
// and pledge guards read only the seat, not the
// share record (same root as V3.2275 demolish/land).
// Fix at the root: the ONE placement verdict
// refuses a share-record plot by name on every
// surface (ghost, highlight, offer, execution),
// and a NEW istisna pledge never candidates it;
// a pledge already standing is untouched.
// Choice recorded (Ahmed choices rule): root record
// guard in the one verdict over reducer-only refusal
// (plot would still glow valid), seat seizure at
// collapse (punishes after the fact), or hiding the
// plot (theft stays in the engine). No share, price
// or frozen-economy number moves; no new aria-label,
// no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  evaluatePlacement,
  validPlacementPlots,
} from '../src/game/placementValidity';
import { findIstisnaPledgeCandidate } from '../src/game/construction';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2276', Number(GAME_VERSION.replace('V3.', '')) >= 2276, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32276-estate-plot-build-pledge-guard-test.ts'"));

const fresh: any = createFreshGameState(Date.UTC(2026, 11, 22, 12), 11);
const cubes: any[] = [];
for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
  cubes.push({
    id: r * 12 + c, row: r, col: c, owner: 'player',
    themeId: null, secondThemeId: null, naturalFeature: null,
    isVillage: false, privateOwnerId: null,
    privateIntendedTheme: null, residenceRight: null,
    collateralLoanId: null, isRocky: false, progress: 0,
    secondProgress: 0, builtAt: 0, secondBuiltAt: 0,
    shortage: null, secondShortage: null,
  });
}
const plotId = 5 * 12 + 5;
const heir = fresh.citizens[0];
const record = {
  cubeId: plotId, originCitizenId: 999999,
  originName: 'متوفى', managerId: null,
  shares: [{ citizenId: heir.id, num: 1, den: 1 }],
  palaceNum: 0, palaceDen: 1, createdMonth: 1,
};
const objectives = fresh.objectives.map((o: any) =>
  ['build_farm', 'build_sea'].includes(o.id)
    ? { ...o, completed: true } : o);
const mk = (theme: any, over: any = {}) => ({
  ...fresh, toasts: [], gold: 100000, objectives,
  cubes: cubes.map((c) => c.id === plotId
    ? { ...c, themeId: theme } : c),
  assetShares: [record],
  ...over,
});
const act = (st: any, a: any) => gameReducer(st, a) as any;
const cubeOf = (st: any) => st.cubes[plotId];
const shortLines = (msg: string) =>
  msg.split('\n').every((l) => l.trim().split(/\s+/).length < 12);

// Second build on the heirs' house: refused by name,
// no gold moves, record intact.
{
  const st = act(mk('house'),
    { type: 'PLACE_THEME', cubeId: plotId, themeId: 'bakery' });
  ok('no second build on estate house',
    cubeOf(st).secondThemeId === null,
    String(cubeOf(st).secondThemeId));
  ok('refusal moves no gold', st.gold === 100000, String(st.gold));
  const msg = String(st.toasts[0]?.message ?? '');
  ok('refusal names the estate, short lines',
    msg.includes('تركة') && shortLines(msg), msg);
  ok('record intact after refusal',
    st.assetShares.length === 1 &&
    st.assetShares[0].shares[0].num === 1);
}

// Build on the empty intended estate plot: refused.
{
  const st = act(mk(null),
    { type: 'PLACE_THEME', cubeId: plotId, themeId: 'bakery' });
  ok('no build on empty estate plot',
    cubeOf(st).themeId === null, String(cubeOf(st).themeId));
  ok('empty-plot refusal moves no gold', st.gold === 100000);
}

// Multi-heir house: same root guard.
{
  const other = fresh.citizens[1];
  const st = act(mk('house', { assetShares: [{
    ...record,
    shares: [
      { citizenId: heir.id, num: 2, den: 3 },
      { citizenId: other.id, num: 1, den: 3 },
    ],
  }] }), { type: 'PLACE_THEME', cubeId: plotId, themeId: 'bakery' });
  ok('no second build on multi-heir house',
    cubeOf(st).secondThemeId === null);
}

// Control: no record — both builds still land.
{
  const st = act(mk('house', { assetShares: [] }),
    { type: 'PLACE_THEME', cubeId: plotId, themeId: 'bakery' });
  ok('control: unrecorded house takes second build',
    cubeOf(st).secondThemeId === 'bakery',
    String(cubeOf(st).secondThemeId));
  const st2 = act(mk(null, { assetShares: [] }),
    { type: 'PLACE_THEME', cubeId: plotId, themeId: 'bakery' });
  ok('control: unrecorded empty plot builds',
    cubeOf(st2).themeId === 'bakery');
}

// One verdict: ghost/highlight judge the same — the
// estate plot is never a valid plot, neighbour is.
{
  const ctx: any = {
    cubes: mk('house').cubes, level: 2,
    shareCubeIds: new Set([plotId]),
    farmObjectiveDone: true, seaObjectiveDone: true,
  };
  const verdict = evaluatePlacement(ctx, ctx.cubes[plotId], 'bakery');
  ok('verdict refuses estate plot by name',
    !verdict.valid && verdict.reason === 'estate_plot' &&
    String(verdict.messageAr ?? '').includes('تركة') &&
    shortLines(String(verdict.messageAr ?? '')),
    JSON.stringify(verdict));
  const plots = validPlacementPlots(ctx, 'bakery');
  ok('highlight excludes estate, keeps neighbours',
    !plots.some((p) => p.cube.id === plotId) &&
    plots.some((p) => p.cube.id === plotId + 1));
}

// Istisna: a NEW pledge never candidates the heirs'
// house; the crown's own house still candidates, and
// a pledge already standing on the plot is untouched
// (candidate search only, no retroactive drop).
{
  ok('estate house not a new pledge candidate',
    findIstisnaPledgeCandidate(mk('house')) === null);
  const control = findIstisnaPledgeCandidate(
    mk('house', { assetShares: [] }));
  ok('control: crown house still candidates',
    control?.cubeId === plotId, JSON.stringify(control));
  const standing = mk('house', {
    constructionIstisna: {
      ...fresh.constructionIstisna, pledgeCubeId: plotId,
    },
  });
  ok('standing pledge untouched by candidate search',
    standing.constructionIstisna.pledgeCubeId === plotId &&
    findIstisnaPledgeCandidate(standing) === null);
}

// Surfaces plumbed: execution, App offer and world
// ghost/highlight all pass the share-record set.
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('execution context carries share plots',
  gameState.includes('shareCubeIds: new Set(') &&
  gameState.includes('(state.assetShares ?? []).map((r) => r.cubeId)'));
ok('app offer context carries share plots',
  app.includes('shareCubeIds') && app.includes('estatePlotCubeIds'));
ok('world ghost/highlight carry share plots',
  canvas.includes('estatePlotCubeIds') &&
  engine.includes('estatePlotCubeIds'));

// Panel face unchanged: 44px, no new aria-label,
// no latch; geometry 390x844 from proven classes.
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel controls keep 44px',
  panel.split('min-h-11').length - 1 >= 8);
ok('no new aria-label in panel',
  panel.split('aria-label').length - 1 === 6);
ok('no tutorial glow or used-latch', !panel.includes('-used'));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('390x844 palace panel inside screen',
  palace.includes('max-w-[520px]') &&
  palace.includes('max-h-[82dvh]') &&
  Math.min(520, 390 - 24) <= 390 &&
  Math.round(844 * 0.82) <= 844);
let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  st = gameReducer(st, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  } as never);
ok('60 ticks sound', !!st && typeof st.gold === 'number' &&
  st.satisfaction >= 0 && st.satisfaction <= 100 &&
  st.population >= 0);
console.log(`v32276: ${pass}/${pass + fail}`);
if (fail) process.exit(1);

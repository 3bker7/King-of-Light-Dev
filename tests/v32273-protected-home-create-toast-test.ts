// V3.2273 — create-offer toast on a protected home:
// the panel face was fixed in V3.2271 (partners only
// while the residence right stands), but the toast
// that confirms creating the offer still said only
// «للورثة الشركاء / حق الشفعة حتى نهاية الشهر» —
// implying the sale opens to outsiders once the
// month ends, while acceptShareOffer refuses a
// non-co-heir for as long as the right stands.
// Fix: the create toast mirrors the accept law —
// protected home names the standing partners-only
// bound instead of the shuf'a month. Choice recorded
// (Ahmed choices rule): mirror the existing law on
// the toast over weakening the residence-right
// protection or hiding the offer; wording follows
// the panel line. No share, price or frozen-economy
// number moves; no new aria-label, no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2273', Number(GAME_VERSION.replace('V3.', '')) >= 2273, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32273-protected-home-create-toast-test.ts'"));

const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const T = Date.UTC(2026, 11, 22, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const citizens = fresh.citizens.slice(0, 2).map((c: any, i: number) => ({
  ...c,
  name: i ? 'بائع النصيب' : 'شريك وريث',
  birthMonth: fresh.totalMonths - 360,
  wealth: 20,
  wageSilver: 0,
}));
const partner = citizens[0];
const seller = citizens[1];
const baseCube = fresh.cubes.find((c: any) => c.themeId === 'shop')
  ?? fresh.cubes[20];
const mkState = (cube: any) => ({
  ...fresh,
  toasts: [],
  citizens,
  cubes: fresh.cubes.map((c: any) => (c.id === cube.id ? cube : c)),
  assetShares: [{
    cubeId: cube.id,
    originCitizenId: 999,
    managerId: seller.id,
    shares: [
      { citizenId: partner.id, num: 1, den: 2 },
      { citizenId: seller.id, num: 1, den: 2 },
    ],
    palaceNum: 0,
    palaceDen: 1,
    createdMonth: 0,
  }],
  shareOffers: [],
});
const create = (st: any, cubeId: number) => gameReducer(st, {
  type: 'CREATE_SHARE_OFFER', sellerId: seller.id, cubeId,
  num: 1, den: 4, priceSilver: 1000,
} as never) as any;
const successToast = (st: any) =>
  st.toasts.find((t: any) => t.kind === 'action-success')?.message ?? '';

// Protected home: toast names the standing bound,
// never the shuf'a month alone.
const homeCube = {
  ...baseCube, themeId: 'house', secondThemeId: null,
  residenceRight: {
    deceasedId: 999, widowId: partner.id, minorIds: [],
    sinceMonth: 0,
  },
};
const home = create(mkState(homeCube), homeCube.id);
ok('protected offer recorded', home.shareOffers.length === 1);
const homeToast = successToast(home);
ok('protected toast names residence right',
  homeToast.includes('بيت محمي بحق سكنى'), homeToast);
ok('protected toast names standing partners-only bound',
  homeToast.includes('البيع للشركاء فقط ما دام الحق قائمًا'),
  homeToast);
ok('protected toast drops shufa-month implication',
  !homeToast.includes('حق الشفعة حتى نهاية الشهر'), homeToast);
ok('protected toast lines under 12 words',
  homeToast.split('\n').every((l: string) => words(l) < 12),
  homeToast);
ok('protected offer share and price exact, no money moved',
  home.shareOffers[0]?.num === 1 && home.shareOffers[0]?.den === 4 &&
  home.shareOffers[0]?.priceSilver === 1000 &&
  home.citizens.every((c: any) => c.wealth === 20));

// Plain asset: shuf'a toast unchanged, no protected line.
const plainCube = {
  ...baseCube, themeId: 'shop', secondThemeId: null,
  residenceRight: undefined,
};
const plain = create(mkState(plainCube), plainCube.id);
const plainToast = successToast(plain);
ok('plain offer recorded with shufa toast',
  plain.shareOffers.length === 1 &&
  plainToast.includes('حق الشفعة حتى نهاية الشهر'), plainToast);
ok('plain toast has no protected line',
  !plainToast.includes('بيت محمي'), plainToast);
ok('plain toast lines under 12 words',
  plainToast.split('\n').every((l: string) => words(l) < 12),
  plainToast);

// Panel face unchanged: no new aria-label (tutorial
// glow safe), controls keep 44px, no used-latch.
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel controls keep 44px',
  panel.split('min-h-11').length - 1 >= 8);
ok('no new aria-label in panel',
  panel.split('aria-label').length - 1 === 6);
ok('no tutorial glow or used-latch', !panel.includes('-used'));
// Geometry 390x844 from proven classes (not live
// DOM): palace panel max-w-[520px] inside 366,
// max-h-[82dvh] = 692 of 844.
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
console.log(`v32273: ${pass}/${pass + fail}`);
if (fail) process.exit(1);

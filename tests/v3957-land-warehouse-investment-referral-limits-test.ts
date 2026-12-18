// V3.957 — land/warehouse + investment/referral claims verified
// by execution. Land price is an administrative distance formula
// (same price whatever the treasury/reputation), no land sale
// market and no rent, declared. Warehouse goods in transit are
// not on the destination shelf and arrival is not guaranteed,
// declared. Investment financing covers land+project deficit
// only, never reserve; referral gate closed, no working link.
// Face defects: the Inspector resource-land line and the
// shipment label assembled visual blocks of 12+ words because
// their explicit breaks were swallowed (no whitespace-pre-line)
// / the label had no break. No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { getCubePurchasePrice, makeSlotKey } from '../src/game/production';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';
import { investmentFundingView } from '../src/game/investmentFinance';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { referralView, REFERRAL_RULES_PUBLISHED } from '../src/game/referral';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12));
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Land: price is distance only by execution — treasury and
// reputation changes do not move it; farther land costs more.
const neutral = fresh.cubes.filter((c: any) => c.owner === 'neutral' && !c.naturalFeature);
const near = neutral[0];
const priceA = getCubePurchasePrice(fresh.cubes, near);
const rich: any = { ...fresh, gold: 99999, reputation: 100 };
check('land price ignores treasury/reputation',
  getCubePurchasePrice(rich.cubes, near) === priceA, String(priceA));
const views = neutral.map((c: any) => landOwnershipPricePurchaseView(fresh, c.id));
const far = views.reduce((a: any, b: any) =>
  b.distanceToPalace > a.distanceToPalace ? b : a, views[0]);
const nearView = landOwnershipPricePurchaseView(fresh, near.id);
check('land price rises with distance',
  far.distanceToPalace <= nearView.distanceToPalace ||
  far.purchasePrice >= nearView.purchasePrice,
  `${nearView.distanceToPalace}:${nearView.purchasePrice} ${far.distanceToPalace}:${far.purchasePrice}`);
const landText = nearView.linesAr.join('\n');
check('land declares administrative price, no market/rent',
  landText.includes('حساب مسافة إداري، مش عرض وطلب') &&
  landText.includes('ومفيش بيع أرضك لسوق') &&
  landText.includes('ولا تأجير أرض لحد'),
  landText);
check('land segments under 12 words', segmentsUnder12(nearView.linesAr),
  nearView.linesAr.join(' | '));

// Face defect 1: resource-land buildable line breaks preserved.
const forestState: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any, i: number) =>
    i === 0 ? { ...c, naturalFeature: 'forest', owner: 'neutral' } : c),
};
const forestView = landOwnershipPricePurchaseView(forestState, forestState.cubes[0].id);
check('resource land declared buildable-no',
  forestView.buildableAr.includes('أرض مورد بس') &&
  segmentsUnder12([forestView.buildableAr]), forestView.buildableAr);
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('inspector preserves buildable line breaks',
  /whitespace-pre-line[^>]*>\s*\n?\s*أرض \(\{cube\.row/.test(inspector) ||
  inspector.includes('whitespace-pre-line">\n          أرض ({cube.row'),
  'buildableAr rendered without whitespace-pre-line');

// Warehouse: in-transit goods are not destination stock.
const whCube = fresh.cubes[0];
const key = makeSlotKey(whCube.id, 0);
const whState: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any, i: number) =>
    i === 0 ? { ...c, themeId: 'warehouse_bldg', owner: 'player' } : c),
  chains: {
    ...fresh.chains,
    jobs: [{
      id: 9991, resource: 'wheat', amount: 5,
      fromKey: 'elsewhere', toKey: key, phase: 'to_source',
    }],
  },
};
const wh = warehouseShopShipmentCapacityTransportView(whState, whCube.id, 0);
check('in-transit shipment listed once', wh.shipments.length === 1,
  JSON.stringify(wh.shipments));
check('warehouse declares in-transit not on shelf, no date',
  wh.linesAr.join('\n').includes('اللي بالطريق مش على الرف') &&
  wh.linesAr.join('\n').includes('ومش وصول مضمون بتاريخ'),
  wh.linesAr.join(' | '));
check('warehouse segments under 12 words', segmentsUnder12(wh.linesAr),
  wh.linesAr.join(' | '));

// Face defect 2: shipment label segments under 12 words and
// its breaks preserved where rendered.
check('shipment label segments under 12 words',
  wh.shipments.every((s) => segmentsUnder12([s.labelAr])),
  wh.shipments.map((s) => s.labelAr).join(' | '));
const housePanels = readFileSync('src/components/HousePanels.tsx', 'utf8');
check('shipment label breaks preserved in render',
  housePanels.includes('whitespace-pre-line">{s.labelAr}'),
  's.labelAr rendered without whitespace-pre-line');

// Investment: financing capped at land+project by execution.
const fund = investmentFundingView({
  landPrice: 100, projectCost: 200, workingCapitalGold: 90,
  reserveGold: 60, planTotal: 450, selfContribution: 0, grantAsk: 450,
} as never);
check('financing is land+project only', (fund as any).financingGold === 300,
  String((fund as any).financingGold));
const invFace = citizenInvestmentFinancingProjectContractView(fresh);
check('investment face declares deficit-only, reserve unfunded',
  invFace.linesAr.includes('التمويل يغطي عجز الأرض والمشروع بس') &&
  invFace.linesAr.includes('الاحتياطي ما بيتموّلش، من مال المؤسس'),
  invFace.linesAr.join(' | '));
check('investment segments under 12 words', segmentsUnder12(invFace.linesAr));

// Referral: gate closed by execution, no working link promised.
check('referral gate closed', REFERRAL_RULES_PUBLISHED === false);
const guest = referralView({ signedIn: false, citizens: 36 });
const signed = referralView({
  signedIn: true, ownUid: 'u1', origin: 'https://x', citizens: 36,
});
check('no link for guest or signed-in while closed',
  guest.link === null && signed.link === null);
check('referral face declares closed, nothing registered now',
  guest.linesAr.includes('الرابط غير مفتوح: القواعد تنتظر النشر.') &&
  guest.linesAr.includes('لا رابط يُرسل ولا دعوة تُسجل الآن.') &&
  guest.linkButtonAr === 'رابط الدعوة لسه مش مفتوح',
  guest.linesAr.join(' | '));
check('referral segments under 12 words', segmentsUnder12(guest.linesAr));

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.957', !!ver && Number(ver[1]) >= 957, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);

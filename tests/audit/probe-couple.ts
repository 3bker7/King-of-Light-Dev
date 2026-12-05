// Unit probe: spouses die the SAME month. Does the inheritance pass
// conserve world silver when one heir is himself deceased in the
// same pass?
import { createFreshGameState } from '../../repo/src/game/gameState';
import { runInheritancePass } from '../../repo/src/game/inheritance';
import { sumCitizenWealth } from '../../repo/src/game/citizens';
import type { Citizen } from '../../repo/src/game/types';

const TM = 200;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null, parentIds: null, jobCubeId: null, jobSlot: null,
  jobThemeId: null, employerId: null, homeCubeId: null, householdId: 1,
  wealth: 0, wageSilver: 0, memories: [], wardrobe: { outfits: [], current: -1 },
  ...over,
});
const son = mkCitizen({ id: 3, name: 'الابن', gender: 'm', birthMonth: 170, wealth: 10, parentIds: [1, 2], householdId: 7 });
const citizens = [son];
interface Slice {
  citizens: Citizen[];
  palaceOfPeople: { gold: number; heldEstates: number; silver?: number };
  inheritanceTrustsSilver: Record<string, number>;
  gold: number;
  [k: string]: unknown;
}
const mkSlice = (over: Record<string, unknown>): Slice => ({
  citizens, cubes: [], privateAds: [], gold: 0,
  citizenWealth: sumCitizenWealth(citizens),
  palaceOfPeople: { gold: 5000, heldEstates: 151, silver: 0 },
  peoplesBank: { gold: 0, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
  ledger: [], day: 1, eternalRecord: [], estates: [], cemetery: { graves: [] },
  inheritanceTrusts: {}, inheritanceTrustsSilver: {}, assetShares: [], shareOffers: [],
  ...over,
} as Slice);
const worldSilver = (st: Slice): number => {
  let v = st.gold * 100 + st.palaceOfPeople.gold * 100 + (st.palaceOfPeople.silver ?? 0) + st.palaceOfPeople.heldEstates * 100;
  v += st.citizens.reduce((a, c) => a + Math.floor(c.wealth) * 100 + Math.min(99, Math.max(0, Math.floor(c.wageSilver ?? 0))), 0);
  v += Object.values(st.inheritanceTrustsSilver).reduce((a, x) => a + x, 0);
  return v;
};
const recHusband = { citizenId: 1, name: 'الزوج', spouseId: 2, parentIds: [], homeCubeId: null, estateAmount: 101, estateOutfits: [] };
const recWife = { citizenId: 2, name: 'الزوجة', spouseId: 1, parentIds: [], homeCubeId: null, estateAmount: 50, estateOutfits: [] };

for (const order of ['husband-first', 'wife-first']) {
  const records = order === 'husband-first' ? [recHusband, recWife] : [recWife, recHusband];
  const slice = mkSlice({ eternalRecord: records });
  const before = worldSilver(slice);
  const res = runInheritancePass(slice as never, records as never, TM, () => 0.5) as unknown as { state: Slice; settled: Array<{ poolSilver: number }> };
  const after = worldSilver(res.state);
  console.log(`${order}: world ${before} -> ${after} (Δ ${after - before}) pools=${res.settled.map((x) => x.poolSilver).join(',')}`);
  console.log(`  citizens=${JSON.stringify(res.state.citizens.map((c) => ({ id: c.id, w: c.wealth, s: c.wageSilver })))} palace=${JSON.stringify(res.state.palaceOfPeople)} gold=${res.state.gold} trusts=${JSON.stringify(res.state.inheritanceTrustsSilver)}`);
}

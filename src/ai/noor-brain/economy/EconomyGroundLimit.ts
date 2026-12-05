// The ground's limit has to reach the household's decision, not only the harvest.
//
// A worked fallow alone cannot save the kingdom, because the kingdom keeps breaking new ground and the recovery it needs
// rises with every field. This module is the second half: ground is not broken past what the ground can carry. The share
// that can be farmed without losing strength is fixed by the arithmetic, recovery over recovery plus depletion, and the
// ground beyond it is left as waste and common rather than ploughed.
//
// Nothing is created and nothing is taken for the crown: the excess is simply not farmed. The rule's only authored
// content is that such a limit exists at all; the number it enforces is the ground's own arithmetic, computed from the
// recovery the practice achieves.
import { Economy } from './Economy';

interface World { n: number; land: Float64Array; soil: number }
interface Seam { k: { year: number; w: World; cfg: { arable_total: number; soil_depletion: number } } }
const seam = (eco: Economy): Seam => eco as unknown as Seam;

export interface GroundYear { year: number; cropped: number; carried: number; taken: number; share: number; people: number }

/** The share of the arable that holds its strength at a given recovery: recovery over recovery plus depletion. */
export function carriedShare(recovery: number, depletion = 0.03): number {
  if (recovery <= 0) return 0;
  return recovery / (recovery + depletion);
}

/** Leave the ground beyond what it can carry unfarmed. Called after the year has advanced. */
export function limitGround(eco: Economy, recovery: number): GroundYear {
  const s = seam(eco);
  const w = s.k.w;
  const arable = Math.max(s.k.cfg.arable_total, 1);
  const depletion = s.k.cfg.soil_depletion ?? 0.03;
  const share = carriedShare(recovery, depletion);
  const carried = arable * share;
  let cropped = 0;
  for (let i = 0; i < w.n; i++) cropped += w.land[i];
  let taken = 0;
  if (cropped > carried && cropped > 0) {
    const cut = (cropped - carried) / cropped;
    for (let i = 0; i < w.n; i++) { const t = w.land[i] * cut; w.land[i] -= t; taken += t; }
  }
  return { year: s.k.year, cropped: cropped - taken, carried, taken, share, people: w.n };
}

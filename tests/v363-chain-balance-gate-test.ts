// V3.63 — chain-balance gate in project signals (measured V3.62:
// 21 mills + 25 bakeries against 13 wheat farms — downstream projects
// were signalled while their upstream could not feed the buildings
// already standing). A signal for a downstream theme whose upstream
// throughput cannot cover existing + new demand is redirected to the
// bottleneck upstream theme instead of fathering a starved project.
// Run: bun tests/v363-chain-balance-gate-test.ts
import { chainBalanceGate, computeBusinessSignals } from '../src/game/businessSignals';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

let id = 0;
const cube = (themeId: string | null) => ({
  id: id++, row: 0, col: id, owner: 'player', themeId, secondThemeId: null,
  privateOwnerId: null, isRocky: false,
} as any);
const kingdom = (mix: Record<string, number>) => {
  id = 0;
  const cubes: any[] = [];
  for (const [t, n] of Object.entries(mix)) for (let i = 0; i < n; i++) cubes.push(cube(t));
  return cubes;
};
const wh = (o: Record<string, number> = {}) => new Proxy(o, { get: (t, k) => (t as any)[k] ?? 0 }) as any;

// Measured imbalance: 13 farms feed 13*3/90=0.433 wheat/s; 21 mills
// demand 21*2/75=0.56 — a 22nd mill must be gated to a wheat farm.
{
  const cubes = kingdom({ wheat_farm: 13, mill: 21, bakery: 25 });
  const g = chainBalanceGate('mill', cubes, wh());
  check('mill gated when farms cannot feed standing mills', !g.ok && g.bottleneckTheme === 'wheat_farm', JSON.stringify(g));
  // Bakery: flour supply 21*2/75=0.56 covers 26*1/60=0.433, but the
  // transitive wheat link is the real bottleneck.
  const b = chainBalanceGate('bakery', cubes, wh());
  check('bakery gated transitively to wheat farm', !b.ok && b.bottleneckTheme === 'wheat_farm', JSON.stringify(b));
  const f = chainBalanceGate('wheat_farm', cubes, wh());
  check('upstream farm itself never gated', f.ok, JSON.stringify(f));
}
// Balanced chain passes: 4 farms (0.133) feed 5 mills (0.133 demand
// at 5, gate checks 5+1=0.16 > 0.133 so 6th mill gated); 3 mills
// supply flour 0.08, 4 bakeries demand 0.0667, 5th = 0.0833 gated.
{
  const cubes = kingdom({ wheat_farm: 4, mill: 4, bakery: 3 });
  check('balanced: 5th mill allowed (4 farms feed 5)', chainBalanceGate('mill', cubes, wh()).ok);
  check('balanced: 4th bakery allowed (4 mills feed 6)', chainBalanceGate('bakery', cubes, wh()).ok);
  const cubes2 = kingdom({ wheat_farm: 4, mill: 5, bakery: 8 });
  check('6th mill gated to farm', chainBalanceGate('mill', cubes2, wh()).bottleneckTheme === 'wheat_farm');
  // flour supply 5*2/75=0.133; 9th bakery demand 9/60=0.15 needs a
  // mill, and a 6th mill needs wheat the 4 farms cannot supply
  // (4*3/90 = 5*2/75 exactly) — the ROOT bottleneck is the farm.
  check('9th bakery gated to root farm', chainBalanceGate('bakery', cubes2, wh()).bottleneckTheme === 'wheat_farm');
  // With wheat surplus (6 farms) the flour link itself is named.
  const cubes3 = kingdom({ wheat_farm: 6, mill: 5, bakery: 8 });
  check('9th bakery gated to mill when wheat has surplus', chainBalanceGate('bakery', cubes3, wh()).bottleneckTheme === 'mill');
}
// First link from real stock: flour in warehouse, no mill, no bakery
// — allowed only with real cover (V3.110: 150 cycles; thin stock
// births a link that starves, measured weaver seed11).
{
  const cubes = kingdom({ wheat_farm: 1 });
  check('first bakery from deep stocked flour allowed', chainBalanceGate('bakery', cubes, wh({ flour: 200 })).ok);
  check('first bakery on thin flour gated to mill', chainBalanceGate('bakery', cubes, wh({ flour: 40 })).bottleneckTheme === 'mill');
  check('first bakery with no flour and no mill gated to mill', chainBalanceGate('bakery', cubes, wh()).bottleneckTheme === 'mill');
}
// Clothing chain: weaver demand 2/75; cotton farm supply 3/90,
// flax farm 3/75 — both fibers count toward the weaver link.
{
  const cubes = kingdom({ cotton_farm: 1, flax_farm: 1, weaver: 2, clothing_factory: 1 });
  // supply = 0.0333+0.04=0.0733; 3 weavers demand 0.08 -> gated.
  const g = chainBalanceGate('weaver', cubes, wh());
  check('3rd weaver gated to a fiber farm', !g.ok && (g.bottleneckTheme === 'flax_farm' || g.bottleneckTheme === 'cotton_farm'), JSON.stringify(g));
  // factory: cloth supply 2*2/75=0.0533; 2 factories demand 2*2/90=0.0444 ok.
  check('2nd clothing factory allowed', chainBalanceGate('clothing_factory', cubes, wh()).ok);
}
// Signal integration: unmet food with flour stocked but a starved
// wheat link must not signal another bakery — it signals the farm.
{
  const cubes = kingdom({ wheat_farm: 1, mill: 3, bakery: 2 });
  const stats: any = { ...createZeroLastMonthStats(), unmetFood: 10, stalledChainSlots: [] };
  const signals = computeBusinessSignals({
    cubes, chains: createEmptyChainState(), warehouse: wh({ flour: 50, wheat: 50 }),
    citizens: [], totalMonths: 60, lastMonthStats: stats, staffedSlots: new Set(),
  } as any);
  check('unmet-food signal redirected to bottleneck farm',
    signals.length > 0 && signals.every((s) => s.themeId !== 'bakery') &&
    signals.some((s) => s.themeId === 'wheat_farm'),
    JSON.stringify(signals.map((s) => s.themeId)));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

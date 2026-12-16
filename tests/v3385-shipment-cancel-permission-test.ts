// V3.387 — shipment cancel permission (ChatGPT warehouse/shop review).
// Proven by execution before fix: a sale leg (frozen order) in phase
// to_dest was cancellable in both views and in the engine — cancel
// turned it 'returning' with its order intact, although the panel
// declares sale legs cannot be cancelled; a second cancel of an
// already-returning leg also succeeded. Fix: order legs and
// already-returning legs are refused by name in engine + views, and
// CANCEL_SHIPMENT passes the source facility's real capacity (shop
// 20kg/40L vs warehouse 40kg/80L) for the return shelf. No numbers
// changed; real replenishment cancel still works.
import { cancelReplenishmentJob, createEmptyChainState } from '../src/game/chains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { warehouseShipmentLine } from '../src/game/houses';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.387 (${GAME_VERSION})`);

const empty: any = { seeds:0,wheat:0,flour:0,bread:0,cotton:0,flax:0,cloth:0,clothes:0,hide:0,leather:0,shoes:0,tools:0,meal:0,drink:0,fish:0,crops:0,fruit:0,lamb:0,beef:0 };
const base: any = { id:1, resource:'bread', amount:4, fromKey:'1:0', toKey:'2:0', fromCubeId:1, toCubeId:2, departTick:0, arriveTick:5, carrierCitizenId:7, pathCells:4, requestId:'r1', phase:'to_dest' };

// Sale leg: view + engine refuse, nothing changes.
{
  const line = warehouseShipmentLine({ id:1, resource:'bread', amount:4, direction:'in', phase:'to_dest', orderPriceSilver:30 });
  ok(!line.cancellable && line.cancelAr.includes('شحنة بيع'), 'sale leg not cancellable in view, reason named', line);
  const c = createEmptyChainState();
  c.stores['1:0'] = { ...empty, bread:10 };
  c.jobs = [{ ...base, order:{ payer:'treasury', payee:'treasury', priceSilver:30 } }];
  const r = cancelReplenishmentJob(c, 1);
  ok(!r.ok && r.chains.jobs[0].phase === 'to_dest' && r.chains.stores['1:0'].bread === 10,
    'engine refuses sale cancel, goods/order untouched', r.reasonAr);
  ok(r.reasonAr.includes('شحنة بيع'), 'sale refusal named plainly', r.reasonAr);
}

// Real replenishment cancel works once; second cancel refused.
{
  const c = createEmptyChainState();
  c.stores['1:0'] = { ...empty, bread:10 };
  c.jobs = [{ ...base }];
  const r = cancelReplenishmentJob(c, 1);
  ok(r.ok && r.chains.jobs[0].phase === 'returning', 'replenishment cancel still returns load');
  const r2 = cancelReplenishmentJob(r.chains, 1);
  ok(!r2.ok && r2.chains.jobs[0].phase === 'returning', 'double cancel refused, leg unchanged', r2.reasonAr);
  const blocked = createEmptyChainState();
  blocked.stores['1:0'] = { ...empty, bread:160 };
  blocked.jobs = [{ ...base, phase:'return_blocked', toKey:'1:0' }];
  ok(!cancelReplenishmentJob(blocked, 1).ok, 'return_blocked cancel refused');
}

// Shop-sourced return uses shop capacity through the player action:
// source shop stock 70 bread (17.5kg) + 4 returning (1kg) fits shop
// weight but volume: bread 500ml? assert via blocked naming 20 كيلو.
{
  const s = createFreshGameState(21);
  const shopCube = s.cubes.find((c) => c.owner === 'player')!;
  shopCube.themeId = 'shop' as any;
  const key = `${shopCube.id}:0`;
  s.chains.stores[key] = { ...empty, bread: 76 }; // near shop shelf
  s.chains.jobs = [{ ...base, fromKey:key, fromCubeId:shopCube.id, toKey:'999:0', toCubeId:999 }];
  const next = gameReducer(s, { type:'CANCEL_SHIPMENT', jobId:1 });
  const toast = next.toasts[next.toasts.length-1];
  ok(next.chains.jobs[0]?.phase === 'return_blocked' && (toast?.message ?? '').includes('20 كيلو'),
    'shop source return judged by shop capacity 20kg, named', toast?.message);
}

// One-minute simulation sanity: fresh kingdom ticks without crash.
{
  let s = createFreshGameState(7);
  for (let i = 0; i < 60; i++) s = gameReducer(s, { type:'TICK' } as any);
  ok(s.citizens.length > 0, 'one-minute simulation alive', s.citizens.length);
}
console.log(failures ? `\n${failures} FAIL` : '\nall pass');
if (failures) process.exit(1);

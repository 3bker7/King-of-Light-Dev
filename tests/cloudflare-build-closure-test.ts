/**
 * Preventive test: Cloudflare build failure 249df87..baf11ed4.
 * economyRuntime imports the NoorBrain economy; its full transitive
 * closure must exist in the pushed tree (King-of-Light lacked it, so
 * Cloudflare's clean clone failed while Dev-copied local trees built).
 */
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  ok ? pass++ : fail++;
};

const closure = [
  'Economy.ts', 'EconomyBridge.ts', 'EconomyConfig.ts', 'EconomyEducation.ts',
  'EconomyEmergence.ts', 'EconomyGold.ts', 'EconomyMarket.ts', 'EconomyMath.ts',
  'EconomyRulers.ts', 'EconomySociety.ts', 'EconomyWorld.ts', 'KingdomEconomy.ts',
  'NumpyRandom.ts', 'NumpyZiggurat.ts',
];
for (const f of closure) {
  check(`closure file present: src/ai/noor-brain/economy/${f}`,
    existsSync(new URL(`../src/ai/noor-brain/economy/${f}`, import.meta.url)));
}

const gate = spawnSync('node', ['scripts/check-import-closure.mjs'], { encoding: 'utf8' });
check('import-closure gate passes on this tree', gate.status === 0);

console.log(fail === 0 ? `ALL PASS (${pass})` : `${fail} FAILURES`);
process.exit(fail === 0 ? 0 : 1);

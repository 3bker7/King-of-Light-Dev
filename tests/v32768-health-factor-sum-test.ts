// V3.2768 — health factors sum to the shown score
// (dev only). Clinic sim 2026-12-27: card arithmetic
// read as not adding (ماجد/فاطمة). Inspection: score =
// constitution - every factor drag in computeHealthView;
// the extra figures came from another card section.
// This guard locks the identity so it cannot drift:
// constitution - sum(drags parsed from factor text) =
// shown score, unclamped cases. Public V0.08 untouched;
// Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeHealthView, DISEASES } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2768',
  Number(GAME_VERSION.replace('V3.', '')) >= 2768, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32768-health-factor-sum-test.ts'"));

const s = createFreshGameState(1700000000000, 7);
const base = s.citizens[0];
const TM = 200;
for (const [label, patch] of [
  ['sick hungry homeless', {
    attrs: { ...base.attrs, health: 79 },
    needHistory7: [20, 20, 20, 20, 20, 20, 20],
    homeCubeId: null,
    illness: { diseaseId: DISEASES[0].id, stage: 2, sinceMonth: TM - 1 },
  }],
  ['healthy fed housed', {
    attrs: { ...base.attrs, health: 90 },
    needHistory7: [90, 90, 90, 90, 90, 90, 90],
    homeCubeId: base.homeCubeId ?? 0,
    illness: null,
  }],
] as const) {
  const c = { ...base, ...patch } as typeof base;
  const view = computeHealthView(c, TM);
  const drags = view.factorsAr
    .map((t) => /يخصم (\d+)/.exec(t)?.[1])
    .filter(Boolean).map(Number);
  const constitution = Number(/الأساسية (\d+)/.exec(view.factorsAr.find((t) => t.includes('الأساسية')) ?? '')?.[1]);
  ok(`${label}: constitution - drags = score`,
    constitution - drags.reduce((a, b) => a + b, 0) === view.score,
    `${constitution} - ${drags.join('-')} != ${view.score} :: ${view.factorsAr.join(' | ')}`);
}

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);

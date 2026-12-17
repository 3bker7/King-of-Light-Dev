// V3.489 — detail-text slice 7: palace ledger/balance/tax-grant/
// treasury-movement/ledger-cap lines under 12 words; investment
// status rendered as short rows; decision-register badge is not a
// total count; Instinct notes: save-size drop is hydrate dropping
// legacy/junk fields with counts preserved, level field vs bar is
// kingdom level vs effective (max kingdom/XP) level.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { serializeGameState } from '../src/game/save';
import { effectivePlayerLevel, playerLevelFromState } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp', GAME_VERSION);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const checkLines = (name: string, lines: string[]) => {
  const flat = lines.flatMap((l) => l.split('\n'));
  ok(flat.length > 0, `${name} lines present`, String(flat.length));
  for (const line of flat) {
    ok(words(line) < 12, `${name} line under 12`, `${words(line)}: ${line}`);
  }
};

const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
ok(sim.citizens.length > 0, 'one-minute simulation ran');

checkLines('ledger', goldLedgerMovementBalanceReasonView(sim).linesAr);

// Tax/grant paragraph + investment rows render as short lines.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok(!inspector.includes('الضريبة بتتخصم من المرتب قبل ما يوصل للمواطن وبتروح'),
  'tax paragraph split into short lines');
ok(inspector.includes('row.fundingLinesAr.map') && inspector.includes('row.linesAr.map'),
  'investment status rendered as short rows');
ok(!inspector.includes('{row.fundingLineAr}') && !inspector.includes('{row.lineAr}'),
  'joined investment lines not rendered');

// Decision-register badge: not the total decree count.
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok(!advisor.includes('badge: state.decrees.length'),
  'decree tab badge is not total count');

// Save-size note: hydrate drops legacy/junk, counts preserved.
const saved = JSON.parse(JSON.stringify(serializeGameState(sim, T)));
const inflated = {
  ...saved,
  junkLegacyField: 'x'.repeat(200000),
  ledger: [...saved.ledger, ...Array.from({ length: 300 }, () => ({
    day: 1, kind: 'legacy', labelAr: 'y'.repeat(200), silver: 1,
  }))],
};
delete (inflated as { integrity?: string }).integrity; // legacy unstamped save
const revived = hydrateGameState(inflated);
const resaved = JSON.stringify(serializeGameState(revived, T));
ok(revived.citizens.length === saved.citizens.length
  && revived.cubes.length === saved.cubes.length,
  'hydrate preserves citizen/land counts',
  `${revived.citizens.length}/${saved.citizens.length}`);
ok(resaved.length < JSON.stringify(inflated).length * 0.75,
  'legacy bloat dropped on hydrate+save',
  `${JSON.stringify(inflated).length} -> ${resaved.length}`);
ok(!resaved.includes('junkLegacyField'), 'unknown legacy field not re-saved');

// Level note: save level=kingdom, bar=effective max(kingdom, XP).
ok(effectivePlayerLevel(2, 3) === 3, 'effective level is max');
ok(playerLevelFromState({ level: 2, personalGoal: { level: 3 } }) === 3,
  'bar level 3 with kingdom level 2');

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);

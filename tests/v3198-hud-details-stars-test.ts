import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  goldLedgerSummary,
  kingdomStars,
  populationDashboard,
  satisfactionReasons,
} from '../src/game/hudDetails';

let n = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); n++; };

// Every kingdom starts at 0 stars (احمد).
const fresh = createFreshGameState();
ok(kingdomStars(fresh).stars === 0, 'fresh kingdom starts at 0 stars');
ok(kingdomStars(fresh).aspects.length === 5, 'stars cover all aspects of life');
// Stars are earned by real impact only.
const grown = {
  ...fresh,
  population: 100,
  satisfaction: 90,
  reputation: 90,
  citizenWealth: 6000,
  villagesJoined: 5,
  supplyContracts: Array.from({ length: 10 }) as never[],
  bourseReceipts: { ...(fresh.bourseReceipts as object), seq: 100 } as never,
};
ok(kingdomStars(grown as typeof fresh).stars > 0, 'real growth earns stars');
ok(kingdomStars(grown as typeof fresh).stars <= 5, 'stars capped at 5');

// Gold ledger in/out from real entries.
const summary = goldLedgerSummary([
  { id: 'a', day: 1, kind: 'trade', amount: 50, labelAr: 'بيع' },
  { id: 'b', day: 2, kind: 'build', amount: -30, labelAr: 'بناء' },
]);
ok(summary.inTotal === 50 && summary.outTotal === 30 && summary.net === 20, 'gold in/out/net');
ok(summary.recent[0].id === 'b', 'ledger newest first');

// Satisfaction reasons: real scores, weakest first, fix + advice.
const reasons = satisfactionReasons(fresh);
ok(reasons.length >= 4, 'satisfaction reasons present');
ok(reasons[0].score <= reasons[reasons.length - 1].score, 'weakest reason first');
ok(reasons.every((r) => r.adviceAr.length > 0 && r.fix.kind), 'every reason has advice + fix target');
ok(reasons.some((r) => r.id === 'food' && r.score === 0), 'no food source = food reason 0');

// HUD wiring: chips tappable, panel real.
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
for (const kind of ['gold', 'population', 'satisfaction', 'stars']) {
  ok(top.includes(`onOpenHudDetail?.('${kind}')`), `HUD chip opens ${kind}`);
}
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok(panel.includes('لوحة السكان'), 'population opens dashboard first');
ok(panel.includes('السجل المدني — أسماء المواطنين'), 'civil registry is a choice inside dashboard');
const dash = populationDashboard(fresh);
for (const id of ['workers','unemployed','children','pensioners','deceased','homeless','married','singles']) {
  ok(dash.stats.some((x) => x.id === id), `dashboard stat ${id}`);
}
ok(dash.adviceAr.length > 0, 'dashboard short advice');
ok(panel.includes('الوارد') && panel.includes('الصادر'), 'gold ledger in/out shown');
ok(panel.includes('اضغط يوديك لمكانها'), 'reason tap fixes/guides');
const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes('HudDetailsPanel'), 'panel wired in App');
ok(app.includes('focusOnCube(target.cubeId)'), 'fix guides camera to required place');

console.log(`v3198-hud-details-stars ${n}/${n}`);

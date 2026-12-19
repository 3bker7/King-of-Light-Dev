// V3.1127 — follow-citizen, entry skip/guest, loading refresh and
// store-closed back buttons were ~36px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const card = read('../src/components/CitizenCard.tsx');
const entry = read('../src/components/EntryExperience.tsx');
const refresh = read('../src/components/LoadingRefreshButton.tsx');
const boundary = read('../src/components/PanelErrorBoundary.tsx');
const follow = card.match(/onClick=\{onToggleFollow\}[\s\S]{0,200}?className=\{`([^`]*)`/)?.[1] ?? '';
ok('follow 44px', follow.includes('min-h-11'), follow.slice(0, 60));
const skips = [...entry.matchAll(/onClick=\{enterKingdom\}[\s\S]{0,200}?className="([^"]*)"/g)].map(m => m[1]);
ok('entry skip/guest found', skips.length >= 2, String(skips.length));
for (const c of skips) ok('entry 44px', c.includes('min-h-11'), c.slice(0, 60));
const ref = refresh.match(/className=\{`([^`]*)`/)?.[1] ?? '';
ok('refresh 44px', ref.includes('min-h-11'), ref.slice(0, 60));
const back = boundary.match(/onClick=\{this\.props\.onClose\}[\s\S]{0,120}?className="([^"]*)"/)?.[1] ?? '';
ok('back 44px', back.includes('min-h-11'), back.slice(0, 60));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1127, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31127 ok ${pass}/${pass}`);
if (fail) process.exit(1);

// V3.1187 — embassy refusal face must stay under 12 words (owner text law).
// The App fallback was 12 words: «تعذر قبول اقتراح السفارة — السبب مش
// معروف؛ حدّث اللوحة وحاول مجددًا». Every embassy error line shown to
// the player must be a quick summary, under 12 words per line.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const words = (s: string) => s.replace(/\\n/g, ' ').split(/\s+/).filter(Boolean).length;

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const fallback = app.match(/setWorldPanelError\(res\.errorAr \?\? '([^']*قبول[^']*)'\)/)?.[1] ?? '';
ok('embassy fallback found', fallback.length > 0);
ok('embassy fallback under 12 words', words(fallback) < 12, `${words(fallback)} words: ${fallback}`);
ok('embassy fallback keeps the way out', /حاول|حدّث/.test(fallback), fallback);

const emb = readFileSync(new URL('../src/net/worldEmbassies.ts', import.meta.url), 'utf8');
const lines = [...emb.matchAll(/(?:errorAr|reasonAr): '([^']+)'/g)].map((m) => m[1]);
ok('embassy error lines found', lines.length >= 4, `found=${lines.length}`);
for (const line of lines) {
  for (const part of line.split('\\n')) {
    ok(`embassy line under 12 words: ${part.slice(0, 24)}`, words(part) < 12, `${words(part)} words`);
  }
}

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1187, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31187 ok ${pass}/${pass}`);
if (fail) process.exit(1);

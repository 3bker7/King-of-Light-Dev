import { createFreshGameState, gameReducer } from '../src/game/gameState';
import type { GameState } from '../src/game/types';
const NOW = 1_700_000_000_000;
function lcg(seed: number): () => number { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let state: GameState = createFreshGameState(NOW, 4242, lcg(777));
let t = NOW;
let days = 0, withNote = 0, empty = 0;
const shown: any[] = [];
const facts: string[] = [];
const deadline = Date.now() + 80000;
let lastDay = state.day;
while (days < 34 && Date.now() < deadline) {
  t += 60_000;
  state = gameReducer(state, { type: 'TICK', now: t } as any);
  if (state.day !== lastDay) {
    lastDay = state.day; days++;
    const note: any = (state as any).dailyNote;
    if (note) { withNote++; if (!note.lines || note.lines.length === 0) empty++; if (note.lines.some((l: any) => l.fact.startsWith('kind=') || l.fact.startsWith('arrears') || l.fact.startsWith('hungerFlag'))) facts.push('day ' + note.day + ' -> ' + note.lines.map((l: any) => l.textAr).join(' | ')); }
  }
}
console.log(JSON.stringify({ days, withNote, empty }));
for (const f of facts.slice(0, 4)) console.log(f);

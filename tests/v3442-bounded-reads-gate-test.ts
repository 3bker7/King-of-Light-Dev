// V3.442 AUD-18 no-recurrence gate: every Firestore collection read
// in src/ must be bounded. A query() without limit() (or a
// constraints array carrying limit, or a server aggregate count)
// fails this test, so an unbounded read cannot silently return.
// Single-doc reads (getDoc/onSnapshot on doc()) are bounded by
// construction and asserted as such.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => { c ? pass++ : (fail++, console.log('FAIL', n, d)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp shape', GAME_VERSION);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

// Balanced-paren extraction starting at the '(' index.
function callText(src: string, openIdx: number): string {
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    if (src[i] === '(') depth++;
    else if (src[i] === ')') { depth--; if (depth === 0) return src.slice(openIdx, i + 1); }
  }
  return src.slice(openIdx);
}

let queryCalls = 0, aggregateCalls = 0, snapshotCalls = 0;
for (const file of walk('src')) {
  const src = readFileSync(file, 'utf8');
  // Every query( ... ) must carry limit( directly, spread a
  // constraints array (checked below), or be a server aggregate.
  for (const m of src.matchAll(/\bquery\(/g)) {
    const idx = m.index!;
    const before = src.slice(Math.max(0, idx - 40), idx);
    const text = callText(src, idx + 'query'.length);
    queryCalls++;
    if (before.includes('getCountFromServer')) { aggregateCalls++; continue; }
    ok(/limit\(/.test(text) || text.includes('...constraints'),
      `${file}: query() bounded`, text.slice(0, 90).replace(/\s+/g, ' '));
  }
  // Every constraints array definition must itself carry limit(.
  for (const m of src.matchAll(/const constraints[^=]*=\s*\[/g)) {
    const start = m.index! + m[0].length - 1;
    let depth = 0, end = start;
    for (let i = start; i < src.length; i++) {
      if (src[i] === '[') depth++;
      else if (src[i] === ']') { depth--; if (depth === 0) { end = i; break; } }
    }
    ok(/limit\(/.test(src.slice(start, end + 1)),
      `${file}: constraints array carries limit`);
  }
  // onSnapshot( must listen to one doc or a bounded built query.
  for (const m of src.matchAll(/\bonSnapshot\(/g)) {
    const text = callText(src, m.index! + 'onSnapshot'.length);
    snapshotCalls++;
    const firstArg = text.slice(1).trim().split(/[,\s]/)[0];
    const varIsDoc = /^[A-Za-z_$][\w$]*$/.test(firstArg) &&
      new RegExp(`const ${firstArg} = (fs\\.)?doc\\(`).test(src);
    ok(/doc\(|buildQuery\(|ref\(/.test(text.slice(0, 120)) || varIsDoc,
      `${file}: onSnapshot bounded to doc/built query`,
      text.slice(0, 90).replace(/\s+/g, ' '));
  }
  // getDocs( must never read a bare collection.
  ok(!/getDocs\(\s*(fs\.)?collection\(/.test(src),
    `${file}: no bare-collection getDocs`);
}
ok(queryCalls >= 10, 'gate actually scanned query calls', String(queryCalls));
ok(snapshotCalls >= 3, 'gate actually scanned snapshot listeners', String(snapshotCalls));
ok(aggregateCalls >= 1, 'referral aggregate count recognised', String(aggregateCalls));

// Admin adapter default bound: spec without limit still caps at 50.
const admin = readFileSync('src/net/adminConsole.ts', 'utf8');
ok(admin.includes('fs.limit(spec.limit ?? 50)'),
  'admin buildQuery defaults to limit 50');

// Instinct V3.440: crown dead, demolition toast unseen, search
// coordinates row10/col8 vs raw save 9,7.
const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes("t.kind !== 'action-success'") &&
   app.includes("t.kind !== 'action-refusal'"),
  'action verdict toasts never auto-dismiss');
ok(app.includes('relative z-[60]'), 'icon rail above header/menu layers');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok(dock.includes('relative z-[60]') && dock.includes('onClick={onToggleKingdom}'),
  'crown rail raised, handler wired');

const { searchEverything } = await import('../src/game/globalSearch');
const T0 = Date.UTC(2026, 11, 17, 0);
const base: any = createFreshGameState(T0, 11, createSeededRng(11));
const cube97 = base.cubes.find((c: any) => c.row === 9 && c.col === 7);
const withBridge: any = { ...base, bridges: [{ id: 1, kind: 'wooden', row: 9, col: 7, dir: 'E' }] };
const seg = searchEverything('كوبري', 12, { cubes: withBridge.cubes, bridges: withBridge.bridges })
  .find((x: any) => x.kind === 'bridgeSegment');
ok(!!seg && seg.labelAr.includes('صف 10، عمود 8'),
  'bridge search label is 1-based row10/col8 for save 9,7', seg?.labelAr);
const land = searchEverything('أرض', 200, { cubes: withBridge.cubes })
  .find((x: any) => x.cubeId === cube97.id);
ok(!land || land.labelAr.includes('صف 10، عمود 8'),
  'land label uses same 1-based coordinates', land?.labelAr);
const demolished: any = gameReducer(withBridge,
  { type: 'DEMOLISH_BRIDGE', cubeId: cube97.id } as never);
ok(demolished.bridges.length === 0, 'demolition removes the segment');
ok(demolished.toasts.some((t: any) =>
  t.kind === 'action-success' && t.message.includes('اتهد الكوبري')),
  'demolition success toast recorded as action verdict',
  JSON.stringify(demolished.toasts.map((t: any) => t.message)));

const T = Date.UTC(2026, 11, 17, 0);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok(Number.isFinite(sim.gold) && sim.citizens.length > 0, 'one-minute simulation clean');

console.log(`v3442 bounded-reads gate: ${pass} pass, ${fail} fail (${queryCalls} queries, ${snapshotCalls} listeners scanned)`);
if (fail) process.exit(1);

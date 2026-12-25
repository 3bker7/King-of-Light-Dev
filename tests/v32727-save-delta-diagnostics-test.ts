// V3.2730: save top-level field delta diagnostics — names + char
// deltas only, no values, unavailable never an empty list, and the
// diagnostic never changes a save result.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks++; };

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};

const diag: any = await import('../src/game/saveWriteDiagnostics');
ok(typeof diag.topLevelFieldSpans === 'function', 'span scanner exported');
ok(typeof diag.diagnoseSaveDelta === 'function', 'delta diagnostic exported');

const spans = diag.topLevelFieldSpans('{"a":1,"b":[1,{"x":"y,z}"}],"c":"s\\"t","d":null}');
ok(spans?.get('a')?.chars === 1, 'scalar span');
ok(spans?.get('b')?.chars === 16, 'nested span with braces in string');
ok(spans?.get('c')?.chars === 6, 'escaped quote span');
ok(diag.topLevelFieldSpans('not json') === null, 'invalid raw unavailable');
ok(diag.topLevelFieldSpans('[1,2]') === null, 'non-object unavailable');

let d = diag.diagnoseSaveDelta('{"gold":10,"log":[1]}', true);
ok(d.changedTopLevelFields === 'unavailable', 'first save unavailable, not empty');
d = diag.diagnoseSaveDelta('{"gold":10,"log":[1,2,3]}', true);
ok(JSON.stringify(d.changedTopLevelFields) === '["log"]', 'only grown field named');
ok(d.topFieldDeltas[0]?.field === 'log' && d.topFieldDeltas[0]?.deltaChars === 4,
  'growth delta chars exact');
ok(typeof d.deltaMs === 'number' && d.deltaMs >= 0, 'delta cost measured separately');
d = diag.diagnoseSaveDelta('{"gold":11,"extra":true}', true);
ok(d.changedTopLevelFields.includes('gold'), 'same-size change named');
ok(d.changedTopLevelFields.includes('extra'), 'added field named');
ok(d.changedTopLevelFields.includes('log'), 'removed field named');
ok(!JSON.stringify(d).includes('true'), 'no field values leak');

const { createFreshGameState } = await import('../src/game/gameState');
const saveMod: any = await import('../src/game/save');
const state = createFreshGameState(1_700_000_000_000, 4242);
ok(saveMod.saveGameToStorage(state, 'autosave-idle') === true, 'save still returns true');
let rows = diag.getSaveWriteDiagnostics();
let row = rows[rows.length - 1];
ok(row.changedTopLevelFields !== undefined, 'row carries delta fields');
ok(Array.isArray(row.topFieldDeltas), 'row carries top deltas');
ok(typeof row.deltaMs === 'number', 'row carries deltaMs');
state.gold += 7;
ok(saveMod.saveGameToStorage(state, 'autosave-idle') === true, 'second save true');
rows = diag.getSaveWriteDiagnostics();
row = rows[rows.length - 1];
ok(Array.isArray(row.changedTopLevelFields) && row.changedTopLevelFields.length > 0,
  'real save names changed fields');

const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2730'"), 'version V3.2730');
const saveSrc = readFileSync('src/game/save.ts', 'utf8');
ok(saveSrc.includes('diagnoseSaveDelta(raw, true)'), 'delta wired on success path');

console.log(`v32727 save delta diagnostics: ${checks} checks passed`);

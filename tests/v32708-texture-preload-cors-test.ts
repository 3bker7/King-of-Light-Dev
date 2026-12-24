// V3.2708: entry texture preload must match THREE.TextureLoader
// CORS mode ('anonymous'), else the browser cannot reuse the
// in-flight/cached response and downloads each texture twice.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
const { preloadTextureUnit } = await import('../src/components/bootMilestone');

class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  fetchPriority = '';
  decoding = '';
  crossOrigin: string | null = null;
  order: string[] = [];
  private _src = '';
  set src(v: string) {
    this.order.push(`src:${v}`);
    this._src = v;
    queueMicrotask(() => this.onload?.());
  }
  get src() { return this._src; }
}
const made: FakeImage[] = [];
class Tracked extends FakeImage {
  constructor() { super(); made.push(this); }
}
for (const src of ['/textures/ground-atlas.jpg', '/textures/terrain-patterns.jpg', '/textures/water-flow.jpg']) {
  const before = made.length;
  const res = await preloadTextureUnit(src, Tracked as never, 4000);
  ok(res === true, `${src} preload succeeds`);
  ok(made.length === before + 1, `${src} one attempt`);
  const img = made[made.length - 1];
  ok(img.crossOrigin === 'anonymous', `${src} crossOrigin anonymous, got ${img.crossOrigin}`);
  ok(img.fetchPriority === 'low' && img.decoding === 'async', `${src} low/async preserved`);
  ok(img.src === src, `${src} exact URL, no cache-bust on first attempt`);
}
// source pins: TextureLoader side stays default-anonymous (no
// setCrossOrigin override), preload sets it before src assignment
const boot = readFileSync(new URL('../src/components/bootMilestone.ts', import.meta.url), 'utf8');
const corsAt = boot.indexOf("img.crossOrigin = 'anonymous'");
const srcAt = boot.indexOf('img.src = n === 1');
ok(corsAt > 0 && srcAt > corsAt, 'crossOrigin set before src in source');
const textures = readFileSync(new URL('../src/world3d/textures.ts', import.meta.url), 'utf8');
ok(!textures.includes('setCrossOrigin'), 'TextureLoader default anonymous untouched');
for (const f of ['ground-atlas.jpg', 'terrain-patterns.jpg', 'water-flow.jpg']) {
  ok(textures.includes(`/textures/${f}`), `${f} still loaded by world`);
}
console.log(`v32708-texture-preload-cors ${checks}/${checks}`);

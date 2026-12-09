#!/usr/bin/env node
/**
 * No-repeat deploy gate (2026-12-09, Cloudflare build failure).
 *
 * Incident: src/game/economyRuntime.ts imported
 * ../ai/noor-brain/economy/Economy, but the NoorBrain economy files
 * were never pushed to King-of-Light (they live in King-of-Light-Dev
 * and push deltas excluded NoorBrain paths). Local trees copied from
 * Dev built fine; Cloudflare's clean clone failed to resolve the
 * import, so every deployment from 249df87 onward failed and the old
 * bundle stayed live.
 *
 * This gate scans every relative import under src/ and fails loudly
 * if any target file is missing from THIS tree, naming importer and
 * specifier. It runs as part of `npm run build`, so a tree that
 * cannot build on Cloudflare cannot pass locally either — provided
 * the pre-push build runs on the exact tree being pushed, and the
 * push manifest includes every file this gate lists as required.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

const errors = [];
for (const file of walk(srcDir)) {
  const text = readFileSync(file, 'utf8');
  const specs = new Set();
  for (const m of text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"](\.[^'"]+)['"]/g)) {
    specs.add(m[1]);
  }
  for (const spec of specs) {
    const base = resolve(dirname(file), spec);
    const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, join(base, 'index.ts'), join(base, 'index.tsx')];
    if (!candidates.some((c) => existsSync(c) && statSync(c).isFile())) {
      errors.push(`${file.slice(root.length + 1)} -> ${spec} (missing)`);
    }
  }
}

if (errors.length > 0) {
  console.error('IMPORT CLOSURE BROKEN — this tree will fail the Cloudflare build. Missing files must be in the push manifest:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('import closure complete: every relative import under src/ resolves');

#!/usr/bin/env node
/**
 * No-repeat deploy gate (2026-12-09).
 *
 * Incident: package.json moved esbuild to ^0.28.0 while bun.lock still
 * recorded ^0.25.0. Cloudflare Pages ran a frozen install, the build
 * failed, and the previous bundle stayed live while fixes looked pushed.
 *
 * Default mode is fast and read-only: every dependency spec in
 * package.json must match bun.lock and package-lock.json exactly.
 * `--full` additionally runs the frozen install, lint, and build that
 * must pass before a push.
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const groups = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const errors = [];

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function readBunLock(path) {
  // bun.lock is JSONC: JSON plus trailing commas.
  const text = readFileSync(path, 'utf8').replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(text);
}

function compare(label, expected, actual) {
  for (const group of groups) {
    const want = expected[group] ?? {};
    const got = actual?.[group] ?? {};
    for (const [name, spec] of Object.entries(want)) {
      if (got[name] !== spec) {
        errors.push(`${label} ${group}.${name}: package.json=${spec} lock=${got[name] ?? '(missing)'}`);
      }
    }
    for (const name of Object.keys(got)) {
      if (!(name in want)) errors.push(`${label} ${group}.${name}: present in lock, absent in package.json`);
    }
  }
}

const pkg = readJson(join(root, 'package.json'));

const bunLockPath = join(root, 'bun.lock');
if (!existsSync(bunLockPath)) {
  errors.push('bun.lock is missing');
} else {
  compare('bun.lock', pkg, readBunLock(bunLockPath).workspaces?.['']);
}

const npmLockPath = join(root, 'package-lock.json');
if (existsSync(npmLockPath)) {
  compare('package-lock.json', pkg, readJson(npmLockPath).packages?.['']);
}

if (errors.length > 0) {
  console.error('LOCKFILE DESYNC — do not push. Regenerate the lockfile(s) in the same change as package.json:');
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log('lockfiles in sync with package.json');

if (process.argv.includes('--full')) {
  const steps = [
    ['bun', ['install', '--frozen-lockfile', '--ignore-scripts']],
    ['npm', ['run', 'lint']],
    ['npm', ['run', 'build']],
  ];
  for (const [command, args] of steps) {
    console.log(`\n$ ${command} ${args.join(' ')}`);
    const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
    if (result.status !== 0) {
      console.error(`deploy gate failed at: ${command} ${args.join(' ')}`);
      process.exit(result.status ?? 1);
    }
  }
  console.log('\ndeploy gate passed: locks synced, frozen install, lint, build');
}

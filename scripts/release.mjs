#!/usr/bin/env bun
/**
 * Semantic version release helper for Banco Matto.
 * Usage:
 *   bun scripts/release.mjs <patch|minor|major> [--notes "Short note"] [--no-build]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const pkgPath = path.join(rootDir, 'package.json');

const args = process.argv.slice(2);
const kind = args.find((a) => !a.startsWith('-'));

if (kind !== 'patch' && kind !== 'minor' && kind !== 'major') {
  console.error(
    'Usage: bun scripts/release.mjs <patch|minor|major> [--notes "Short note"] [--no-build]',
  );
  process.exit(1);
}

let notes;
let skipBuild = false;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--no-build') {
    skipBuild = true;
  } else if (arg === '--notes' && i + 1 < args.length) {
    notes = args[++i];
  } else if (arg.startsWith('--notes=')) {
    notes = arg.slice('--notes='.length);
  }
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const base = String(pkg.version || '0.0.0').split(/[-+]/)[0];
const parts = base.split('.').map(Number);

if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n) || n < 0)) {
  console.error(`Invalid current semver version in package.json: ${pkg.version}`);
  process.exit(1);
}

let [major, minor, patch] = parts;
if (kind === 'major') {
  major += 1;
  minor = 0;
  patch = 0;
} else if (kind === 'minor') {
  minor += 1;
  patch = 0;
} else {
  patch += 1;
}

const nextVersion = `${major}.${minor}.${patch}`;
const prevVersion = pkg.version;
pkg.version = nextVersion;

if (notes !== undefined) {
  const trimmed = notes.trim();
  if (trimmed) {
    pkg.releaseNotes = trimmed;
  } else {
    delete pkg.releaseNotes;
  }
} else {
  delete pkg.releaseNotes;
}

fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
console.log(`Bumped Banco Matto version: ${prevVersion} -> ${nextVersion}`);
if (pkg.releaseNotes) {
  console.log(`Release notes: ${pkg.releaseNotes}`);
}

if (!skipBuild) {
  console.log('Running production build (bun run build)...');
  const proc = Bun.spawnSync(['bun', 'run', 'build'], {
    cwd: rootDir,
    stdio: ['inherit', 'inherit', 'inherit'],
  });
  if (proc.exitCode !== 0) {
    process.exit(proc.exitCode ?? 1);
  }
}

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const BUILD_ROOTS = [
  resolve(ROOT, '.next/static'),
  resolve(ROOT, '.next/server/app'),
];
const TEXT_EXTENSIONS = new Set(['.css', '.html', '.js', '.json', '.map', '.txt']);
const FORBIDDEN_CONTENT = /coengtada|ctda\.wasm|_ctda_(?:init|correct|predict_json)/i;

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

for (const buildRoot of BUILD_ROOTS) {
  assert.ok(existsSync(buildRoot), `Missing production build directory: ${buildRoot}`);
}

const files = BUILD_ROOTS.flatMap(walk);
const wasmFiles = files.filter((path) => extname(path) === '.wasm');
assert.deepEqual(
  wasmFiles,
  [],
  `Development-only WASM reached the production build:\n${wasmFiles.map((path) => relative(ROOT, path)).join('\n')}`,
);

const leakedReferences = files
  .filter((path) => TEXT_EXTENSIONS.has(extname(path)))
  .filter((path) => FORBIDDEN_CONTENT.test(readFileSync(path, 'utf8')))
  .map((path) => relative(ROOT, path));
assert.deepEqual(
  leakedReferences,
  [],
  `COENG audit engine reference reached the production build:\n${leakedReferences.join('\n')}`,
);

console.log(`Production asset guard passed (${files.length} files inspected).`);

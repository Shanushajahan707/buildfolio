// Transpile-only production build for memory-constrained hosts (Render free tier).
// `tsc -p tsconfig.build.json` type-checks the whole program and exceeds the
// ~512MB container budget; emit is deterministic because the codebase already
// compiles under `isolatedModules`. Type checking still runs via `npm run typecheck`.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');
const outDir = join(root, 'dist');

const configPath = join(root, 'tsconfig.build.json');
const { config } = ts.readConfigFile(configPath, ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config, ts.sys, root, undefined, configPath);
// transpileModule can't see the package.json "type": "module" scope, so
// NodeNext would emit CommonJS — force ESM emit to match the runtime.
const options = {
  ...parsed.options,
  sourceMap: true,
  module: ts.ModuleKind.ES2022,
};

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      yield* walk(full);
    } else if (entry.endsWith('.ts') && !entry.endsWith('.d.ts') && !entry.endsWith('.test.ts')) {
      yield full;
    }
  }
}

let emitted = 0;
for (const file of walk(srcDir)) {
  const source = readFileSync(file, 'utf8');
  const result = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: options,
    reportDiagnostics: false,
  });
  const rel = relative(srcDir, file).replace(/\.ts$/, '.js');
  const target = join(outDir, rel);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, result.outputText);
  if (result.sourceMapText) {
    writeFileSync(`${target}.map`, result.sourceMapText);
  }
  emitted += 1;
}

console.log(`build: transpiled ${emitted} files to dist/`);

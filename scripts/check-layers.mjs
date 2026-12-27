import { readFileSync, readdirSync } from 'node:fs';
import { posix as path } from 'node:path';
import { fileURLToPath } from 'node:url';
import { files } from './copy-framework.mjs';

const root = fileURLToPath(new URL('../src/framework/', import.meta.url));
const allowed = {
  foundation: ['foundation'],
  runtime: ['foundation', 'runtime'],
  platform: ['foundation', 'platform'],
  ui: ['foundation', 'ui'],
  shell: ['foundation', 'runtime', 'platform', 'ui', 'shell'],
};
// Standalone controls can measure their own surface and persist panel preferences.
const uiAdapters = new Set(['platform/viewport.ts', 'platform/storage.ts']);
const errors = [];
const sources = new Set();
const graph = new Map();
let typeEdges = 0;

function collect(directory = '') {
  for (const entry of readdirSync(path.join(root, directory), { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) collect(file);
    else if (/\.(?:tsx?|m?js|json)$/.test(file)) sources.add(file);
  }
}
collect();
const manifest = new Set(files);
if (manifest.size !== files.length) errors.push('Repeated package path');
for (const file of sources) if (!manifest.has(file)) errors.push('Missing from framework-files.json: ' + file);
for (const file of files) if (!sources.has(file)) errors.push('Invalid package path: ' + file);

// Recognize static import/export declarations (including multiline named lists),
// side-effect imports, dynamic imports and TS import types separately.
function* imports(source) {
  const declaration = /^\s*(?:import|export)\s+(?:(type)\s+)?(?:(?:([\w$]+)\s*,?\s*)?(?:\*\s*(?:as\s+[\w$]+)?|\{([^}]*)\})?\s+from\s*)?['"]([^'"]+)['"]/gm;
  for (const [, type, binding, names, name] of source.matchAll(declaration)) {
    const named = names?.split(',').map(item => item.trim()).filter(Boolean);
    const onlyTypes = !!type || (!binding && named?.length && named.every(item => /^type\s+/.test(item)));
    yield { name, onlyTypes };
  }
  for (const [, type, name] of source.matchAll(/\b(typeof\s+)?import\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    yield { name, onlyTypes: !!type };
  }
}

for (const file of sources) {
  if (!/\.tsx?$/.test(file) || file.endsWith('.d.ts')) continue;
  const layer = file === 'runtime.ts' ? 'runtime' : file.split('/')[0];
  if (file.includes('/') && !Object.hasOwn(allowed, layer)) errors.push('Unknown framework layer: ' + file);
  const edges = new Set();
  graph.set(file, edges);
  const source = readFileSync(path.join(root, file), 'utf8');
  for (const { name, onlyTypes } of imports(source)) {
    if (!name.startsWith('.')) {
      if (name.startsWith('maomi-ui')) errors.push(file + ' imports the package or extension ' + name);
      if (!onlyTypes && ['runtime', 'foundation'].includes(layer) && name.startsWith('nsh/')) {
        errors.push(file + ' directly imports ' + name);
      }
      continue;
    }
    const base = path.join(path.dirname(file), name);
    const target = [base, base + '.ts', base + '.tsx', base + '.js', base + '/index.ts', base + '/index.tsx']
      .find(candidate => sources.has(candidate));
    if (!target) {
      errors.push(file + ' has an external or unresolved reference: ' + name);
      continue;
    }
    if (onlyTypes) {
      typeEdges++;
      continue;
    }
    edges.add(target);
    if (layer === 'ui' && uiAdapters.has(target)) continue;
    if (allowed[layer] && !allowed[layer].includes(target.split('/')[0]) && !target.endsWith('.json')) {
      errors.push(file + ' crosses layer boundary to ' + target);
    }
  }
}

const visited = new Set();
const active = [];
function visit(file) {
  const cycle = active.indexOf(file);
  if (cycle !== -1) {
    errors.push('Cycle: ' + [...active.slice(cycle), file].join(' -> '));
    return;
  }
  if (visited.has(file)) return;
  visited.add(file);
  active.push(file);
  for (const target of graph.get(file) ?? []) visit(target);
  active.pop();
}
for (const file of graph.keys()) visit(file);

console.log(graph.size + ' TS modules, ' + typeEdges + ' type-only references, ' + sources.size + ' package files');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}

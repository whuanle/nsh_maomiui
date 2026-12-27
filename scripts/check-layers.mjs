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
const uiAdapters = new Map([
  ['ui/layout/layout.tsx', ['platform/viewport.ts', 'platform/storage.ts']],
  ['ui/composites/feedback.tsx', ['platform/viewport.ts']],
]);
const primitives = new Set(['batch', 'cleanup', 'computed', 'context', 'effect', 'signal', 'untracked']);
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

// Mask strings and comments before reading declarations. Keep line breaks so a
// trailing comment cannot absorb the next declaration. TSX uses the same imports.
function* imports(source) {
  const strings = [];
  const literals = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'|\x60(?:\\.|[^\x60\\])*\x60/g;
  const code = source.replace(literals, literal => {
    if (literal.startsWith('/')) return ' ';
    strings.push(literal.slice(1, -1));
    return '"' + (strings.length - 1) + '"';
  });
  const declaration = /\b(?:import|export)\b\s*(?:(type)\b\s*)?(?:(?:([\w$]+)\s*,?\s*)?(?:\*\s*(?:as\s+[\w$]+)?|\{([^}]*)\})?\s*\bfrom\s*)?"(\d+)"/g;
  for (const [, type, binding, names, index] of code.matchAll(declaration)) {
    const named = names?.split(',').map(item => item.trim()).filter(Boolean);
    const onlyTypes = !!type || (!binding && named?.length && named.every(item => /^type\s+/.test(item)));
    const values = named?.filter(item => !/^type\s+/.test(item)).map(item => item.split(/\s+/)[0]);
    yield { name: strings[index], onlyTypes, values: binding ? undefined : values };
  }
  for (const match of code.matchAll(/\bimport\s*\(\s*"(\d+)"\s*[,)]/g)) {
    const prefix = code.slice(0, match.index);
    const qualified = /^\s*\./.test(code.slice(match.index + match[0].length));
    const onlyTypes = /\btypeof\s*$/.test(prefix)
      || (qualified && /(?:\btype\s+\w+\s*=|[:<])\s*$/.test(prefix));
    yield { name: strings[match[1]], onlyTypes };
  }
}

for (const file of sources) {
  if (!/\.(?:tsx?|m?js)$/.test(file) || file.endsWith('.d.ts')) continue;
  const layer = file === 'runtime.ts' ? 'runtime' : file.split('/')[0];
  if (file.includes('/') && !Object.hasOwn(allowed, layer)) errors.push('Unknown framework layer: ' + file);
  const edges = new Set();
  graph.set(file, edges);
  const source = readFileSync(path.join(root, file), 'utf8');
  for (const { name, onlyTypes, values } of imports(source)) {
    if (!name.startsWith('.')) {
      if (name.startsWith('maomi-ui')) errors.push(file + ' imports the package or extension ' + name);
      if (!onlyTypes && ['runtime', 'foundation'].includes(layer)) {
        if (name !== 'nsh' || !values?.every(value => primitives.has(value))) {
          errors.push(file + ' imports a host dependency: ' + name + ' ' + (values ?? []).join(', '));
        }
      }
      continue;
    }
    const base = path.join(path.dirname(file), name);
    const target = [base, base + '.ts', base + '.tsx', base + '.js', base + '.mjs', base + '/index.ts', base + '/index.tsx']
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
    if (uiAdapters.get(file)?.includes(target)) continue;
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

console.log(graph.size + ' source modules, ' + typeEdges + ' type-only references, ' + sources.size + ' package files');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}

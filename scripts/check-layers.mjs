import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { posix as path } from 'node:path';
import { fileURLToPath } from 'node:url';
import { files } from './copy-framework.mjs';
import { checkCoreVersion, checkExtensionVersion } from './package-versions.mjs';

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

// Include type-only edges. Workbench imports may pass locally yet break the ZIP consumer.
const extensions = fileURLToPath(new URL('../src/extensions/', import.meta.url));
const repo = fileURLToPath(new URL('../', import.meta.url));
const readManifest = directory => JSON.parse(readFileSync(path.join(directory, 'nsh.json'), 'utf8'));
const workspace = readManifest(repo).dependencies;
const core = readManifest(root);
checkCoreVersion(core.version);
const coreEntries = new Set(Object.keys(core.exports));
const publicEntries = new Set();
const packages = new Set();

function checkPackage(info, name, dir) {
  const dep = workspace[name];
  if (info.name !== name || dep?.path !== './' + dir || dep.version !== '=' + info.version) {
    errors.push('Workspace version, name or path mismatch: ' + name);
  }
  packages.add(name);
  if (!(name in info.exports)) errors.push('Missing root entry: ' + name);
  for (const [key, file] of Object.entries(info.exports)) {
    if ((key !== name && !key.startsWith(name + '/')) || publicEntries.has(key) ||
        !/^([\w-]+\/)*[\w-]+\.tsx?$/.test(file) || !existsSync(path.join(repo, dir, file))) {
      errors.push('Invalid entry: ' + key + ' -> ' + file);
    }
    publicEntries.add(key);
  }
}
checkPackage(core, 'maomi-ui', 'src/framework');
if (Object.keys(core.dependencies ?? {}).length) errors.push('Core must be standalone');
for (const entry of readdirSync(extensions, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const directory = path.join(extensions, entry.name);
  const info = readManifest(directory);
  checkExtensionVersion(info.name, info.version, core.version);
  checkPackage(info, 'maomi-ui-' + entry.name, 'src/extensions/' + entry.name);
  if (Object.keys(info.dependencies ?? {}).length !== 1 || info.dependencies['maomi-ui'] !== '=' + core.version) {
    errors.push(info.name + ' must depend only on maomi-ui ' + core.version);
  }
  const pending = [...Object.values(info.exports)];
  const checked = new Set();
  while (pending.length) {
    const file = pending.pop();
    if (checked.has(file)) continue;
    checked.add(file);
    const absolute = path.join(directory, file);
    if (!absolute.startsWith(directory + '/')) {
      errors.push(info.name + ' exports a file outside the package: ' + file);
      continue;
    }
    for (const { name } of imports(readFileSync(absolute, 'utf8'))) {
      // Reusable primitives must not pull visual collections into a consumer's bundle.
      if (entry.name === 'designs' && name.startsWith('.')) {
        const collection = p => p.match(/^collections\/([^/.]+)/)?.[1];
        const target = collection(path.join(path.dirname(file), name));
        if (target && target !== collection(file)) {
          errors.push(info.name + '/' + file + ' imports another design: ' + name);
          continue;
        }
      }
      if (entry.name === 'chat' && file.startsWith('ai/') &&
          (!name.startsWith('.') || !path.join(path.dirname(file), name).startsWith('ai/'))) {
        errors.push(info.name + '/' + file + ' imports outside the headless engine: ' + name);
        continue;
      }
      if (/^nsh(?:\/|$)/.test(name) || coreEntries.has(name)) continue;
      if (name.startsWith('.')) {
        const base = path.join(path.dirname(file), name);
        const local = [base, base + '.ts', base + '.tsx', base + '/index.ts', base + '/index.tsx']
          .find(candidate => !candidate.startsWith('../') && /\.tsx?$/.test(candidate)
            && existsSync(path.join(directory, candidate)));
        if (local) {
          pending.push(local);
          continue;
        }
      }
      errors.push(info.name + '/' + file + ' has an external or unresolved reference: ' + name);
    }
  }
}

for (const name of Object.keys(workspace)) {
  if (/^maomi-(ui|ai)\b/.test(name) && !packages.has(name)) errors.push('Unknown workspace package: ' + name);
}

for (const dir of ['cases/web', 'examples/consumer', 'examples/ai-assistant', 'examples/rust-feedback', 'examples/rust-interop', 'examples/webview-rust']) {
  for (const [name, dep] of Object.entries(readManifest(path.join(repo, dir)).dependencies ?? {})) {
    if (packages.has(name) && dep.version !== workspace[name]?.version) {
      errors.push(dir + '/nsh.json must pin ' + name + ' to ' + workspace[name]?.version);
    }
  }
}

// Check application code and public examples. Framework unit tests can also exercise private modules.
function checkConsumer(file) {
  for (const { name } of imports(readFileSync(path.join(repo, file), 'utf8'))) {
    if (file === 'examples/extensions/legacy.tsx' && ['maomi-ui/editing', 'maomi-ui/plot'].includes(name)) continue;
    if ((/^maomi-(ui|ai)\b/.test(name) && !publicEntries.has(name)) ||
        (name.startsWith('.') && /^src\/(framework|extensions)(\/|$)/.test(path.join(path.dirname(file), name)))) {
      errors.push(file + ' must use a public package entry: ' + name);
    }
  }
}
function checkDirectory(dir) {
  for (const item of readdirSync(path.join(repo, dir), { withFileTypes: true })) {
    if (item.name.startsWith('.')) continue;
    const file = path.join(dir, item.name);
    if (item.isDirectory()) checkDirectory(file);
    else if (/\.tsx?$/.test(file)) checkConsumer(file);
  }
}
for (const file of ['App.tsx', 'src/App.tsx']) checkConsumer(file);
for (const dir of ['src/workbench', 'cases', 'examples/consumer', 'examples/extensions', 'examples/ai-assistant', 'examples/webview-rust']) {
  checkDirectory(dir);
}
console.log(packages.size + ' workspace packages, ' + publicEntries.size + ' public entries');
console.log(graph.size + ' source modules, ' + typeEdges + ' type-only references, ' + sources.size + ' package files');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}

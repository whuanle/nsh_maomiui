// node scripts/build-maomi-docs.mjs [path-to-maomi-docs] [--extract|--sync-en|--locales|--check]
// The TSX shown in each Markdown example is also the source for its Web preview.
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { localizeExamples } from './maomi-docs-i18n.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const mode = process.argv.slice(2).find(a => a.startsWith('--'));
const site = resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? join(root, '../maomi-docs'));
const moduleId = 'nsh__maomiui';
const docs = join(site, 'docs/zh', moduleId);
const dest = join(process.env.MAOMI_DOCS_PUBLIC ?? join(site, 'public'), moduleId);
const output = join(root, 'output/web-docs');
const read = file => readFileSync(file, 'utf8');
const navigation = JSON.parse(read(join(docs, 'map.json')));
const examples = new Map();
const files = new Map();
const wasmSources = new Map();

function addExample(id, source, file) {
  if (examples.has(id) || !source?.includes(`export function ${id}Demo(`)) {
    throw new Error(`Invalid or duplicate example ${id} in ${file}`);
  }
  examples.set(id, source);
  files.set(id, file);
}

for (const group of navigation) {
  for (const { file } of group.children ?? [group]) {
    const markdown = read(join(docs, file));
    // A tab group can place a small, persistent preview alongside its language tabs.
    for (const [, lang, meta, source] of markdown.matchAll(/^```(tsx|rust)([^\r\n]*)\r?\n([\s\S]*?)^\x60{3}\s*$/gm)) {
      const preview = meta.match(/\bpreview\s*=\s*"([A-Za-z][A-Za-z0-9]*)"/)?.[1];
      const wasm = meta.match(/\bwasm\s*=\s*"([A-Za-z][A-Za-z0-9]*)"/)?.[1];
      if (preview && lang === 'tsx') addExample(preview, source.trimEnd(), file);
      if (wasm && lang === 'rust') {
        if (wasmSources.has(wasm)) throw new Error(`Duplicate WebAssembly module ${wasm}`);
        wasmSources.set(wasm, source);
      }
    }
    for (const match of markdown.matchAll(/<div class="nsh-example" id="([A-Za-z][A-Za-z0-9]*)">([\s\S]*?)<\/div>/g)) {
      const [, id, body] = match;
      const source = body.match(/```tsx[^\r\n]*\r?\n([\s\S]*?)\r?\n```/)?.[1];
      if (!body.includes(`src="/${moduleId}/${id}.html"`)) {
        throw new Error(`Invalid preview URL for ${id} in ${file}`);
      }
      addExample(id, source, file);
    }
    if (group.children && !group.guide && !examples.has(file.replace(/\.md$/, ''))) throw new Error(`Missing primary example in ${file}`);
  }
}

if (mode && !['--check', '--extract', '--sync-en', '--locales'].includes(mode)) throw new Error('Unknown mode ' + mode);
const catalog = localizeExamples(site, moduleId, examples, files, mode);
if (mode) {
  if (mode === '--check' || mode === '--locales') catalog.publish(dest);
  process.exit(0);
}

mkdirSync(output, { recursive: true });
const build = mkdtempSync(join(output, 'catalog-'));
const app = join(build, 'app');
mkdirSync(app);
const localPath = file => relative(app, join(root, file)).split(sep).join('/');
const config = JSON.parse(read(join(root, 'cases/web/nsh.json')));
config.name = moduleId;
config.capabilities = { host: ['increment'], picker: true };
config.theme = localPath('theme.json');
const workspace = JSON.parse(read(join(root, 'nsh.json')));
config.dependencies = {};
for (const [name, dependency] of Object.entries(workspace.dependencies)) {
  config.dependencies[name] = { version: dependency.version, path: localPath(dependency.path) };
}
writeFileSync(join(app, 'nsh.json'), JSON.stringify(config, null, 2));
writeFileSync(join(app, 'tsconfig.json'), JSON.stringify({
  extends: './.nsh/tsconfig.json', include: ['*.tsx'],
}, null, 2));
const themeHost = read(join(root, 'cases/web/theme.js')).replace('export function createHost(', 'function createThemeHost(');
if (!themeHost.includes('function createThemeHost(')) throw new Error('Missing NSH theme host factory');
writeFileSync(join(app, 'theme.js'), themeHost + '\n' + read(join(root, 'scripts/maomi-docs-host.js')));
writeFileSync(join(app, 'preview-i18n.ts'), `import { host } from "nsh";
const messages = host.params.messages as Record<string, string>;
export function previewText(key: string): string { return messages[key] ?? key; }
`);
for (const asset of ['dawn.png', 'dawn.mp4', 'tray-timer.svg']) {
  copyFileSync(join(root, 'cases/media', asset), join(app, asset));
}
// Online tutorials can still target the previous published packages. Adapt only the local preview.
const previousEntries = new Map([
  ['maomi-ui-text-view', 'maomi-ui-editor/view'], ['maomi-ui-rich-editor', 'maomi-ui-editor/rich'],
  ['maomi-ui-emoji', 'maomi-ui/emoji'], ['maomi-ai', 'maomi-ui-chat/ai'],
  ['maomi-ai/protocols', 'maomi-ui-chat/protocols'], ['maomi-ai/storage', 'maomi-ui-chat/storage'],
]);
for (const [id, source] of examples) {
  const preview = source.replace(/(\bfrom\s+)(["'])(maomi-[\w/-]+)\2/g,
    (all, prefix, quote, name) => previousEntries.has(name) ? prefix + quote + previousEntries.get(name) + quote : all);
  writeFileSync(join(app, id + '.tsx'), preview + '\n');
}

const names = [...examples.keys()];
writeFileSync(join(app, 'App.tsx'), `import { host, mount, token, View } from "nsh";
import { createI18n, I18nProvider } from "maomi-ui";
${names.map(id => `import { ${id}Demo } from "./${id}";`).join('\n')}

function Example() {
  switch (host.params.demo) {
${names.map(id => `    case "${id}": return <${id}Demo />;`).join('\n')}
    default: return <${names[0]}Demo />;
  }
}

// The desktop examples need enough room to show adjacent, draggable panels.
const workspace = /^(ButtonPlayground$|SplitView|ResizablePanel)/.test(String(host.params.demo));
const needsPopupSpace = /^(DatePicker|Select|Combobox)/.test(String(host.params.demo));

const i18n = createI18n({ locale: String(host.params.locale) });
mount(() => (
  <I18nProvider value={i18n}>
  <View style={{ flex: 1, justifyContent: needsPopupSpace ? "flex-start" : "center",
    alignItems: "center", padding: 14, paddingTop: needsPopupSpace ? 24 : 14,
    backgroundColor: token(workspace ? "background" : "card") }}>
    <View style={{ width: "100%", maxWidth: workspace ? 920 : 480 }}>
      <Example />
    </View>
  </View>
  </I18nProvider>
));
`);

const options = { cwd: app, stdio: 'inherit' };
execFileSync('nsh', ['check'], options);
execFileSync('nsh', ['package', '--target', 'web', '.', '--name', 'runtime', '-o', build], options);
const runtime = join(build, 'runtime');
// Install this rustc target once with: rustup target add wasm32-unknown-unknown
for (const [id, source] of wasmSources) {
  const input = join(build, `${id}.rs`);
  writeFileSync(input, source);
  execFileSync('rustc', ['--edition', '2024', '--crate-type', 'cdylib', '--target', 'wasm32-unknown-unknown',
    '-C', 'opt-level=z', '-C', 'panic=abort', '-C', 'strip=symbols', input, '-o', join(runtime, `${id}.wasm`)], options);
}
const page = read(join(runtime, 'index.html'));
if (!page.includes('</head>')) throw new Error('Missing NSH page header');
cpSync(runtime, dest, { recursive: true, filter: file => !/(\.gz|\.br|index\.html)$/.test(file) });
catalog.publish(dest);
for (const demo of names) {
  const html = page.replace('<html lang="en">', '<html lang="zh-CN">')
    .replace('<title>runtime</title>', `<title>${moduleId} · ${demo}</title>`)
    .replace('</head>', `<script type="application/json" id="nsh-params">${JSON.stringify({ demo, scope: catalog.scopes.get(demo) })}</script>\n</head>`);
  writeFileSync(join(dest, demo + '.html'), html);
}
console.log(`Published ${names.length} examples to ${dest}`);

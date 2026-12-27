// node scripts/build-maomi-docs.mjs [path-to-maomi-docs]
// The TSX shown in each Markdown example is also the source for its Web preview.
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const site = resolve(process.argv[2] ?? join(root, '../maomi-docs'));
const moduleId = 'nsh__maomiui';
const docs = join(site, 'docs/zh', moduleId);
const dest = join(site, 'public', moduleId);
const output = join(root, 'output/web-docs');
const read = file => readFileSync(file, 'utf8');
const navigation = JSON.parse(read(join(docs, 'map.json')));
const examples = new Map();
const wasmSources = new Map();

function addExample(id, source, file) {
  if (examples.has(id) || !source?.includes(`export function ${id}Demo(`)) {
    throw new Error(`Invalid or duplicate example ${id} in ${file}`);
  }
  examples.set(id, source);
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
    if (group.children && !examples.has(file.replace(/\.md$/, ''))) throw new Error(`Missing primary example in ${file}`);
  }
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
config.dependencies = {};
for (const dir of ['src/framework', 'src/extensions/editor', 'src/extensions/text-view', 'src/extensions/plot', 'src/extensions/video']) {
  const { name, version } = JSON.parse(read(join(root, dir, 'nsh.json')));
  config.dependencies[name] = { version: '=' + version, path: localPath(dir) };
}
writeFileSync(join(app, 'nsh.json'), JSON.stringify(config, null, 2));
writeFileSync(join(app, 'tsconfig.json'), JSON.stringify({
  extends: './.nsh/tsconfig.json', include: ['*.tsx'],
}, null, 2));
copyFileSync(join(root, 'cases/web/theme.js'), join(app, 'theme.js'));
for (const asset of ['dawn.png', 'dawn.mp4', 'tray-timer.svg']) {
  copyFileSync(join(root, 'cases/media', asset), join(app, asset));
}
for (const [id, source] of examples) writeFileSync(join(app, id + '.tsx'), source + '\n');

const names = [...examples.keys()];
writeFileSync(join(app, 'App.tsx'), `import { host, mount, token, View } from "nsh";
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

mount(() => (
  <View style={{ flex: 1, justifyContent: needsPopupSpace ? "flex-start" : "center",
    alignItems: "center", padding: 14, paddingTop: needsPopupSpace ? 24 : 14,
    backgroundColor: token(workspace ? "background" : "card") }}>
    <View style={{ width: "100%", maxWidth: workspace ? 920 : 480 }}>
      <Example />
    </View>
  </View>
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
for (const demo of names) {
  const html = page.replace('<html lang="en">', '<html lang="zh-CN">')
    .replace('<title>runtime</title>', `<title>${moduleId} · ${demo}</title>`)
    .replace('</head>', `<script type="application/json" id="nsh-params">${JSON.stringify({ demo })}</script>\n</head>`);
  writeFileSync(join(dest, demo + '.html'), html);
}
console.log(`Published ${names.length} examples to ${dest}`);

import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, 'output/web-docs');
const templates = join(root, 'docs/web');
const runtime = join(output, 'runtime');
const demos = JSON.parse(readFileSync(join(templates, 'examples.json'), 'utf8'));

mkdirSync(output, { recursive: true });
execFileSync('nsh', ['package', '--target', 'web', 'cases/web', '--name', 'runtime', '-o', output], {
  cwd: root, stdio: 'inherit',
});

// Each document uses the same NSH bundle and passes its example via host.params.
const page = readFileSync(join(runtime, 'index.html'), 'utf8');
if (!page.includes('</head>')) throw new Error('Missing NSH page header');
for (const demo of demos) {
  const params = JSON.stringify({ demo: demo.name });
  const html = page.replace('</head>', '<script type="application/json" id="nsh-params">' + params + '</script>\n</head>')
    .replace('<html lang="en">', '<html lang="zh-CN">')
    .replace('<title>runtime</title>', '<title>Maomi UI · ' + demo.name + '</title>');
  writeFileSync(join(runtime, demo.name + '.html'), html);
  demo.source = readFileSync(join(root, 'cases/web', demo.name + '.tsx'), 'utf8').trim();
}
for (const file of ['index.html', 'gallery.css', 'gallery.js']) {
  copyFileSync(join(templates, file), join(output, file));
}
writeFileSync(join(output, 'examples.json'), JSON.stringify(demos));
console.log('Web docs: ' + output);

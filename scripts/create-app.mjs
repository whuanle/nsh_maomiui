import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { appSchemes } from '../src/framework/app-schemes.mjs';

const scripts = dirname(fileURLToPath(import.meta.url));
const root = dirname(scripts);
const sample = join(root, 'examples/consumer');
const framework = join(root, 'src/framework');
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const usage = [
  'node scripts/create-app.mjs <directory> [--template minimal|workbench] [--name <name>] [--id <app.id>] [--scheme <protocol>]',
  '  --scheme    Custom URL scheme without ://, repeat for aliases',
  '  minimal     Counter with an imported component style sheet (default)',
  '  workbench   Settings, order search, shipping confirmation and tests',
].join('\n');

function createApp() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      template: { type: 'string', default: 'minimal' },
      name: { type: 'string' },
      id: { type: 'string' },
      scheme: { type: 'string', multiple: true, default: [] },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  if (positionals.length !== 1 || !positionals[0].trim()) throw new Error(usage);
  if (!['minimal', 'workbench'].includes(values.template)) throw new Error(usage);

  const target = resolve(positionals[0]);
  if (existsSync(target)) throw new Error('Directory already exists: ' + target);
  const name = (values.name ?? basename(target)).trim();
  if (!name) throw new Error('The application name cannot be blank.');
  const slug = basename(target).toLowerCase().replace(/[^a-z0-9]/g, '');
  const id = values.id ?? 'com.example.' + (/^[a-z]/.test(slug) ? slug : 'app' + slug);
  if (!/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)+$/.test(id)) {
    throw new Error('Use a reverse-domain app id such as com.example.orders.');
  }

  const files = readJson(join(scripts, 'framework-files.json'));
  const library = readJson(join(framework, 'nsh.json'));
  const manifest = readJson(join(sample, 'nsh.json'));
  const schemes = appSchemes(values.scheme);
  manifest.schemes = schemes;
  manifest.name = name;
  manifest.id = id;
  manifest.dependencies[library.name] = { version: '=' + library.version, path: './vendor/maomi-ui' };

  // Publish the whole project in one rename, so a failed copy can be retried at the same path.
  const parent = dirname(target);
  mkdirSync(parent, { recursive: true });
  const staging = mkdtempSync(join(parent, '.maomi-app-'));
  try {
    const vendor = join(staging, 'vendor/maomi-ui');
    mkdirSync(vendor, { recursive: true });
    for (const file of files) {
      if (basename(file) !== file || file === '..') throw new Error('Unexpected package file: ' + file);
      copyFileSync(join(framework, file), join(vendor, file));
    }
    const copy = (file, to = file) => copyFileSync(join(sample, file), join(staging, to));
    copy('tsconfig.json');
    copy('mac.styles.ts');
    copyFileSync(join(root, 'theme.json'), join(staging, 'theme.json'));
    if (values.template === 'minimal') {
      copy('Minimal.tsx', 'App.tsx');
    } else {
      for (const file of ['App.tsx', 'Minimal.tsx', 'Page.tsx', 'OrdersPage.tsx', 'SettingsPage.tsx', 'ShipDialog.tsx']) {
        copy(file);
      }
      copy('consumer.spec.tsx', 'consumer.test.tsx');
    }
    writeFileSync(join(staging, 'nsh.json'), JSON.stringify(manifest, null, 2) + '\n');
    renameSync(staging, target);
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    throw error;
  }
  console.log('Created ' + name + ' (' + id + ') in ' + target);
  if (schemes.length) console.log('Windows ZIP: node vendor/maomi-ui/package-windows.mjs');
  for (const scheme of schemes) {
    console.log('After packaging and registration, open ' + scheme + '://' + (values.template === 'minimal' ? 'counter' : 'orders'));
  }
  console.log('Run nsh check and nsh run in the new project directory.');
}

try {
  createApp();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

// Run from the app root. No inspector code is linked into the app.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createSemanticReader, parseGridCellID } from '../src/framework/ui/grid-semantics.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    press: { type: 'string', multiple: true, default: [] },
    wait: { type: 'string' }, size: { type: 'string', default: '1280x800' },
    names: { type: 'boolean' }, headless: { type: 'boolean' },
  },
});
if (positionals.length > 1 || !/^\d{2,4}x\d{2,4}$/.test(values.size)) {
  throw new Error('Usage: node scripts/inspect-ui.mjs [App.tsx] [--size 1280x800] [--press id:nav-orders] [--wait id:orders-search] [--names] [--headless]');
}
const [width, height] = values.size.split('x').map(Number);
const entry = positionals[0] ?? 'App.tsx';
mkdirSync('output/inspection', { recursive: true });
const directory = mkdtempSync('output/inspection/capture-');
const target = values.headless ? [] : ['--target', 'windows'];

// nsh test evaluates this function in its own JS engine. Keep parameters as data.
async function capture(app, { width, height, press, wait, names, image }) {
  await app.setViewport(width, height);
  for (const selector of press) {
    await app.waitFor(selector);
    if (app.count(selector) !== 1) throw new Error('Ambiguous selector: ' + selector);
    await app.press(selector);
  }
  if (wait) await app.waitFor(wait);
  const windows = image ? app.windowIds() : [];
  if (image && (windows.length > 1 || (windows.length && windows[0] !== 'main'))) {
    throw new Error('Pick a single main window for image inspection');
  }
  const size = image && windows.length ? app.window('main').state().contentBounds.size : { width, height };
  const layout = app.layoutTree();
  const semantics = app.accessibility();
  const counts = new Map();
  function visit(nodes, callback) {
    for (const node of nodes) {
      if (node.testID) callback(node, node.testID);
      visit(node.children, callback);
    }
  }
  visit(layout, (_, id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  visit(layout, (node, id) => {
    const selector = 'id:' + id;
    if (counts.get(id) !== 1) { node.issue = 'duplicate-id'; return; }
    if (id.includes('>>') || id.startsWith('/') || app.count(selector) !== 1) {
      node.issue = 'unresolved-id';
      return;
    }
    const accessible = app.accessibility(selector);
    if (accessible) {
      const { children, ...state } = accessible;
      node.state = state;
      // An ID can name a container. Do not pretend its child's role belongs to it.
      if (!state.role && children.length === 1 && children[0].role) node.childRole = children[0].role;
    }
    node.style = app.viewStyle(selector);
  });
  if (image) await app.screenshot(image);
  const omit = new Set(['description', 'value', ...(names ? [] : ['name', 'label'])]);
  const json = JSON.stringify({ size, windows, layout, semantics }, (k, v) => omit.has(k) ? undefined : v);
  console.log('MAOMI_SNAPSHOT ' + json);
}

const options = { ...values, width, height, image: values.headless ? null : directory + '/window.png' };
const result = spawnSync('nsh', ['test', entry, ...target], {
  input: `await (${capture})(app, ${JSON.stringify(options)})`,
  encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 90000,
});
if (result.error) throw result.error;
const output = result.stdout + '\n' + result.stderr;
const match = /^MAOMI_SNAPSHOT (.+)$/m.exec(output);
if (result.status !== 0 || !match) throw new Error(output.replace(/^MAOMI_SNAPSHOT .+$/gm, ''));
const snapshot = JSON.parse(match[1]);
// Keep the raw accessibility tree. Only group cells whose encoded identity
// also agrees with the actual owning grid in the layout tree.
const groups = new Map();
const targets = [];
function collect(nodes, parentGrid) {
  for (const node of nodes) {
    const id = node.testID;
    const owner = node.state?.role === 'grid' ? id : parentGrid;
    const identity = id && parseGridCellID(id);
    if (identity) {
      const { grid, row, column } = identity;
      if (!owner || grid !== owner || node.issue || !node.state || node.hidden) {
        node.issue ??= 'unverified-cell';
      } else {
        const group = JSON.stringify([grid, row]);
        if (!groups.has(group)) groups.set(group, { grid, row, columns: [] });
        groups.get(group).columns.push(column);
        targets.push({ id, name: node.state.name });
      }
    }
    collect(node.children, owner);
  }
}
collect(snapshot.layout);
const reader = createSemanticReader();
reader.capture(targets);
snapshot.gridRows = [...groups.values()].map(({ grid, row, columns }) => ({
  grid, row, ...reader.row(grid, row, columns),
}));
writeFileSync(directory + '/snapshot.json', JSON.stringify(snapshot, null, 2));
console.log(resolve(directory, 'snapshot.json'));
if (!values.headless) {
  const template = readFileSync(new URL('./inspect-ui.html', import.meta.url), 'utf8');
  const data = JSON.stringify(snapshot).replaceAll('<', '\\u003c');
  writeFileSync(directory + '/index.html', template.replace('/*SNAPSHOT*/', () => data));
  console.log(resolve(directory, 'index.html'));
}

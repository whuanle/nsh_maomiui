// Dev-only staging. The application entry and the distributed package never
// import inspector code, and all source positions refer to the original TSX.
import { createRequire } from 'node:module';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const build = resolve(root, '.nsh/inspector-build');
const out = resolve(build, 'workbench');
const require = createRequire(resolve(build, 'prepare.cjs'));
const ts = require('typescript');
mkdirSync(out, { recursive: true });
for (const name of ['src', 'cases', 'examples/consumer/mac.styles.ts', 'App.tsx', 'theme.json', 'tsconfig.json', 'bench/data-table/windows-results.ts']) {
  cpSync(resolve(root, name), resolve(out, name), { recursive: true });
}
const manifest = JSON.parse(readFileSync(resolve(root, 'nsh.json'), 'utf8'));
writeFileSync(resolve(out, 'nsh.json'), JSON.stringify({
  ...manifest, name: 'Maomi DevTools', id: manifest.id + '.inspector.tree', schemes: [],
}));
for (const file of ['Inspector.tsx', 'InspectorIcon.tsx', 'SourcePane.tsx', 'probes.ts', 'config.ts', 'tree.ts', 'inspector-i18n.ts']) {
  cpSync(new URL(file, import.meta.url), resolve(out, 'src', file));
}

function change(path, before, after) {
  const file = resolve(out, path);
  const source = readFileSync(file, 'utf8');
  if (!source.includes(before)) throw new Error('Missing inspector hook in ' + path);
  writeFileSync(file, source.replace(before, after));
}

// Store each original document once, only in this dedicated developer target.
// TS and the native editor both use zero-based UTF-16 columns.
const documents = {};
const locations = [];
const shell = 'src/workbench/application/AppShell.tsx';
let shellOrigin, windowOrigin;
function instrument(path) {
  const source = readFileSync(resolve(root, path), 'utf8').replace(/\r\n?/g, '\n');
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function origin(node, kind, owner) {
    const from = node.getStart(file), to = node.end;
    const start = file.getLineAndCharacterOfPosition(from);
    const end = file.getLineAndCharacterOfPosition(to);
    documents[path] = source;
    const site = locations.push([from, to, start.line, start.character, end.line, end.character]) - 1;
    return { kind, owner, path, line: start.line + 1, site };
  }
  const tags = new Map();
  const components = new Set();
  for (const stmt of file.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name) components.add(stmt.name.text);
    if (ts.isImportDeclaration(stmt) && stmt.moduleSpecifier.text.startsWith('.')) {
      for (const imported of stmt.importClause?.namedBindings?.elements ?? []) components.add(imported.name.text);
    }
    if (!ts.isImportDeclaration(stmt) || !['nsh', 'nsh/base'].includes(stmt.moduleSpecifier.text)) continue;
    for (const imported of stmt.importClause?.namedBindings?.elements ?? []) {
      const tag = (imported.propertyName ?? imported.name).text;
      if (['View', 'Scroll', 'Text', 'Input', 'Button', 'Tab', 'Select', 'Checkbox', 'Switch', 'Canvas'].includes(tag)) {
        tags.set(imported.name.text, tag);
      }
    }
  }
  const edits = [];
  function walk(node, owner) {
    // NSH requires a tooltip element directly. A provider in this slot breaks it.
    if (ts.isJsxAttribute(node) && node.name.getText(file) === 'tooltip') return;
    if (ts.isFunctionDeclaration(node) && node.name) {
      owner = node.name.text;
      if (path === shell && owner === 'AppShell') shellOrigin = origin(node, owner, 'App');
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(file);
      const kind = tags.get(tag);
      const element = ts.isJsxOpeningElement(node) ? node.parent : node;
      if (path === shell && tag === 'CustomWindow') windowOrigin = origin(element, 'Window', owner);
      const attributes = node.attributes.properties;
      const attr = key => attributes.find(p => ts.isJsxAttribute(p) && p.name.getText(file) === key);
      const ref = attr('ref');
      const host = kind && (!ref || ref.initializer?.expression) && !attributes.some(ts.isJsxSpreadAttribute);
      // Providers add an owner, never a layout box. Each live instance gets
      // its own identity even inside repeated rows and deferred slots.
      if (host || (components.has(tag) && !['CustomWindow', 'CommandScope', 'Window', 'AppShell'].includes(tag))) {
        const meta = JSON.stringify(origin(element, kind ?? tag, owner));
        const id = attr('testID')?.initializer;
        const label = !host && id && ts.isStringLiteral(id) ? ' label={' + JSON.stringify(id.text) + '}' : '';
        edits.push([element.getStart(file), element.getStart(file), '<MaomiTrace origin={' + meta + '}' + label + '>']);
        edits.push([element.end, element.end, '</MaomiTrace>']);
      }
      if (host) {
        for (const key of ['testID', 'role', 'accessibilityLabel', 'disabled', 'selected', 'style']) {
          const a = attr(key);
          if (!a) continue;
          const value = a.initializer;
          const code = value?.expression?.getText(file) ?? (value ? JSON.stringify(value.text) : 'true');
          if (code && !code.includes('<') && !code.includes('=>')) {
            edits.push([a.getStart(file), a.end, key + '={__capture("' + key + '", (' + code + '))}']);
          }
        }
        const old = ref ? ref.initializer.expression.getText(file) : '';
        const offset = ref ? ref.getStart(file) : node.tagName.end;
        edits.push([offset, ref?.end ?? offset, ' ref={__inspect(' + old + ')}']);
      }
    }
    ts.forEachChild(node, child => walk(child, owner));
  }
  walk(file, 'App');
  if (!edits.length) return;
  let code = source;
  for (const [start, end, text] of edits.sort((a,b) => a[0]-b[0]).reverse()) code = code.slice(0, start) + text + code.slice(end);
  const module = relative(dirname(resolve(out, path)), resolve(out, 'src/probes')).replaceAll('\\', '/');
  writeFileSync(resolve(out, path), 'import { inspect as __inspect, capture as __capture, MaomiTrace } from "' + (module.startsWith('.') ? module : './' + module) + '";\n' + code);
}

for (const name of readdirSync(resolve(root, 'src/workbench'), { recursive: true })) {
  if (name.endsWith('.tsx')) instrument('src/workbench/' + name.replaceAll('\\', '/'));
}
for (const name of ['controls/controls', 'composites/composites', 'composites/filters']) {
  instrument('src/framework/ui/' + name + '.tsx');
}
instrument('src/App.tsx');
change('App.tsx', 'import { mount }', 'import "./src/config";\nimport { mount }');
change('src/App.tsx', 'import { signal } from "nsh";',
  'import { locale as systemLocale, signal } from "nsh";\nimport { inspectorLocale } from "./inspector-i18n";');
change('src/App.tsx', 'initial: workspace.overview', 'initial: orders, locale: inspectorLocale(systemLocale())');
change('src/App.tsx', 'locale: "zh-CN", density: "standard"', 'locale: inspectorLocale(systemLocale()), density: "standard"');
if (!shellOrigin || !windowOrigin) throw new Error('Missing inspector main window source');
writeFileSync(resolve(out, 'src/source-index.ts'),
  'export const documents: Record<string, string> = ' + JSON.stringify(documents) + ';\n' +
  'export const locations: [number, number, number, number, number, number][] = ' + JSON.stringify(locations) + ';\n' +
  'export const shellOrigin = ' + JSON.stringify(shellOrigin) + ';\n' +
  'export const windowOrigin = ' + JSON.stringify(windowOrigin) + ';\n');
change(shell, 'export interface AppShellProps', 'import { InspectorDock, inspectorCommands } from "../../Inspector";\nexport interface AppShellProps');
change(shell, 'const menuItems = () => [', 'const menuItems = () => [\n    ...inspectorCommands.items(i18n.locale()),');
change(shell, 'const select = (id: string) => {', 'const select = (id: string) => {\n    inspectorCommands.select(id);');
change(shell, '      <CommandScope commands={[jump]}>{content()}</CommandScope>',
  '      <CommandScope commands={[jump]}><InspectorDock route={route()}>{content()}</InspectorDock></CommandScope>');
change(shell, 'id="main" title={i18n.t("app.title")}', 'id="main" title={i18n.t("app.title") + " · Maomi DevTools"}');
console.log(out);

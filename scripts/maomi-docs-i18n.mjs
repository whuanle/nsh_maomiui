import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { frameworkMessages, parseLocalePack } from '../src/framework/foundation/i18n.ts';

const read = path => readFileSync(path, 'utf8');
const json = value => JSON.stringify(value, null, 2) + '\n';
const keyFor = text => createHash('sha256').update(text).digest('hex').slice(0, 12);
const placeholders = value => (value.match(/\{\w+\}/g) ?? []).sort().join();

// These portable packs use public message keys, separate from the hashed demo strings.
function publishLocalePacks(ts, site, dest, mode) {
  const dir = join(dest, 'language-packs');
  if (mode !== '--check') mkdirSync(dir, { recursive: true });
  function emit(name, content) {
    const path = join(dir, name);
    if (mode === '--check') {
      if (read(path).replaceAll('\r\n', '\n') !== content) throw new Error('Stale language pack asset: ' + name);
    } else writeFileSync(path, content);
  }
  const sample = parseLocalePack(read(new URL('../examples/locale-packs/fr-FR.json', import.meta.url)));
  for (const pack of [
    { locale: 'zh-CN', direction: 'ltr', messages: frameworkMessages.zh },
    { locale: 'en-US', direction: 'ltr', messages: frameworkMessages.en },
    sample,
  ]) emit(pack.locale + '.json', json(parseLocalePack(pack)));

  // Embed the same validator and dictionaries so the saved page also works offline.
  const source = read(new URL('../src/framework/foundation/i18n.ts', import.meta.url));
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, removeComments: true,
  } });
  const page = read(join(site, 'docs/tools/maomi-ui-locales/editor.html')).replaceAll('\r\n', '\n');
  emit('editor.html', page.replace('/* maomi-i18n */', () => outputText.replace(/<\/script/gi, '<\\/script')));
}

// Translate only the TSX literals that are actually compiled as previews.
// Keep the bilingual switch demo's two dictionaries intact.
function literals(ts, id, source) {
  const file = ts.createSourceFile(id + '.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (file.parseDiagnostics.length) throw new Error('Invalid TSX in ' + id);
  const result = [];
  function visit(node) {
    if (id === 'I18nProviderSwitch' && ts.isVariableDeclaration(node) && node.name.getText(file) === 'zh') return;
    const jsx = ts.isJsxText(node);
    if ((jsx || ts.isStringLiteralLike(node)) &&
        (/\p{Script=Han}/u.test(node.text) || node.text === 'zh-CN')) {
      if (ts.isLiteralTypeNode(node.parent) || node.parent.name === node) {
        throw new Error(id + ': use stable identifiers for types and property names: ' + node.text);
      }
      result.push({
        start: jsx ? node.pos : node.getStart(file), end: node.end, text: node.text,
        jsx, attr: ts.isJsxAttribute(node.parent),
      });
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return result;
}

function substitute(source, spans, lookup) {
  for (const { start, end, text, jsx, attr } of spans.toReversed()) {
    const value = lookup(text);
    const literal = value === undefined ? 'previewText("' + keyFor(text) + '")' : JSON.stringify(value);
    const plain = value !== undefined && ((jsx && !/[<>{}&]/.test(value)) ||
      (attr && !/["\\&\r\n]/.test(value)));
    const expression = plain ? (jsx ? value : literal)
      : (jsx || attr) ? '{' + literal + '}' : literal;
    source = source.slice(0, start) + expression + source.slice(end);
  }
  return source;
}

export function localizeExamples(site, moduleId, examples, files, mode) {
  const ts = createRequire(join(site, 'package.json'))('typescript');
  const catalog = join(site, 'docs/tools/maomi-ui-locales/en.json');
  const en = existsSync(catalog) ? JSON.parse(read(catalog)) : {};
  const phrases = new Map();
  const spans = new Map();
  const scopes = new Map();
  for (const [id, source] of examples) {
    const scope = files.get(id).replace(/\.md$/, '');
    scopes.set(id, scope);
    const nodes = literals(ts, id, source);
    spans.set(id, nodes);
    for (const { text } of nodes) {
      if (!phrases.has(text)) phrases.set(text, new Set());
      phrases.get(text).add(scope);
    }
  }
  const missing = [...phrases.keys()].filter(text => !Object.hasOwn(en, text) || !en[text]?.trim());
  if (mode === '--extract') {
    mkdirSync(join(site, 'docs/tools/maomi-ui-locales'), { recursive: true });
    for (const text of missing) en[text] = '';
    writeFileSync(catalog, json(en));
    console.log(missing.length + ' pending translations in ' + catalog);
    return;
  }
  if (missing.length) throw new Error('Run --extract and translate ' + missing.length + ' strings: ' + missing.slice(0, 5));
  const packs = new Map([['common', { zh: {}, en: {} }]]);
  for (const scope of scopes.values()) packs.set(scope, { zh: {}, en: {} });
  for (const [text, owners] of phrases) {
    const pack = packs.get(owners.size > 1 ? 'common' : owners.values().next().value);
    const key = keyFor(text);
    if (placeholders(text) !== placeholders(en[text])) throw new Error('Check placeholders: ' + text);
    pack.zh[key] = text;
    pack.en[key] = en[text];
  }
  const pages = new Map();
  for (const [id, source] of examples) {
    const name = files.get(id);
    if (!pages.has(name)) pages.set(name, new Map());
    pages.get(name).set(id, substitute(source, spans.get(id), text => en[text]));
    examples.set(id, 'import { previewText } from "./preview-i18n";\n' +
      substitute(source, spans.get(id), () => undefined));
  }
  if (mode === '--sync-en' || mode === '--check') {
    for (const [name, snippets] of pages) {
      const path = join(site, 'docs/en', moduleId, name);
      const before = read(path);
      const frames = [...before.matchAll(/(?:<iframe\b[^>]*?src="\/nsh__maomiui\/(\w+)\.html\?lang=en"|\bpreview="(\w+)")/g)]
        .map(match => match[1] ?? match[2]);
      if (frames.length !== snippets.size || new Set(frames).size !== snippets.size || frames.some(id => !snippets.has(id))) {
        throw new Error('English preview IDs or URLs do not match ' + name);
      }
      const seen = new Set();
      const after = before.replace(/(^\x60{3}tsx[^\r\n]*\r?\n)([\s\S]*?)(\r?\n^\x60{3})/gm,
        (block, open, code, close) => {
          const id = code.match(/export function (\w+)Demo\(/)?.[1];
          if (!snippets.has(id)) return block;
          if (seen.has(id)) throw new Error('Duplicate example ' + id);
          seen.add(id);
          return open + snippets.get(id).replace(/\r?\n/g, open.endsWith('\r\n') ? '\r\n' : '\n') + close;
        });
      if (seen.size !== snippets.size) throw new Error('Missing English examples in ' + name);
      if (before !== after) {
        if (mode === '--check') throw new Error('Run --sync-en to refresh ' + name);
        writeFileSync(path, after);
      }
    }
  }
  console.log(phrases.size + ' strings across ' + examples.size + ' examples');
  return {
    scopes,
    publish(dest) {
      publishLocalePacks(ts, site, dest, mode);
      if (mode === '--check') {
        for (const [demo, scope] of scopes) {
          const html = read(join(dest, demo + '.html'));
          if (!html.includes(JSON.stringify({ demo, scope }))) throw new Error('Stale preview: ' + demo);
        }
      }
      for (const language of ['zh', 'en']) {
        const dir = join(dest, 'locales', language);
        if (mode !== '--check') mkdirSync(dir, { recursive: true });
        for (const [scope, pack] of packs) {
          const path = join(dir, scope + '.json');
          const content = json(pack[language]);
          if (mode === '--check') {
            if (read(path).replaceAll('\r\n', '\n') !== content) throw new Error('Stale catalog: ' + path);
          } else writeFileSync(path, content);
        }
      }
    },
  };
}

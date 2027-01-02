// Resolve names in the original TSX, before extracting any code. This keeps
// callbacks and locally shadowed variables attached to their actual bindings.
import ts from "typescript";

const parsed = new Map();
function parse(file, read) {
  if (parsed.has(file)) return parsed.get(file);
  const options = { noResolve: true, noLib: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.Latest };
  const host = ts.createCompilerHost(options);
  const source = ts.createSourceFile(file, read(file).replaceAll("\r\n", "\n"), options.target, true);
  host.getSourceFile = name => name === file ? source : undefined;
  const program = ts.createProgram([file], options, host);
  const result = { source, checker: program.getTypeChecker() };
  // The motion cards share a preview area outside the switch that renders
  // each individual control. Keep its actual layout in the standalone demo.
  if (file === "cases/desktop-motion.tsx") {
    function findPreview(node) {
      if (ts.isJsxExpression(node) && node.expression?.getText(source) === "demo") return node.parent;
      return ts.forEachChild(node, findPreview);
    }
    result.preview = findPreview(source);
    if (!result.preview) throw Error("Missing desktop motion preview");
  }
  parsed.set(file, result);
  return result;
}

// The title and code action must belong to the same card, even when its
// attributes span several lines or the titles contain escaped characters.
export function plotCards(file, read) {
  const { source } = parse(file, read);
  const result = [];
  function visit(node) {
    if (!ts.isJsxElement(node) || node.openingElement.tagName.getText(source) !== "ExampleCard") {
      ts.forEachChild(node, visit);
      return;
    }
    const attr = node.openingElement.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.text === "title");
    const pair = attr?.initializer?.expression;
    const actions = node.children.filter(ts.isJsxExpression).map(child => child.expression)
      .filter(call => call && ts.isCallExpression(call) && call.expression.getText(source) === "props.footer");
    const id = actions[0]?.arguments[0];
    if (!pair || !ts.isArrayLiteralExpression(pair) || pair.elements.length !== 2 ||
        !pair.elements.every(el => ts.isStringLiteral(el) && el.text.trim()) ||
        actions.length !== 1 || !id || !ts.isStringLiteral(id)) {
      throw Error("Expected a bilingual title and a single code action on each card in " + file);
    }
    result.push({ id: id.text, title: pair.elements.map(el => el.text) });
  }
  visit(source);
  return result;
}

function byPosition(a, b) { return a.pos - b.pos; }

// Parts are slices into the original file plus just the glue needed to turn
// sibling JSX nodes into a component. Store UTF-16 offsets, never a second TSX body.
function extract(path, read, dependency, { name, start, end, exports }) {
  const { source, checker, preview } = parse(path, read);
  const text = source.text;
  const lines = source.getLineStarts();
  const from = lines[start], to = (lines[end] ?? text.length + 1) - 1;
  const fragment = exports ? "" : text.slice(from, to);
  const motion = !!preview && !exports;
  const bodyStart = motion ? from + fragment.indexOf("return ") : from;
  const whole = /^(?:export )?function /.test(fragment);
  const imports = new Map();
  const members = new Map();
  const statements = new Set();
  const contains = node => !exports && node.pos <= from && node.end >= to;
  const inside = node => !exports && node.getStart(source) >= from && node.end <= to;
  function include(declaration, ref) {
    // References to JSX props belong to the host markup, never to bindings.
    if (ts.isJsxAttribute(declaration)) return;
    if (ts.isImportSpecifier(declaration) || ts.isImportClause(declaration) || ts.isNamespaceImport(declaration)) {
      const node = ts.findAncestor(declaration, ts.isImportDeclaration);
      if (!imports.has(node)) imports.set(node, new Set());
      imports.get(node).add(declaration);
      if (ts.isNamespaceImport(declaration) && node.moduleSpecifier.text.endsWith(".css.ts")) {
        if (!members.has(declaration)) members.set(declaration, new Set());
        members.get(declaration).add(ref && ts.isPropertyAccessExpression(ref.parent) ? ref.parent.name.text : "*");
      }
      return;
    }
    const statement = ts.findAncestor(declaration, ts.isStatement);
    if (!statement || contains(statement) || inside(statement) || statements.has(statement)) return;
    // A callback's arguments and loop variables stay inside their original statement.
    if (statement.parent !== source && !(ts.isBlock(statement.parent) && contains(statement.parent))) return;
    statements.add(statement);
    visit(statement);
  }
  function visit(node) {
    if (ts.isIdentifier(node)) {
      const symbol = ts.isShorthandPropertyAssignment(node.parent)
        ? checker.getShorthandAssignmentValueSymbol(node.parent) : checker.getSymbolAtLocation(node);
      for (const declaration of symbol?.declarations ?? []) include(declaration, node);
    }
    ts.forEachChild(node, visit);
  }
  // Only visit syntax in the marked example, not the containing page's return.
  function select(node) {
    if (node.end <= bodyStart || node.getStart(source) >= to) return;
    // Initialization loops, subscriptions and their cleanup produce no binding
    // for the JSX to reference. Keep these siblings in their execution order.
    if (!whole && !motion && ts.isBlock(node) && contains(node)) {
      for (const setup of node.statements) {
        if (setup.end <= from && (ts.isExpressionStatement(setup) || ts.isForStatement(setup))) {
          statements.add(setup);
          visit(setup);
        }
      }
    }
    if (node.getStart(source) >= bodyStart && node.end <= to) visit(node);
    else ts.forEachChild(node, select);
  }
  if (exports) {
    // Follow only the bindings actually imported by this demo. A shared
    // module may also export other cards, panels and entire pages.
    const symbols = checker.getExportsOfModule(checker.getSymbolAtLocation(source));
    for (const key of exports) {
      const selected = key === "*" ? symbols : symbols.filter(symbol => symbol.name === key);
      if (!selected.length) throw Error("Missing export " + key + " in " + path);
      for (const symbol of selected) for (const declaration of symbol.declarations ?? []) include(declaration);
    }
  } else {
    select(source);
    if (motion) visit(preview.openingElement);
  }

  const parts = [];
  for (const node of [...imports.keys()].sort(byPosition)) {
    const bindings = [...imports.get(node)].sort(byPosition);
    const names = bindings.filter(ts.isImportSpecifier).map(binding => binding.getText(source));
    const items = bindings.filter(binding => !ts.isImportSpecifier(binding)).map(binding =>
      ts.isImportClause(binding) ? binding.name.text : binding.getText(source));
    if (names.length) items.push("{ " + names.join(", ") + " }");
    parts.push("import " + (node.importClause.isTypeOnly ? "type " : "") + items.join(", ") + " from " + node.moduleSpecifier.getText(source) + ";");
    const spec = node.moduleSpecifier.text;
    if (spec.startsWith(".")) dependency(path, spec, bindings.flatMap(binding =>
      ts.isImportClause(binding) ? "default" : ts.isNamespaceImport(binding) ? [...(members.get(binding) ?? ["*"])] : (binding.propertyName ?? binding.name).text));
  }
  const ordered = [...statements].sort(byPosition);
  const slice = (node, indent) => [lines[source.getLineAndCharacterOfPosition(node.getStart(source)).line], node.end, indent];
  if (exports) {
    for (const node of ordered) parts.push("", slice(node, 0));
    if (parts[0] === "") parts.shift();
    return parts;
  }
  if (whole) {
    parts.push("", [from, to, 0]);
    if (name && !fragment.startsWith("export ")) parts.push("", "export { " + name + " };");
  } else {
    const component = name[0].toUpperCase() + name.slice(1).replace(/\W/g, "") + "Example";
    parts.push("", "export function " + component + "() {");
    if (motion && [fragment, ...ordered.map(node => node.getText(source))].some(code => /props\.(inView|slow)/.test(code))) {
      parts.push("  const props = { inView: true, slow: false };");
    }
    for (const node of ordered.filter(node => node.parent !== source)) {
      const declaration = ts.isVariableStatement(node) ? node.declarationList.declarations[0] : undefined;
      const initializer = declaration?.initializer;
      if (motion && initializer?.getText(source) === "props.example") {
        const row = [...text.matchAll(/\["([^"]+)", "[^"]+", \d+\]/g)].find(match => match[1] === name);
        if (!row) throw Error("Missing motion example " + name);
        parts.push("  const [key, title, group]: [string, string, number] = " + row[0] + ";");
      } else if (initializer && ts.isConditionalExpression(initializer) && initializer.condition.getText(source) === "props.footer") {
        // A panel reserves space for Gallery actions only in the host.
        parts.push("  const " + declaration.name.text + " = " + initializer.whenFalse.getText(source) + ";");
      } else parts.push(slice(node, 2));
    }
    if (motion) {
      parts.push("  function demo() {", [bodyStart, to, 4], "  }", "  return (", slice(preview, 4), "  );");
    } else {
      parts.push("  return (", "    <>", [from, to, 6], "    </>", "  );");
    }
    parts.push("}");
  }
  for (const node of ordered.filter(node => node.parent === source)) parts.push("", slice(node, 0));
  return parts;
}

export function makeSection(name, [file, start, end], files, read, resolve, styles) {
  const required = new Map();
  const pending = new Set(), assets = new Set();
  function dependency(parent, spec, names) {
    const path = resolve(parent, spec);
    const index = files.indexOf(path);
    if (index < 0) { assets.add(path); return; }
    if (index === file) return;
    if (!required.has(index)) required.set(index, new Set());
    const bindings = required.get(index);
    for (const key of names) {
      if (!bindings.has(key)) pending.add(index);
      bindings.add(key);
    }
  }
  const parts = new Map([[file, extract(files[file], read, dependency, { name, start, end })]]);
  // A later import can request additional bindings from an earlier module.
  for (const index of pending) {
    pending.delete(index);
    const path = files[index];
    parts.set(index, path.endsWith(".json") ? [[0, read(path).replaceAll("\r\n", "\n").length, 0]]
      : extract(path, read, dependency, { exports: required.get(index) }));
  }
  const tabs = [...parts].map(([file, parts]) => {
    const sheet = styles.get(files[file]);
    if (!sheet) return { file, parts };
    const css = files.indexOf(files[file].slice(0, -3));
    return { file: css, parts: sheet.select(required.get(file)), native: { file, parts } };
  });
  // Keep a component's stylesheet next to its TSX, even for nested imports.
  const sheets = new Map(tabs.filter(tab => tab.native).map(tab => [files[tab.file], tab]));
  const ordered = [];
  for (const tab of tabs) {
    if (tab.native) continue;
    ordered.push(tab);
    const css = files[tab.file].replace(/\.tsx$/, ".css");
    if (sheets.has(css)) {
      ordered.push(sheets.get(css));
      sheets.delete(css);
    }
  }
  return { files: [...ordered, ...sheets.values()], assets: [...assets] };
}

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { posix as path } from "node:path";
import { fileURLToPath } from "node:url";
import { examples, launcher } from "../gallery-examples.mjs";
import { makeSection } from "./sections.mjs";
import { stylesheet } from "./styles.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = file => readFileSync(path.join(root, file), "utf8");
const manifest = JSON.parse(read("nsh.json"));
const resolve = (file, name) => {
  const target = path.normalize(path.join(path.dirname(file), name));
  const match = target.endsWith(".css.ts") ? target
    : [target, target + ".ts", target + ".tsx"].find(candidate => existsSync(path.join(root, candidate)));
  if (!match || match !== "theme.json" && match !== "apps/desktop-studio/Examples.tsx" &&
    !/^(?:apps\/(?:theme|editor|glass)-studio|cases|examples|src\/workbench)\//.test(match)) throw Error("Invalid source " + target);
  return match;
};

// A motion card renders one branch of demo(). Index the real branches, including
// shared renderers, independently of the small standalone "Copy TSX" examples.
function motionSections(file, index, ranges) {
  const lines = read(file).split(/\r?\n/);
  const start = lines.indexOf("  function demo() {");
  const end = lines.indexOf("    }", start);
  const entries = read(file).match(/export const desktopEffects = \[([\s\S]*?)\] as const;/)?.[1];
  if (start < 0 || end <= start || !entries) throw Error("Missing desktop motion renderer");
  const pending = new Set([...entries.matchAll(/\["([^"]+)"/g)].map(match => match[1]));
  let next = end;
  for (let i = end - 1; i > start; i--) {
    const marker = lines[i].trim().match(/^\/\/ @demo (.+)$/);
    const keys = marker ? marker[1].split(" ") : [...lines[i].matchAll(/case "([^"]+)":/g)].map(match => match[1]);
    for (const key of keys) {
      if (!pending.delete(key) || ranges[key]) throw Error("Invalid desktop demo " + key);
      ranges[key] = [index, marker ? i + 1 : i, next];
    }
    if (keys.length || lines[i].includes("switch (key)")) next = i;
  }
  if (pending.size) throw Error("Missing desktop demos: " + [...pending].join(", "));
}

// Sections locate the demo inside the original file without cutting out its
// imports, state, event handlers or helpers when the file is viewed or copied.
function sections(id, files, styles) {
  const ranges = {};
  const [main, component] = examples[id];
  const shared = Object.values(examples).filter(([path]) => path === main).length > 1;
  // A shared module can also have one standalone demo per exported function.
  function functionRange(file, first, last = first) {
    const lines = read(file).split(/\r?\n/);
    const find = name => lines.findIndex(line => line.replace(/^export /, "").startsWith("function " + name + "("));
    const from = find(first), start = find(last);
    const to = lines.indexOf("}", start) + 1;
    if (from < 0 || start < from || to <= start || !files.includes(file)) throw Error("Missing example " + last);
    return [files.indexOf(file), from, to];
  }
  if (id === "desktopStudio") {
    for (const [file, names] of [
      [main, ["Transfers", "Connections"]],
      ["cases/desktop-workspace.tsx", ["DesktopWorkspace", "DesktopSettings"]],
      ["cases/desktop-tools.tsx", ["DesktopTools", "PassphraseDemo"]],
    ]) for (const name of names) ranges[name] = functionRange(file, name);
  }
  files.forEach((file, index) => {
    if (!file.endsWith(".tsx")) return;
    if (file === "cases/desktop-motion.tsx") return motionSections(file, index, ranges);
    const lines = read(file).split(/\r?\n/);
    let from = 0, to = lines.length;
    if (file === main && shared) {
      const first = { actions: "DraftEditor", tasks: "ExportQueue" }[id] ?? component;
      [, from, to] = functionRange(file, first, component);
    }
    let start;
    for (let n = from; n < to; n++) {
      const line = lines[n].trim();
      if (line === "{/* @demo */}") {
        if (start !== undefined) throw Error("Unclosed demo in " + file + ":" + start);
        start = n + 1;
      }
      const footer = line.match(/^\{props\.footer\?\.\("([\w-]+)"/);
      if (!footer) continue;
      if (start === undefined || start >= n || ranges[footer[1]]) throw Error("Invalid demo in " + file + ":" + (n + 1));
      if (lines.slice(start, n).some(line => line.includes("props.footer"))) throw Error("Gallery footer in snippet: " + footer[1]);
      ranges[footer[1]] = [index, start, n];
      start = undefined;
    }
    if (start !== undefined) throw Error("Unclosed demo in " + file + ":" + start);
  });
  if (!Object.keys(ranges).length) ranges[""] = functionRange(main, component);
  return Object.fromEntries(Object.entries(ranges).map(([name, range]) =>
    [name, makeSection(name, range, files, read, resolve, styles)]));
}

export function descriptor(id, { write = false } = {}) {
  const files = new Set(), assets = new Set(), packages = new Set(["maomi-ui"]);
  const styles = new Map();
  function collect(file, code) {
    if (files.has(file)) return;
    if (file !== "App.tsx") files.add(file);
    for (const [, spec] of code.matchAll(/\bfrom\s+["']([^"']+)["']/g)) {
      if (spec.startsWith("maomi-")) {
        const pkg = spec.split("/")[0];
        if (!manifest.dependencies[pkg]) throw Error("Unpublished import " + spec);
        packages.add(pkg);
      } else if (spec.startsWith(".")) {
        const next = resolve(file, spec);
        if (next.endsWith(".css.ts") && !styles.has(next)) {
          const css = next.slice(0, -3);
          const sheet = stylesheet(css, read(css).replaceAll("\r\n", "\n"));
          styles.set(next, sheet);
          files.add(css);
          if (!existsSync(path.join(root, next)) || read(next).replaceAll("\r\n", "\n") !== sheet.code) {
            if (!write) throw Error("Run node scripts/check-gallery.mjs --write to update " + next);
            writeFileSync(path.join(root, next), sheet.code);
          }
        }
        if (/\.(?:ts|tsx|json)$/.test(next)) collect(next, read(next));
        else assets.add(next);
      }
    }
  }
  // The reader follows the example's imports. The standalone runner has
  // additional dependencies of its own, such as the application locale provider.
  const [main] = examples[id];
  collect(main, read(main));
  const sources = [...files];
  const demos = sections(id, sources, styles);
  const entry = launcher(id);
  collect("App.tsx", entry);
  return { id, entry, sources, demos, files: [...files, ...assets], pkg: [...packages].sort() };
}

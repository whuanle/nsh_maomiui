// NSH only accepts style objects and utility classes. Compile our single-class
// rules once, keeping token reads in the component's reactive rendering scope.
import postcss from "postcss";

const camel = name => name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
const properties = {
  "padding-inline": "paddingHorizontal", "padding-block": "paddingVertical",
  "margin-inline": "marginHorizontal", "margin-block": "marginVertical",
};
const keywords = new Set(["font-weight", "font-family"]);
function valueOf(decl, uses) {
  const { prop, value } = decl;
  const variable = value.match(/^var\(--([\w-]+)\)$/)?.[1];
  if (variable) {
    const type = variable.match(/^type-(\w+)-(font-size|line-height)$/);
    if (type) {
      uses.add("typography");
      return "typography." + type[1] + "." + camel(type[2]);
    }
    if (variable.startsWith("metric-") || variable.startsWith("theme-")) {
      uses.add("theme");
      if (variable === "metric-padding-x-medium") return "theme.metrics.paddingX.medium";
      return variable.startsWith("metric-") ? "theme.metrics." + camel(variable.slice(7))
        : "theme.tokens." + camel(variable.slice(6));
    }
    uses.add("token");
    return "token(" + JSON.stringify(variable) + ")";
  }
  if (/^-?(?:\d*\.)?\d+(px|ms)?$/.test(value) && !keywords.has(prop)) return String(parseFloat(value));
  if (value.includes("var(")) throw decl.error("Use one theme variable per property");
  return JSON.stringify(value);
}

function compileRule(rule, name) {
  const entries = [], uses = new Set();
  for (const node of rule.nodes) {
    if (node.type === "comment") continue;
    if (node.type === "atrule" && node.name === "apply" && rule.nodes.length === 1) {
      return { uses, code: "export const " + name + " = " + JSON.stringify(node.params) + ";" };
    }
    if (node.type !== "decl" || node.important) throw node.error("Expected NSH declarations or a single @apply");
    const key = properties[node.prop] ?? camel(node.prop.replace(/^--nsh-/, ""));
    if (!/^[a-z]\w*$/.test(key)) throw node.error("Invalid NSH style property");
    entries.push(key + ": " + valueOf(node, uses));
  }
  if (!entries.length) throw rule.error("Empty style");
  const arg = uses.has("theme") ? "theme: ReturnType<typeof useTheme>" : "";
  const body = "{ " + entries.join(", ") + " } as const";
  const value = arg || uses.has("token") ? "(" + arg + ") => (" + body + ")" : body;
  return { uses, code: "export const " + name + " = " + value + ";" };
}

export function stylesheet(path, css) {
  const root = postcss.parse(css, { from: path });
  const rules = new Map();
  for (const rule of root.nodes) {
    if (rule.type === "comment") continue;
    if (rule.type !== "rule" || !/^\.[a-z][a-z0-9]*(?:-[a-z][a-z0-9]*)*$/.test(rule.selector)) {
      throw rule.error("Each NSH rule needs one class selector");
    }
    const name = camel(rule.selector.slice(1));
    if (rules.has(name)) throw rule.error("Duplicate style " + name);
    const { start, end } = rule.source;
    rules.set(name, { ...compileRule(rule, name), range: [start.offset, end.offset, 0] });
  }
  const uses = key => [...rules.values()].some(item => item.uses.has(key));
  const imports = [uses("typography") && "typography", uses("theme") && "type useTheme"].filter(Boolean);
  const code = [
    "// Generated from " + path.split("/").pop() + " by node scripts/check-gallery.mjs --write.",
    ...(uses("token") ? ['import { token } from "nsh";'] : []),
    ...(imports.length ? ['import { ' + imports.join(", ") + ' } from "maomi-ui";'] : []),
    ...[...rules.values()].map(item => item.code), "",
  ].join("\n");
  function select(names) {
    for (const key of names) if (!rules.has(key) && key !== "*") throw Error("Missing ." + key + " in " + path);
    return [...rules].filter(([name]) => names.has("*") || names.has(name))
      .map(([, rule]) => rule.range);
  }
  return { code, select };
}

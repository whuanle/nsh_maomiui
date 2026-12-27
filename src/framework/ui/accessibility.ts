import { announce, fontScale, reduceMotion, screenReaderEnabled, setAccessibilityFocus, type ViewRef } from "nsh";
import { useTheme } from "./design/theme";

/** Read from JSX or an effect so changes to the OS preferences and local theme remain live. */
export function useAccessibility() {
  const theme = useTheme();
  const reduced = () => reduceMotion() || theme.motion === "reduced";
  return {
    get reducedMotion() { return reduced(); },
    get highContrast() { return theme.appearance === "highContrast"; },
    get screenReaderEnabled() { return screenReaderEnabled(); },
    get fontScale() { return fontScale(); },
    duration: (milliseconds: number) => reduced() ? 0 : milliseconds,
    announce(message: string) {
      if (message.trim()) announce(message);
    },
    focus(node: ViewRef | null | undefined) {
      if (node) setAccessibilityFocus(node);
    },
  };
}

/** Structural subset of app.accessibility(). No test runtime is bundled in an application. */
export interface AccessibilityNode {
  readonly role?: string | null;
  readonly name: string;
  readonly checked?: string | null;
  readonly level?: number | null;
  readonly children: readonly AccessibilityNode[];
}

export interface AccessibilityIssue {
  readonly path: string;
  readonly role: string;
  readonly code: "missing-root" | "missing-name" | "invalid-checked" | "invalid-level";
}

const namedRoles = new Set([
  "button", "imagebutton", "link", "textbox", "checkbox", "radio", "switch", "combobox",
  "menuitem", "menuitemcheckbox", "menuitemradio", "tab", "option", "spinbutton", "adjustable",
  "dialog", "alertdialog", "treeitem", "header",
]);

/** Use with the actual accessibility tree so nested text can supply a control's name. */
export function auditAccessibility(root: AccessibilityNode | null): AccessibilityIssue[] {
  if (!root) return [{ path: "root", role: "", code: "missing-root" }];
  const issues: AccessibilityIssue[] = [];
  function visit(node: AccessibilityNode, path: string) {
    const role = node.role ?? "";
    if (namedRoles.has(role) && !node.name.trim()) issues.push({ path, role, code: "missing-name" });
    const checkbox = role === "checkbox" || role === "menuitemcheckbox";
    const toggle = checkbox || role === "radio" || role === "switch" || role === "menuitemradio";
    if (toggle && node.checked !== "true" && node.checked !== "false" && !(checkbox && node.checked === "mixed")) {
      issues.push({ path, role, code: "invalid-checked" });
    }
    if (node.level != null && (!Number.isInteger(node.level) || node.level < 1)) {
      issues.push({ path, role, code: "invalid-level" });
    }
    node.children.forEach((child, index) => visit(child, path + "." + index));
  }
  visit(root, "root");
  return issues;
}

import { View, type JSX, type ViewProps } from "nsh";

/** Native Tailwind utilities on the control surface. Enabled classList entries follow class. */
export type TailwindProps = Pick<ViewProps, "class" | "classList">;

// Hostless components keep their original layout unless a class prop was supplied.
// Check property presence so toggling classes never remounts the content.
export function StyledContent(props: { source: TailwindProps; children?: JSX.Element }) {
  if (!("class" in props.source || "classList" in props.source)) return props.children;
  return <View class={tw(props.source)}>{props.children}</View>;
}

export function styledChildren(props: TailwindProps & { children?: JSX.Element }) {
  return StyledContent({ source: props, get children() { return props.children; } });
}

export const focusRing = "focus-visible:outline-2! focus-visible:outline-ring!";
export const focusBorder = focusRing + " focus-visible:border-ring!";

function utilities(source: TailwindProps | string | undefined) {
  if (!source || typeof source === "string") return source;
  let value = source.class ?? "";
  const list = source.classList;
  if (list) {
    for (const key of Object.keys(list)) if (list[key]) value += " " + key;
  }
  return value.trim();
}

// NSH resolves inline component defaults after normal utilities. Promote only
// caller utilities, keeping variants, named groups and arbitrary values intact.
export function tw(source: TailwindProps | string | undefined, defaults?: string) {
  const value = utilities(source);
  if (!value) return defaults;
  const classes = value.replace(/\S+/g, word =>
    /^(group|peer|@container)(\/.*)?$/.test(word) || /(^|:)!|!$/.test(word) ? word : word + "!");
  return defaults ? defaults + " " + classes : classes;
}

// Explicit state style props run after even important utilities in NSH.
export function hasVariant(source: TailwindProps | string | undefined, variant: string) {
  return utilities(source)?.split(/\s+/).some(word => word.split(":").slice(0, -1).includes(variant)) ?? false;
}

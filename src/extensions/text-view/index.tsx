import { useComponentStyles } from "maomi-ui";
import { split } from "nsh";
import { TextView as BaseTextView, type TextViewDocument, type TextViewProps as BaseTextViewProps } from "nsh/base";

export type { TextViewDocument, TextViewLinkPressEvent, TextViewRef, TextViewSelectionEvent } from "nsh/base";

export type TextViewProps = Omit<BaseTextViewProps, "links" | "markdown" | "html" | "document"> & {
  variant?: "plain" | "filled" | "outlined";
} & (
  | { markdown: string; html?: never; document?: never }
  | { html: string; markdown?: never; document?: never }
  | { document: TextViewDocument; markdown?: never; html?: never }
);

/** Link presses are reported to the caller. The view never launches an external app. */
export function TextView(source: TextViewProps) {
  const props = useComponentStyles("TextView", source, "classes");
  const [options, native] = split(props, ["variant", "class"] as const);
  const base = () => options.variant === "filled" ? "rounded-lg bg-secondary p-3"
    : options.variant === "outlined" ? "rounded-lg border border-border p-3" : "";
  return <BaseTextView {...native} class={[base(), options.class].filter(Boolean).join(" ")}
    links="report" selectable={props.selectable ?? true} />;
}
